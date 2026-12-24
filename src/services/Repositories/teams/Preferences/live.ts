import { Schema } from 'effect'
import { createStorage } from 'src/utils/storage'
import type { PreferencesRepository } from '.'

export interface Preferences extends Schema.Schema.Type<typeof Preferences> {}
export const Preferences = Schema.Struct({
  isRatingVisible: Schema.Boolean,
})

export const PreferencesRepositoryLive: PreferencesRepository = createStorage({
  key: 'core/preferences',
  schema: Preferences,
})
