import { Context, type Effect } from 'effect'
import type { UnknownError } from 'effect/Cause'

export class AsyncStorage extends Context.Service<
  AsyncStorage,
  {
    getItem: (key: string) => Effect.Effect<string | null, UnknownError>
    setItem: ({
      key,
      value,
    }: {
      key: string
      value: string
    }) => Effect.Effect<void, UnknownError>
    removeItem: (key: string) => Effect.Effect<void, UnknownError>
  }
>()('AsyncStorage') {}
