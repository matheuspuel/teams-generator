import { Effect, FileSystem, Layer } from 'effect'
import { ShareService } from '.'

export const ShareServiceDefault = Layer.effect(
  ShareService,
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem
    return {
      shareMessage: ({ title, message }) =>
        Effect.tryPromise(() =>
          'share' in navigator
            ? navigator.share({ title, text: message })
            : (navigator as Navigator).clipboard.writeText(message),
        ).pipe(Effect.ignore),
      shareFile: ({ uri, mimeType }) =>
        Effect.gen(function* () {
          const data = yield* fs.readFile(uri)
          const url = URL.createObjectURL(
            new Blob([new Uint8Array(data)], { type: mimeType }),
          )
          const link = document.createElement('a')
          link.href = url
          link.download = uri.split('/').at(-1) ?? 'file'
          link.click()
          URL.revokeObjectURL(url)
        }).pipe(Effect.ignore),
    }
  }),
)
