import { Layer } from 'effect'
import { Repository } from '.'
import { MetadataRepositoriesLive } from './metadata/live'
import { TeamsRepositoriesLive } from './teams/live'

export const RepositoryDefault = Layer.succeed(Repository, {
  metadata: MetadataRepositoriesLive,
  teams: TeamsRepositoriesLive,
})
