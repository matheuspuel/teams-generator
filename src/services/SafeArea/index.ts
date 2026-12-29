import { Context, Effect, Layer, Option } from 'effect'
import type { Metrics } from 'react-native-safe-area-context'

export class SafeAreaService extends Context.Service<
  SafeAreaService,
  { initialMetrics: () => Effect.Effect<Option.Option<Metrics>> }
>()('SafeAreaService') {
  static Default = Layer.succeed(SafeAreaService, {
    initialMetrics: () => Effect.succeed(Option.none()),
  })
}
