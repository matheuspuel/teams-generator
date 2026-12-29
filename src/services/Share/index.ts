import { Context, type Effect } from 'effect'

export class ShareService extends Context.Service<
  ShareService,
  {
    shareMessage: (args: {
      title: string
      message: string
    }) => Effect.Effect<void>
    shareFile: (args: {
      title: string
      uri: string
      mimeType?: string
    }) => Effect.Effect<void>
  }
>()('ShareService') {}
