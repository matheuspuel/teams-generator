import { Arbitrary, Effect } from 'effect'

/** Throws describing the smallest counter example if the property is false */
export const checkProperty = async <A, E>(
  arbitrary: Arbitrary.Arbitrary<A>,
  property: (value: A) => boolean | Effect.Effect<boolean, E>,
): Promise<void> => {
  const result = await Arbitrary.checkEffect(arbitrary, property).pipe(
    Effect.runPromise,
  )
  const failure = Arbitrary.formatCheckFailure(result)
  if (failure !== undefined) throw new Error(failure)
}
