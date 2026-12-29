import { Context } from 'effect'
import type { MetadataRepositories } from './metadata'
import type { TeamsRepositories } from './teams'

export type RepositoryImplementation = {
  metadata: MetadataRepositories
  teams: TeamsRepositories
}

export class Repository extends Context.Service<
  Repository,
  RepositoryImplementation
>()('Repository') {}
