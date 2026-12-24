import { Effect, Schema } from 'effect'

/**
 * Converts between values and JSON strings.
 *
 * Schema classes only encode their own instances, but most values of the state
 * are plain objects, because they are updated by spreading. So the instances
 * are constructed before encoding.
 */
export const makeJsonCodec = <A, I>(schema: Schema.Codec<A, I>) => {
  const codec = Schema.fromJsonString(Schema.toCodecJson(schema))
  return {
    decode: Schema.decodeEffect(codec),
    encode: (value: A) =>
      Effect.flatMap(schema.makeEffect(value), Schema.encodeEffect(codec)),
  }
}
