import { Effect, Schema, flow, pipe } from 'effect'
import { SimpleStorage } from './simpleStorage'

export type Storage<A> = {
  get: () => Effect.Effect<A, unknown>
  set: (value: A) => Effect.Effect<void, unknown>
  remove: () => Effect.Effect<void, void>
}

export const createStorage: <A, I>(args: {
  key: string
  schema: Schema.Codec<A, I>
}) => Storage<A> = ({ key, schema }) => ({
  get: () =>
    pipe(
      key,
      SimpleStorage.get,
      Effect.flatMap(Schema.decodeUnknownEffect(schema)),
    ),
  set: flow(
    Schema.encodeEffect(schema),
    Effect.flatMap(SimpleStorage.set(key)),
  ),
  remove: () => SimpleStorage.remove(key),
})
