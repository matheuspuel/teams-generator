import { Effect, type Schema, flow, pipe } from 'effect'
import { makeJsonCodec } from '../JsonCodec'
import { AsyncStorageFP } from './wrapper'

export type Storage<A> = {
  get: () => Effect.Effect<A, unknown>
  set: (value: A) => Effect.Effect<void, unknown>
  remove: () => Effect.Effect<void, void>
}

export const createStorage = <A, I>({
  key,
  schema,
}: {
  key: string
  schema: Schema.Codec<A, I>
}): Storage<A> => {
  const codec = makeJsonCodec(schema)
  return {
    get: () =>
      pipe(
        AsyncStorageFP.getItem(key),
        Effect.flatMap(Effect.fromNullishOr),
        Effect.flatMap(codec.decode),
      ),
    set: flow(codec.encode, Effect.flatMap(AsyncStorageFP.setItem(key))),
    remove: () => AsyncStorageFP.removeItem(key),
  }
}
