import { Effect, Layer, Queue, Stream, pipe } from 'effect'
import * as ExpoLinking from 'expo-linking'
import { Linking } from '.'

export const LinkingDefault = Layer.succeed(Linking, {
  openURL: (url: string) =>
    pipe(
      Effect.tryPromise(() => ExpoLinking.openURL(url)),
      Effect.ignore,
    ),
  getInitialURL: () =>
    pipe(
      Effect.tryPromise(() => ExpoLinking.getInitialURL()),
      Effect.orElseSucceed(() => null),
    ),
  startLinkingStream: () =>
    Stream.callback<string>(queue =>
      Effect.acquireRelease(
        Effect.sync(() =>
          ExpoLinking.addEventListener('url', e =>
            Queue.offerUnsafe(queue, e.url),
          ),
        ),
        subscription => Effect.sync(() => subscription.remove()),
      ),
    ),
})
