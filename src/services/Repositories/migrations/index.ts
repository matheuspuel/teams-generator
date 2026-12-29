import { Effect } from 'effect'
import { Repository } from '..'
import { migration1 } from './migration1'

export const runMigrations = Effect.gen(function* () {
  const { metadata } = yield* Repository
  const { version } = yield* metadata.StorageVersion.get().pipe(
    Effect.orElseSucceed(() => ({ version: 0 })),
  )
  if (version < 1) yield* migration1
})
