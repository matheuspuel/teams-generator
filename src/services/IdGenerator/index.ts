import { createId } from '@paralleldrive/cuid2'
import { Context, Effect, Layer } from 'effect'
import { Id } from 'src/utils/Entity'

export class IdGenerator extends Context.Service<
  IdGenerator,
  { generate: () => Effect.Effect<Id> }
>()('IdGenerator') {
  static generate = () => IdGenerator.use(_ => _.generate())

  static Default = Layer.succeed(IdGenerator, {
    generate: () => Effect.sync(() => Id.make(createId())),
  })

  static Test = Layer.effect(
    IdGenerator,
    Effect.sync(() => {
      let currentId = 0
      return {
        generate: () => Effect.sync(() => Id.make((++currentId).toString())),
      }
    }),
  )
}
