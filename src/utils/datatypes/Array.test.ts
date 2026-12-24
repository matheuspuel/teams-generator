import { describe, expect, test } from 'bun:test'
import { Arbitrary, Equivalence, Schema } from 'effect'
import { checkProperty } from 'src/mocks/checkProperty'
import { factorial } from '../Math'
import { getPermutations, getUnorderedEquivalence } from './Array'

const array = Arbitrary.array(Arbitrary.schema(Schema.Int), { maxLength: 6 })

describe('getPermutations', () => {
  test('should have the original size on each permutation', () =>
    checkProperty(array, as =>
      getPermutations(as).every(_ => _.length === as.length),
    ))

  test('should have the correct count of permutations', () =>
    checkProperty(
      array,
      as => getPermutations(as).length === factorial(as.length),
    ))
})

describe('getUnorderedEquivalence', () => {
  const isEquivalent = getUnorderedEquivalence(Equivalence.Number)

  test('should ignore the order of the elements', () =>
    checkProperty(
      Arbitrary.array(Arbitrary.schema(Schema.Int), { maxLength: 4 }),
      as => getPermutations(as).every(_ => isEquivalent(as, _)),
    ))

  test('should consider repeated and missing elements', () => {
    expect(isEquivalent([1, 1, 2], [1, 2, 2])).toBe(false)
    expect(isEquivalent([1], [1, 1])).toBe(false)
    expect(isEquivalent([1, 1], [1])).toBe(false)
    expect(isEquivalent([1], [])).toBe(false)
  })
})
