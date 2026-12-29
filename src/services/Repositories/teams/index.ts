import type { GroupOrderRepository } from './GroupOrder'
import type { GroupsRepository } from './Groups'
import type { ModalityRepository } from './Modality'
import type { ParameterRepository } from './Parameters'
import type { PreferencesRepository } from './Preferences'

export type TeamsRepositories = {
  Parameters: ParameterRepository
  Groups: GroupsRepository
  GroupOrder: GroupOrderRepository
  Modality: ModalityRepository
  Preferences: PreferencesRepository
}
