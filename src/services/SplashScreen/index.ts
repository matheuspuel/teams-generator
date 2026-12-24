import { Context, type Effect } from 'effect'

export class SplashScreen extends Context.Service<
  SplashScreen,
  {
    preventAutoHide: () => Effect.Effect<void>
    hide: () => Effect.Effect<void>
  }
>()('SplashScreen') {}
