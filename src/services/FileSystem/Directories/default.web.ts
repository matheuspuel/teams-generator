import { Layer } from 'effect'
import { FileSystemDirectories } from '.'

export const FileSystemDirectoriesExpo = Layer.succeed(FileSystemDirectories, {
  document: '/document',
  cache: '/cache',
})
