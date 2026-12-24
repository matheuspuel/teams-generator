import { describe, expect, test } from 'bun:test'
import { Arbitrary, Effect, Equivalence, Match, Schema, pipe } from 'effect'
import {
  distributeTeamsUsingCombinations,
  getAllCombinationsOfSubListsWithEqualLength,
  getAllCombinationsOfSubListsWithFixedLength,
} from 'src/mocks/bruteForceTeams'
import { checkProperty } from 'src/mocks/checkProperty'
import { playersMock } from 'src/mocks/Player'
import { getUnorderedEquivalence } from 'src/utils/datatypes/Array'
import { Player, type Position } from '.'
import { soccer } from './Modality'
import {
  type Criteria,
  distributeTeams,
  generateRandomBalancedTeams,
  getFitOrdFromCriteria,
  getResultRatingDeviance,
} from './TeamsGenerator'

const modality = soccer

describe('test utils', () => {
  test('getAllCombinationsOfSubListsWithFixedLength', () => {
    expect(
      getAllCombinationsOfSubListsWithFixedLength(3)([1, 2, 3, 4]),
    ).toStrictEqual([
      [[1, 2, 3], [4]],
      [[1, 2, 4], [3]],
      [[1, 3, 4], [2]],
      [[2, 3, 4], [1]],
    ])
  })

  test('getAllTeamCombinationsWithEqualNumberOfPlayers', () => {
    expect(
      getAllCombinationsOfSubListsWithEqualLength(2)([1, 2, 3, 4]),
    ).toStrictEqual([
      [
        [1, 2],
        [3, 4],
      ],
      [
        [1, 3],
        [2, 4],
      ],
      [
        [1, 4],
        [2, 3],
      ],
      [
        [2, 3],
        [1, 4],
      ],
      [
        [2, 4],
        [1, 3],
      ],
      [
        [3, 4],
        [1, 2],
      ],
    ])
  })
})

describe('Balance teams', () => {
  const criteriaArb = Arbitrary.schema(
    Schema.Struct({
      position: Schema.Boolean,
      rating: Schema.Boolean,
      distribution: Schema.Union([
        Schema.Struct({
          _tag: Schema.Literal('numOfTeams'),
          numOfTeams: Schema.Int.check(
            Schema.isBetween({ minimum: 2, maximum: 9 }),
          ),
        }),
        Schema.Struct({
          _tag: Schema.Literal('fixedNumberOfPlayers'),
          fixedNumberOfPlayers: Schema.Int.check(
            Schema.isBetween({ minimum: 1, maximum: 20 }),
          ),
        }),
      ]),
    }),
  )
  const playerArb = Arbitrary.schema(Player.Player)
  const balanceTeamsArb = Arbitrary.all({
    criteria: criteriaArb,
    players: Arbitrary.array(playerArb),
  })
  const distribute = (args: { players: Array<Player>; criteria: Criteria }) =>
    distributeTeams({ ...args, modality })

  // The algorithm is a heuristic, so it does not always find the optimal
  // solution, but it can never find something better than that
  test('should not be better than the optimal solution', async () => {
    await checkProperty(
      Arbitrary.all({
        criteria: criteriaArb,
        players: Arbitrary.array(playerArb, { minLength: 1, maxLength: 6 }),
      }),
      ({ criteria, players }) =>
        Effect.gen(function* () {
          const args = { players, modality, criteria }
          const teams = yield* distributeTeams(args)
          const optimal = yield* distributeTeamsUsingCombinations(args)
          return getFitOrdFromCriteria(args)(optimal, teams) <= 0
        }),
    )
  })

  test('should return the same players', async () => {
    await checkProperty(balanceTeamsArb, args =>
      distribute(args).pipe(
        Effect.map(teams =>
          getUnorderedEquivalence(Equivalence.strictEqual<Player>())(
            teams.flat(),
            args.players,
          ),
        ),
      ),
    )
  })

  test('should return the correct number of teams', async () => {
    await checkProperty(balanceTeamsArb, args =>
      distribute(args).pipe(
        Effect.map(
          teams =>
            teams.length ===
            pipe(
              args.criteria.distribution,
              Match.valueTags({
                numOfTeams: ({ numOfTeams }) => numOfTeams,
                fixedNumberOfPlayers: ({ fixedNumberOfPlayers }) =>
                  Math.ceil(args.players.length / fixedNumberOfPlayers),
              }),
            ),
        ),
      ),
    )
  })

  test('should return the correct number of players each team', async () => {
    await checkProperty(balanceTeamsArb, ({ players, criteria }) =>
      distribute({ players, criteria }).pipe(
        Effect.map(teams =>
          teams.every(
            (team, i) =>
              team.length ===
              pipe(
                criteria.distribution,
                Match.valueTags({
                  numOfTeams: ({ numOfTeams }) =>
                    Math.floor(players.length / numOfTeams) +
                    (players.length % numOfTeams > i ? 1 : 0),
                  fixedNumberOfPlayers: ({ fixedNumberOfPlayers }) =>
                    i + 1 === teams.length
                      ? players.length % fixedNumberOfPlayers ||
                        fixedNumberOfPlayers
                      : fixedNumberOfPlayers,
                }),
              ),
          ),
        ),
      ),
    )
  })

  test('should not have teams with player count difference higher than one in any position', async () => {
    const countInPosition = (team: Array<Player>, position: Position) =>
      team.filter(_ => _.positionAbbreviation === position.abbreviation).length
    // Uses the abbreviations of the modality, otherwise almost no player would
    // have a valid position
    const players = Arbitrary.array(
      Arbitrary.schema(
        Schema.Struct({
          ...Player.Player.fields,
          positionAbbreviation: Schema.Literals(
            modality.positions.map(_ => _.abbreviation),
          ),
        }),
      ),
      { maxLength: 20 },
    )
    await checkProperty(
      Arbitrary.all({ criteria: criteriaArb, players }),
      ({ criteria, players }) =>
        distribute({ players, criteria: { ...criteria, position: true } }).pipe(
          Effect.map(teams => {
            const { distribution } = criteria
            const fullTeams =
              distribution._tag === 'fixedNumberOfPlayers'
                ? teams.filter(
                    _ => _.length === distribution.fixedNumberOfPlayers,
                  )
                : teams
            return fullTeams.every(a =>
              fullTeams.every(b =>
                modality.positions.every(
                  position =>
                    Math.abs(
                      countInPosition(a, position) -
                        countInPosition(b, position),
                    ) <= 1,
                ),
              ),
            )
          }),
        ),
    )
  })

  test('should return a balanced team', async () => {
    expect(
      await distributeTeams({
        players: playersMock,
        modality,
        criteria: {
          position: true,
          rating: true,
          distribution: { _tag: 'numOfTeams', numOfTeams: 3 },
        },
      }).pipe(Effect.runPromise),
    ).toMatchSnapshot()
    expect(
      await distributeTeams({
        players: playersMock,
        modality,
        criteria: {
          position: true,
          rating: true,
          distribution: {
            _tag: 'fixedNumberOfPlayers',
            fixedNumberOfPlayers: 7,
          },
        },
      }).pipe(Effect.runPromise),
    ).toMatchSnapshot()
  })

  test('should generate balanced teams from players in random order', async () => {
    const teams = await generateRandomBalancedTeams({
      players: playersMock,
      modality,
      criteria: {
        position: true,
        rating: true,
        distribution: { _tag: 'numOfTeams', numOfTeams: 3 },
      },
    }).pipe(Effect.runPromise)
    expect(
      getUnorderedEquivalence(Equivalence.strictEqual<Player>())(
        teams.flat(),
        playersMock,
      ),
    ).toBe(true)
    expect(getResultRatingDeviance(teams)).toBeLessThan(1)
  })
})
