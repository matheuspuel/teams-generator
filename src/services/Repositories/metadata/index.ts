import type { InstallationRepository } from './Installation'
import type { StorageVersionRepository } from './StorageVersion'

export type MetadataRepositories = {
  Installation: InstallationRepository
  StorageVersion: StorageVersionRepository
}
