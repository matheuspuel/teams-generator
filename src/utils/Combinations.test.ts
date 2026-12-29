import { describe, expect, test } from 'bun:test'
import { Arbitrary, Schema } from 'effect'
import { checkProperty } from 'src/mocks/checkProperty'
import { getCombinations, getCombinationsIndices } from './Combinations'
import { factorial } from './Math'

const smallInt = Arbitrary.schema(
  Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 6 })),
)
const args = Arbitrary.all({ n: smallInt, k: smallInt })

const countCombinations = (n: number, k: number) =>
  n < k ? 0 : factorial(n) / factorial(k) / factorial(n - k)

describe('getCombinationsIndices', () => {
  test('should have the correct count on each combination', () =>
    checkProperty(args, ({ n, k }) =>
      getCombinationsIndices(k)(n).every(_ => _.length === k),
    ))

  test('should have the correct count of combinations', () =>
    checkProperty(
      args,
      ({ n, k }) =>
        getCombinationsIndices(k)(n).length === countCombinations(n, k),
    ))
})

describe('getCombinations', () => {
  test('should list the combinations of the elements', () => {
    expect(getCombinations(2)(['a', 'b', 'c'])).toEqual([
      ['b', 'a'],
      ['c', 'a'],
      ['c', 'b'],
    ])
  })

  test('should have the correct count of combinations', () =>
    checkProperty(
      args,
      ({ n, k }) =>
        getCombinations(k)(Array.from({ length: n }, (_, i) => i)).length ===
        countCombinations(n, k),
    ))
})
