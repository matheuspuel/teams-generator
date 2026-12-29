import { Context, type Effect, type Stream } from 'effect'

export class Linking extends Context.Service<
  Linking,
  {
    openURL: (url: string) => Effect.Effect<void>
    getInitialURL: () => Effect.Effect<string | null>
    startLinkingStream: () => Stream.Stream<string>
  }
>()('Linking') {}
