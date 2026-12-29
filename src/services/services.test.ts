import { beforeEach, describe, expect, test } from 'bun:test'
import { ByteSize, Effect, FileSystem, Layer, Option, Stream } from 'effect'
import { TestClock } from 'effect/testing'
import packageJSON from 'src/../package.json'
import { nativeMocks } from 'src/mocks/libs'
import { asyncStorageData } from 'src/mocks/libs/async-storage'
import { expoFiles } from 'src/mocks/libs/expo-file-system'
import { alertActions } from 'src/state/alert'
import { Alert } from './Alert'
import { AsyncStorage } from './AsyncStorage'
import { AsyncStorageDefault } from './AsyncStorage/default'
import { DocumentPicker } from './DocumentPicker'
import { DocumentPickerDefault } from './DocumentPicker/default'
import { FileSystemDirectories } from './FileSystem/Directories'
import { FileSystemDirectoriesExpo } from './FileSystem/Directories/default'
import { FileSystemExpo } from './FileSystem/expo'
import { FileSystemMemory } from './FileSystem/memory'
import { IdGenerator } from './IdGenerator'
import { Linking } from './Linking'
import { LinkingDefault } from './Linking/default'
import { MetadataService } from './Metadata'
import { MetadataServiceDefault } from './Metadata/default'
import { SafeAreaService } from './SafeArea'
import { ShareService } from './Share'
import { ShareServiceDefault } from './Share/default'
import { SplashScreen } from './SplashScreen'
import { SplashScreenDefault } from './SplashScreen/default'

beforeEach(() => {
  asyncStorageData.clear()
  expoFiles.clear()
})

describe('Alert', () => {
  const alert = { type: 'success', title: 'Title', message: 'Text' } as const
  const run = <A, E>(effect: Effect.Effect<A, E, Alert>) =>
    effect.pipe(
      Effect.provide(Layer.provideMerge(Alert.Default, TestClock.layer())),
      Effect.runPromise,
    )

  test('should disappear 5 seconds after the last alert', () =>
    run(
      Effect.gen(function* () {
        yield* TestClock.adjust('6 seconds')
        yield* Alert.alert(alert)
        yield* TestClock.adjust('4 seconds')
        expect(alertActions.get()).toEqual(alert)
        yield* Alert.alert({ ...alert, title: 'Other' })
        yield* TestClock.adjust('4 seconds')
        expect(alertActions.get()?.title).toBe('Other')
        yield* TestClock.adjust('1 second')
        expect(alertActions.get()).toBeNull()
      }),
    ))

  test('should be dismissed', () =>
    run(
      Effect.gen(function* () {
        yield* Alert.alert(alert)
        yield* Alert.dismiss()
        expect(alertActions.get()).toBeNull()
      }),
    ))
})

describe('AsyncStorage', () => {
  test('should store and remove items', () =>
    Effect.gen(function* () {
      const storage = yield* AsyncStorage
      yield* storage.setItem({ key: 'a', value: '1' })
      expect(yield* storage.getItem('a')).toBe('1')
      yield* storage.removeItem('a')
      expect(yield* storage.getItem('a')).toBeNull()
    }).pipe(Effect.provide(AsyncStorageDefault), Effect.runPromise))
})

describe('DocumentPicker', () => {
  const getDocument = () =>
    DocumentPicker.use(_ => _.getDocument({ type: ['application/json'] })).pipe(
      Effect.provide(DocumentPickerDefault),
    )

  test('should return the selected document', async () => {
    const asset = { uri: 'file:///a.json' }
    nativeMocks.getDocumentAsync.mockResolvedValueOnce({
      canceled: false,
      assets: [asset],
    })
    expect(await Effect.runPromise(getDocument())).toEqual(asset)
    expect(nativeMocks.getDocumentAsync).toHaveBeenLastCalledWith({
      type: ['application/json'],
      multiple: false,
      copyToCacheDirectory: false,
    })
  })

  test('should fail if there is no document', async () => {
    const getError = () => Effect.runPromise(Effect.flip(getDocument()))
    expect((await getError())._tag).toBe('CanceledOperationError')
    nativeMocks.getDocumentAsync.mockResolvedValueOnce({
      canceled: false,
      assets: [],
    })
    expect((await getError())._tag).toBe('DocumentPickerError')
    nativeMocks.getDocumentAsync.mockRejectedValueOnce('failure')
    expect(await getError()).toMatchObject({
      _tag: 'DocumentPickerError',
      cause: { message: 'failure' },
    })
  })
})

describe.each([
  ['FileSystemExpo', FileSystemExpo],
  ['FileSystemMemory', FileSystemMemory],
])('%s', (_name, layer) => {
  const run = <A, E>(
    f: (fs: FileSystem.FileSystem) => Effect.Effect<A, E>,
  ): Promise<A> =>
    FileSystem.FileSystem.use(f).pipe(Effect.provide(layer), Effect.runPromise)

  test('should write, copy, read and remove files', () =>
    run(fs =>
      Effect.gen(function* () {
        yield* fs.makeDirectory('/dir', { recursive: true })
        yield* fs.writeFileString('/dir/a', 'olá')
        yield* fs.copyFile('/dir/a', '/dir/b')
        expect(yield* fs.readFileString('/dir/b')).toBe('olá')
        expect(yield* fs.stat('/dir/b')).toMatchObject({
          type: 'File',
          size: ByteSize.bytes(4),
        })
        yield* fs.remove('/dir/a')
        expect(yield* fs.exists('/dir/a')).toBe(false)
        expect(yield* fs.exists('/dir/b')).toBe(true)
      }),
    ))

  test('should fail if the file does not exist', () =>
    run(fs =>
      Effect.gen(function* () {
        const errors = yield* Effect.all([
          Effect.flip(fs.readFile('/a')),
          Effect.flip(fs.copyFile('/a', '/b')),
          Effect.flip(fs.stat('/a')),
          Effect.flip(fs.access('/a')),
        ])
        expect(errors.map(_ => _._tag)).toEqual(
          errors.map(() => 'PlatformError' as const),
        )
        expect(errors[2].reason._tag).toBe('NotFound')
        expect(errors[3].reason._tag).toBe('NotFound')
        yield* fs.remove('/a', { force: true })
      }),
    ))
})

describe('FileSystemExpo', () => {
  test('should identify directories and errors removing files', () =>
    FileSystem.FileSystem.use(fs =>
      Effect.gen(function* () {
        yield* fs.makeDirectory('/dir')
        expect((yield* fs.stat('/dir')).type).toBe('Directory')
        expect((yield* Effect.flip(fs.remove('/a')))._tag).toBe('PlatformError')
      }),
    ).pipe(Effect.provide(FileSystemExpo), Effect.runPromise))

  test('should use the directories of the application', () => {
    expect(
      FileSystemDirectories.pipe(
        Effect.provide(FileSystemDirectoriesExpo),
        Effect.runSync,
      ),
    ).toEqual({ document: 'file:///document', cache: 'file:///cache' })
  })
})

describe('FileSystemMemory', () => {
  test('should copy the content of URLs selected on the browser', () =>
    FileSystem.FileSystem.use(fs =>
      Effect.gen(function* () {
        const url = URL.createObjectURL(new Blob(['content']))
        yield* fs.copyFile(url, '/a')
        URL.revokeObjectURL(url)
        expect(yield* fs.readFileString('/a')).toBe('content')
        yield* fs.copyFile('data:text/plain,text', '/a')
        expect(yield* fs.readFileString('/a')).toBe('text')
        const error = yield* Effect.flip(fs.copyFile(url, '/a'))
        expect(error._tag).toBe('PlatformError')
      }),
    ).pipe(Effect.provide(FileSystemMemory), Effect.runPromise))
})

describe('IdGenerator', () => {
  test('should generate unique ids', () => {
    const ids = Effect.replicateEffect(IdGenerator.generate(), 100).pipe(
      Effect.provide(IdGenerator.Default),
      Effect.runSync,
    )
    expect(new Set(ids).size).toBe(100)
  })
})

describe('Linking', () => {
  const run = <A, E>(effect: Effect.Effect<A, E, Linking>) =>
    effect.pipe(Effect.provide(LinkingDefault), Effect.runPromise)

  test('should open URLs ignoring failures', async () => {
    nativeMocks.openURL.mockRejectedValueOnce(new Error())
    await run(Linking.use(_ => _.openURL('https://example.com')))
    expect(nativeMocks.openURL).toHaveBeenLastCalledWith('https://example.com')
  })

  test('should get the initial URL', async () => {
    const getInitialURL = () => run(Linking.use(_ => _.getInitialURL()))
    nativeMocks.getInitialURL.mockResolvedValueOnce('file:///a.json')
    expect(await getInitialURL()).toBe('file:///a.json')
    nativeMocks.getInitialURL.mockRejectedValueOnce(new Error())
    expect(await getInitialURL()).toBeNull()
  })

  test('should listen to URLs until the stream is finished', async () => {
    const urls = run(
      Stream.unwrap(Linking.useSync(_ => _.startLinkingStream())).pipe(
        Stream.take(2),
        Stream.runCollect,
      ),
    )
    while (!nativeMocks.urlListeners.size) await Bun.sleep(1)
    nativeMocks.urlListeners.forEach(_ => _({ url: 'a' }))
    nativeMocks.urlListeners.forEach(_ => _({ url: 'b' }))
    expect(await urls).toEqual(['a', 'b'])
    expect(nativeMocks.urlListeners.size).toBe(0)
  })
})

describe('Metadata', () => {
  const getMetadata = () =>
    Effect.gen(function* () {
      const service = yield* MetadataService
      const metadata = yield* service.get()
      expect(yield* service.get()).toEqual(metadata)
      return metadata
    }).pipe(Effect.provide(MetadataServiceDefault), Effect.runPromise)

  test('should identify the installation', async () => {
    const first = await getMetadata()
    const second = await getMetadata()
    expect(first.isFirstLaunch).toBe(true)
    expect(second.isFirstLaunch).toBe(false)
    expect(second.installation).toEqual(first.installation)
    expect(second.launch).not.toEqual(first.launch)
  })

  test('should describe the device and the application', async () => {
    expect(await getMetadata()).toMatchObject({
      device: { modelName: 'Phone', osVersion: '16', platformApiLevel: 36 },
      application: {
        version: packageJSON.version,
        native: { version: '1.2.3', buildVersion: '45' },
      },
      preferences: { languageCode: 'en', regionCode: 'US' },
    })
  })
})

describe('Share', () => {
  const run = <A, E>(effect: Effect.Effect<A, E, ShareService>) =>
    effect.pipe(Effect.provide(ShareServiceDefault), Effect.runPromise)

  test('should share messages', async () => {
    const message = { title: 'Title', message: 'Text' }
    await run(ShareService.use(_ => _.shareMessage(message)))
    expect(nativeMocks.share).toHaveBeenLastCalledWith(message)
  })

  test('should share files ignoring failures', async () => {
    const mimeType = 'application/json'
    nativeMocks.shareAsync.mockRejectedValueOnce(new Error())
    await run(
      ShareService.use(_ =>
        _.shareFile({ title: 'Title', uri: 'a', mimeType }),
      ),
    )
    expect(nativeMocks.shareAsync).toHaveBeenLastCalledWith('a', {
      dialogTitle: 'Title',
      mimeType,
    })
  })
})

describe('SafeArea', () => {
  test('should not have initial metrics', () => {
    expect(
      SafeAreaService.use(_ => _.initialMetrics()).pipe(
        Effect.provide(SafeAreaService.Default),
        Effect.runSync,
      ),
    ).toEqual(Option.none())
  })
})

describe('SplashScreen', () => {
  test('should control the splash screen', async () => {
    const calls = nativeMocks.hideAsync.mock.calls.length
    await Effect.gen(function* () {
      const splashScreen = yield* SplashScreen
      yield* splashScreen.preventAutoHide()
      yield* splashScreen.hide()
    }).pipe(Effect.provide(SplashScreenDefault), Effect.runPromise)
    expect(nativeMocks.preventAutoHideAsync).toHaveBeenCalled()
    expect(nativeMocks.hideAsync).toHaveBeenCalledTimes(calls + 1)
  })
})
