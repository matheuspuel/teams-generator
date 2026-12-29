import { Array, Effect, Match, pipe } from 'effect'
import {
  type distributeTeams,
  getFitOrdFromCriteria,
} from 'src/datatypes/TeamsGenerator'
import { getCombinationsIndices } from 'src/utils/Combinations'

const splitByIndices = <A>(
  as: Array<A>,
  indices: Array<number>,
): { picked: Array<A>; rest: Array<A> } => ({
  picked: as.filter((_, i) => indices.includes(i)),
  rest: as.filter((_, i) => !indices.includes(i)),
})

export const getAllCombinationsOfSubListsWithEqualLength =
  (numOfLists: number) =>
  <A>(as: Array<A>): Array<Array<Array<A>>> =>
    numOfLists <= 1
      ? [[as]]
      : getCombinationsIndices(Math.floor(as.length / numOfLists))(
          as.length,
        ).flatMap(indices => {
          const { picked, rest } = splitByIndices(as, indices)
          return getAllCombinationsOfSubListsWithEqualLength(numOfLists - 1)(
            rest,
          ).map(lists => [picked, ...lists])
        })

export const getAllCombinationsOfSubListsWithFixedLength =
  (listLength: number) =>
  <A>(as: Array<A>): Array<Array<Array<A>>> =>
    as.length <= listLength
      ? [[as]]
      : getCombinationsIndices(listLength)(as.length).flatMap(indices => {
          const { picked, rest } = splitByIndices(as, indices)
          return getAllCombinationsOfSubListsWithFixedLength(listLength)(
            rest,
          ).map(lists => [picked, ...lists])
        })

/** Finds the optimal solution by comparing all the possible ones */
export const distributeTeamsUsingCombinations: typeof distributeTeams = args =>
  Effect.sync(() =>
    pipe(
      args.criteria.distribution,
      Match.valueTags({
        numOfTeams: ({ numOfTeams }) =>
          getAllCombinationsOfSubListsWithEqualLength(numOfTeams)(args.players),
        fixedNumberOfPlayers: ({ fixedNumberOfPlayers }) =>
          getAllCombinationsOfSubListsWithFixedLength(fixedNumberOfPlayers)(
            args.players,
          ),
      }),
      Array.match({
        onEmpty: () => [],
        onNonEmpty: Array.min(getFitOrdFromCriteria(args)),
      }),
    ),
  )
