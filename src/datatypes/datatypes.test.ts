import { describe, expect, test } from 'bun:test'
import { Array, Schema } from 'effect'
import { t } from 'src/i18n'
import {
  customModality,
  customReference,
  makeGroup,
  makePlayer,
  soccerReference,
} from 'src/mocks/data'
import {
  Group,
  GroupOrder,
  Modality,
  Parameters,
  Player,
  Position,
  Rating,
} from '.'

const modality = Modality.soccer

const ana = makePlayer({
  id: 'ana',
  name: 'Ána',
  rating: 7.5,
  positionAbbreviation: 'm',
  createdAt: 3,
})
const bob = makePlayer({
  id: 'bob',
  name: 'bob',
  rating: 10,
  positionAbbreviation: 'g',
  active: false,
  createdAt: 1,
})
const carl = makePlayer({
  id: 'carl',
  name: 'Carl',
  rating: 3,
  positionAbbreviation: 'g',
  createdAt: 2,
})
const unknown = makePlayer({ name: 'Dan', positionAbbreviation: 'xyz' })

describe('Rating', () => {
  test('should format using a single decimal digit', () => {
    expect(Rating.toString(0)).toBe('0.0')
    expect(Rating.toString(7.5)).toBe('7.5')
    expect(Rating.toString(10)).toBe('10')
  })

  test('should only accept multiples of 0.5 from 0 to 10', () => {
    const isValid = Schema.is(Rating.Rating)
    expect(Rating.List).toHaveLength(21)
    expect(Rating.List.every(isValid)).toBe(true)
    expect([-0.5, 0.25, 10.5].some(isValid)).toBe(false)
  })
})

describe('Position', () => {
  test('should only accept short lowercase abbreviations', () => {
    const isValid = Schema.is(Position.Abbreviation)
    expect(['a', 'le', 'abc'].every(isValid)).toBe(true)
    expect(['', 'A', 'abcd'].some(isValid)).toBe(false)
  })

  test('should use the translated abbreviation of static positions', () => {
    expect(Position.toAbbreviationString(Modality.soccerPositions.g)).toBe('GK')
    expect(Position.toAbbreviationString(customModality.positions[1]!)).toBe(
      'W',
    )
  })
})

describe('Modality', () => {
  test('should have a valid initial position on every modality', () => {
    for (const modality of [...Modality.staticModalities, customModality]) {
      expect(modality.positions).toContainEqual(
        Modality.initialModalityPosition({ modality }),
      )
    }
    expect(
      Modality.staticModalities
        .map(
          modality =>
            Modality.initialModalityPosition({ modality })
              .abbreviation as string,
        )
        .sort(),
    ).toEqual(['a', 'c', 'l', 'p'])
  })

  test('should fall back to the first position', () => {
    expect(Modality.initialModalityPosition({ modality: customModality })).toBe(
      customModality.positions[0]!,
    )
    expect(
      Modality.initialModalityPosition({
        modality: { ...Modality.soccer, id: Modality.soccer.name },
      }),
    ).toBe(Modality.soccer.positions[0])
  })

  test('should decode references', () => {
    const isValid = Schema.is(Modality.Reference)
    expect(isValid(soccerReference)).toBe(true)
    expect(isValid(customReference)).toBe(true)
    expect(isValid({ _tag: 'Other', id: '1' })).toBe(false)
  })
})

describe('Parameters', () => {
  test('should limit the parameters', () => {
    expect([1, 2, 99, 100].map(Parameters.teamsCountClamp)).toEqual([
      2, 2, 99, 99,
    ])
    expect([1, 2, 99, 100].map(Parameters.playersRequiredClamp)).toEqual([
      2, 2, 99, 99,
    ])
  })
})

describe('Group', () => {
  test('should sort by name ignoring case and accents', () => {
    expect(
      ['b', 'Á', 'C', 'a1']
        .map(name => makeGroup({ name }))
        .sort(Group.NameOrd)
        .map(_ => _.name),
    ).toEqual(['Á', 'a1', 'b', 'C'])
  })
})

describe('Player', () => {
  test('should get the position from the modality', () => {
    expect(Player.position({ modality })(ana)).toEqual(
      Modality.soccerPositions.m,
    )
    expect(Player.position({ modality })(unknown)).toBeNull()
  })

  test('should format players', () => {
    expect(Player.toString({ modality })(ana)).toBe('7.5 - Ána (AM)')
    expect(Player.toString({ modality })(unknown)).toBe('5.0 - Dan (-)')
    expect(Player.toStringSensitive({ modality })(ana)).toBe('Ána (AM)')
    expect(Player.toStringSensitive({ modality })(unknown)).toBe('Dan (-)')
  })

  test('should sort by position, rating and name when formatting a list', () => {
    expect(
      Player.listToString({ modality })([
        ana,
        carl,
        bob,
        { ...bob, name: 'Alex' },
      ]),
    ).toBe('10 - Alex (GK)\n10 - bob (GK)\n3.0 - Carl (GK)\n7.5 - Ána (AM)')
  })

  test('should not reveal ratings when sharing teams', () => {
    expect(
      Player.teamListToStringSensitive(
        { modality, teams: [[ana, carl, bob], [unknown]] },
        t,
      ),
    ).toBe('Team 1\n\nbob (GK)\nCarl (GK)\nÁna (AM)\n\nTeam 2\n\nDan (-)')
  })

  test('should calculate the total and average rating', () => {
    expect(Player.getRatingTotal([ana, bob, carl])).toBe(20.5)
    expect(Player.getRatingAverage([ana, bob, carl])).toBeCloseTo(6.83)
    expect(Player.getRatingTotal([])).toBe(0)
    expect(Player.getRatingAverage([])).toBeNull()
  })

  test('should identify active players', () => {
    expect([ana, bob, carl].filter(Player.isActive)).toEqual([ana, carl])
  })
})

describe('GroupOrder', () => {
  const sort = (order: GroupOrder.GroupOrder) =>
    Array.sort([ana, bob, carl], GroupOrder.toOrder(order)({ modality })).map(
      _ => _.id as string,
    )

  test('should initially sort by creation date', () => {
    expect(sort(GroupOrder.initial)).toEqual(['bob', 'carl', 'ana'])
  })

  test('should sort by each criteria', () => {
    expect(sort([{ _tag: 'name', reverse: false }])).toEqual([
      'ana',
      'bob',
      'carl',
    ])
    expect(sort([{ _tag: 'rating', reverse: false }])).toEqual([
      'carl',
      'ana',
      'bob',
    ])
    expect(sort([{ _tag: 'rating', reverse: true }])).toEqual([
      'bob',
      'ana',
      'carl',
    ])
    expect(sort([{ _tag: 'position', reverse: true }])[0]).toBe('ana')
    expect(sort([{ _tag: 'active', reverse: false }])[0]).toBe('bob')
  })

  test('should use the following criterias to break ties', () => {
    expect(
      sort([
        { _tag: 'position', reverse: false },
        { _tag: 'name', reverse: true },
      ]),
    ).toEqual(['carl', 'bob', 'ana'])
  })
})
