import { Context, Layer } from 'effect'

export class FileSystemDirectories extends Context.Service<
  FileSystemDirectories,
  {
    document: string
    cache: string
  }
>()('FileSystemDirectories') {
  static Test = Layer.succeed(FileSystemDirectories, {
    document: '/document',
    cache: '/cache',
  })
}
