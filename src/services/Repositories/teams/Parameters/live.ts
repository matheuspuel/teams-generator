import { Effect, Schema, SchemaIssue, SchemaTransformation } from 'effect'
import { Parameters } from 'src/datatypes'
import { createStorage } from 'src/utils/storage'
import type { ParameterRepository } from '.'

export const ParametersRepositoryLive: ParameterRepository = createStorage({
  key: 'core/parameters',
  schema: Schema.Union([
    Parameters.Parameters,
    Parameters.SchemaV1.pipe(
      Schema.decodeTo(
        Schema.toType(Parameters.Parameters),
        SchemaTransformation.transformEffect<
          Parameters,
          Schema.Schema.Type<typeof Parameters.SchemaV1>
        >({
          decode: v =>
            Effect.succeed(
              Parameters.Parameters.make({
                ...v,
                teamsCountMethod: { _tag: 'count' },
                playersRequired: 11,
              }),
            ),
          encode: v =>
            Effect.fail(
              new SchemaIssue.Forbidden(
                { message: 'V1 parameters can not be written' },
                v,
              ),
            ),
        }),
      ),
    ),
  ]),
})
