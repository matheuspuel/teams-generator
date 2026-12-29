import { ByteSize, Effect, FileSystem, Layer, Option } from 'effect'
import { systemError } from 'effect/PlatformError'

const notFound = (method: string, path: string) =>
  systemError({
    _tag: 'NotFound',
    module: 'FileSystem',
    method,
    pathOrDescriptor: path,
    description: 'No such file',
  })

/** File system that only lives in memory, able to copy files from URLs */
export const makeMemoryFileSystem = () => {
  const files = new Map<string, Uint8Array>()

  const readFile = (method: string) => (path: string) =>
    Effect.suspend(() => {
      const data = files.get(path)
      return data ? Effect.succeed(data) : Effect.fail(notFound(method, path))
    })

  const fetchFile = (url: string) =>
    Effect.tryPromise({
      try: async () => new Uint8Array(await (await fetch(url)).arrayBuffer()),
      catch: cause =>
        systemError({
          _tag: 'Unknown',
          module: 'FileSystem',
          method: 'copyFile',
          pathOrDescriptor: url,
          cause,
        }),
    })

  return FileSystem.make({
    ...FileSystem.makeNoop({}),
    access: path => Effect.asVoid(readFile('access')(path)),
    copyFile: (from, to) =>
      (/^(blob|data):/.test(from)
        ? fetchFile(from)
        : readFile('copyFile')(from)
      ).pipe(Effect.map(data => void files.set(to, data))),
    makeDirectory: () => Effect.void,
    readFile: readFile('readFile'),
    remove: path => Effect.sync(() => void files.delete(path)),
    stat: path =>
      Effect.map(readFile('stat')(path), data => ({
        type: 'File',
        mtime: Option.none(),
        atime: Option.none(),
        birthtime: Option.none(),
        dev: 0n,
        ino: Option.none(),
        mode: 0,
        nlink: Option.none(),
        uid: Option.none(),
        gid: Option.none(),
        rdev: Option.none(),
        size: ByteSize.bytes(data.length),
        blksize: Option.none(),
        blocks: Option.none(),
      })),
    writeFile: (path, data) => Effect.sync(() => void files.set(path, data)),
  })
}

export const FileSystemMemory = Layer.sync(
  FileSystem.FileSystem,
  makeMemoryFileSystem,
)
