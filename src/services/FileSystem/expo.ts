import { ByteSize, Effect, FileSystem, Layer, Option, Stream } from 'effect'
import { systemError } from 'effect/PlatformError'
import * as ExpoFileSystem from 'expo-file-system'

export const FileSystemExpo = Layer.succeed(
  FileSystem.FileSystem,
  FileSystem.make({
    access: (path, _options) =>
      Effect.gen(function* () {
        const exists = yield* Effect.try({
          try: () => new ExpoFileSystem.File(path).exists,
          catch: e =>
            systemError({
              method: 'access',
              module: 'FileSystem',
              _tag: 'Unknown',
              cause: e,
              pathOrDescriptor: path,
            }),
        })
        if (exists) return yield* Effect.void
        return yield* Effect.fail(
          systemError({
            method: 'access',
            module: 'FileSystem',
            _tag: 'NotFound',
            pathOrDescriptor: path,
            description: 'No such file or directory',
          }),
        )
      }),
    chmod: () => Effect.die('not implemented'),
    chown: () => Effect.die('not implemented'),
    copy: () => Effect.die('not implemented'),
    copyFile: (from, to) =>
      Effect.tryPromise({
        try: () =>
          new ExpoFileSystem.File(from).copy(new ExpoFileSystem.File(to)),
        catch: e =>
          systemError({
            method: 'copyFile',
            module: 'FileSystem',
            _tag: 'Unknown',
            cause: e,
            pathOrDescriptor: `from: ${from}, to: ${to}`,
          }),
      }),
    link: () => Effect.die('not implemented'),
    lstat: () => Effect.die('not implemented'),
    makeDirectory: (path, options) =>
      Effect.try({
        try: () =>
          new ExpoFileSystem.Directory(path).create({
            intermediates: options?.recursive,
            idempotent: true,
          }),
        catch: e =>
          systemError({
            method: 'makeDirectory',
            module: 'FileSystem',
            _tag: 'Unknown',
            cause: e,
            pathOrDescriptor: path,
          }),
      }),
    makeTempDirectory: () => Effect.die('not implemented'),
    makeTempDirectoryScoped: () => Effect.die('not implemented'),
    makeTempFile: () => Effect.die('not implemented'),
    makeTempFileScoped: () => Effect.die('not implemented'),
    open: () => Effect.die('not implemented'),
    readDirectoryEntries: () => Effect.die('not implemented'),
    readDirectory: () => Effect.die('not implemented'),
    readFile: path =>
      Effect.tryPromise({
        try: () => new ExpoFileSystem.File(path).bytes(),
        catch: e =>
          systemError({
            method: 'readFile',
            module: 'FileSystem',
            _tag: 'Unknown',
            cause: e,
            pathOrDescriptor: path,
          }),
      }),
    readLink: () => Effect.die('not implemented'),
    realPath: () => Effect.die('not implemented'),
    remove: (path, options) =>
      Effect.try({
        try: () => new ExpoFileSystem.File(path).delete(),
        catch: e =>
          systemError({
            method: 'remove',
            module: 'FileSystem',
            _tag: 'Unknown',
            cause: e,
            pathOrDescriptor: path,
          }),
      }).pipe(effect => (options?.force ? Effect.ignore(effect) : effect)),
    rename: () => Effect.die('not implemented'),
    stat: path =>
      Effect.try({
        try: () => new ExpoFileSystem.File(path),
        catch: e =>
          systemError({
            method: 'stat',
            module: 'FileSystem',
            _tag: 'Unknown',
            cause: e,
            pathOrDescriptor: path,
          }),
      }).pipe(
        Effect.filterOrFail(
          _ => _.exists,
          () =>
            systemError({
              method: 'stat',
              module: 'FileSystem',
              _tag: 'NotFound',
              pathOrDescriptor: path,
              description: 'No such file or read operation denied',
            }),
        ),
        Effect.map((_): FileSystem.File.Info => ({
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
          size: ByteSize.bytes(_.size),
          blksize: Option.none(),
          blocks: Option.none(),
        })),
        Effect.catch(() =>
          Effect.try({
            try: () => new ExpoFileSystem.Directory(path),
            catch: e =>
              systemError({
                method: 'stat',
                module: 'FileSystem',
                _tag: 'Unknown',
                cause: e,
                pathOrDescriptor: path,
              }),
          }).pipe(
            Effect.filterOrFail(
              _ => _.exists,
              () =>
                systemError({
                  method: 'stat',
                  module: 'FileSystem',
                  _tag: 'NotFound',
                  pathOrDescriptor: path,
                  description: 'No such directory or access denied',
                }),
            ),
            Effect.map((_): FileSystem.File.Info => ({
              type: 'Directory',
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
              size: ByteSize.bytes(_.size ?? 0),
              blksize: Option.none(),
              blocks: Option.none(),
            })),
          ),
        ),
      ),
    symlink: () => Effect.die('not implemented'),
    truncate: () => Effect.die('not implemented'),
    utimes: () => Effect.die('not implemented'),
    watch: () => Stream.die('not implemented'),
    writeFile: (path, data) =>
      Effect.try({
        try: () => new ExpoFileSystem.File(path).write(data),
        catch: e =>
          systemError({
            method: 'writeFile',
            module: 'FileSystem',
            _tag: 'Unknown',
            cause: e,
            pathOrDescriptor: path,
          }),
      }),
  }),
)
