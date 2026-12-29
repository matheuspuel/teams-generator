import { Context, Effect, Layer, Stream, SubscriptionRef, pipe } from 'effect'
import { alertActions } from 'src/state/alert'

type AlertContent = {
  type: 'error' | 'success'
  title: string
  message: string
}

export class Alert extends Context.Service<
  Alert,
  {
    alert: (args: AlertContent) => Effect.Effect<void>
    dismiss: () => Effect.Effect<void>
  }
>()('Alert') {
  static alert = (args: AlertContent) => Alert.use(_ => _.alert(args))
  static dismiss = () => Alert.use(_ => _.dismiss())

  static Default = Layer.effect(
    Alert,
    Effect.gen(function* () {
      const ref = yield* SubscriptionRef.make<void>(undefined)
      yield* pipe(
        SubscriptionRef.changes(ref),
        Stream.debounce('5 seconds'),
        Stream.runForEach(() => Effect.sync(() => alertActions.set(null))),
        Effect.forkScoped,
      )
      return {
        alert: args =>
          pipe(
            Effect.sync(() => alertActions.set(args)),
            Effect.andThen(SubscriptionRef.set(ref, undefined)),
          ),
        dismiss: () => Effect.sync(() => alertActions.set(null)),
      }
    }),
  )
}
