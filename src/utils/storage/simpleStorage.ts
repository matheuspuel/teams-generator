import { Effect, Schema, flow } from 'effect'
import { AsyncStorageFP } from './wrapper'

const UnknownFromJsonString = Schema.fromJsonString(Schema.Unknown)

const get: (key: string) => Effect.Effect<unknown, unknown> = flow(
  AsyncStorageFP.getItem,
  Effect.flatMap(Effect.fromNullishOr),
  Effect.flatMap(Schema.decodeUnknownEffect(UnknownFromJsonString)),
)

const set: (
  key: string,
) => (value: unknown) => Effect.Effect<void, unknown> = key =>
  flow(
    Schema.encodeUnknownEffect(UnknownFromJsonString),
    Effect.flatMap(AsyncStorageFP.setItem(key)),
  )

const remove: (key: string) => Effect.Effect<void, void> =
  AsyncStorageFP.removeItem

export const SimpleStorage = {
  get,
  set,
  remove,
}
