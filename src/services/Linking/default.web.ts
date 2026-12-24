import { Effect, Layer, Stream } from 'effect'
import { Linking } from '.'

// On web the URL is only used for navigation, it never refers to a shared file
export const LinkingDefault = Layer.succeed(Linking, {
  openURL: url => Effect.sync(() => void window.open(url, '_blank')),
  getInitialURL: () => Effect.succeed(null),
  startLinkingStream: () => Stream.empty,
})
