import { beforeEach, describe, expect, test } from 'bun:test'
import {
  Effect,
  FileSystem,
  Layer,
  Option,
  Path,
  Queue,
  Ref,
  References,
  Stream,
} from 'effect'
import { TestClock } from 'effect/testing'
import { startApp } from './app'
import { makeGroup, soccerReference } from './mocks/data'
import { asyncStorageData } from './mocks/libs/async-storage'
import { Alert } from './services/Alert'
import { FileSystemDirectories } from './services/FileSystem/Directories'
import { FileSystemMemory } from './services/FileSystem/memory'
import { IdGenerator } from './services/IdGenerator'
import { Linking } from './services/Linking'
import { RepositoryDefault } from './services/Repositories/default'
import { SplashScreenDefault } from './services/SplashScreen/default'
import { appStateMachine, appStateMachineInstance } from './state'
import { alertActions } from './state/alert'

const { ref, actions } = appStateMachineInstance

// Files opened using the app, the first one is the reason the app was opened
const openedUrls = Queue.unbounded<string>().pipe(Effect.runSync)

const testLayer = Layer.mergeAll(
  SplashScreenDefault,
  RepositoryDefault,
  Alert.Default,
  FileSystemMemory,
  Path.layer,
  FileSystemDirectories.Test,
  IdGenerator.Test,
  Layer.succeed(Linking, {
    openURL: () => Effect.void,
    getInitialURL: () =>
      Queue.poll(openedUrls).pipe(Effect.map(Option.getOrNull)),
    startLinkingStream: () => Stream.fromQueue(openedUrls),
  }),
  Layer.succeed(References.MinimumLogLevel, 'None'),
).pipe(Layer.provideMerge(TestClock.layer()))

const run = <A, E>(
  effect: Effect.Effect<A, E, Layer.Success<typeof testLayer>>,
) => effect.pipe(Effect.provide(testLayer), Effect.runPromise)

// The promises of the native modules are not controlled by the test clock
const waitUntil = (condition: () => boolean) =>
  Effect.promise(async () => {
    while (!condition()) await Bun.sleep(1)
  })

beforeEach(() => {
  asyncStorageData.clear()
  alertActions.set(null)
  Ref.set(ref, appStateMachine.initialState).pipe(Effect.runSync)
})

describe('startApp', () => {
  test('should import the files opened using the app', async () => {
    const file = (version: number) =>
      JSON.stringify({
        application: 'sorteio-times',
        type: 'group',
        version,
        data: {
          id: 'g1',
          name: 'Imported',
          players: [],
          modality: soccerReference,
        },
      })
    await run(
      Effect.gen(function* () {
        const fs = yield* FileSystem.FileSystem
        yield* fs.writeFileString('/new.json', file(3))
        yield* fs.writeFileString('/valid.json', file(2))
        const open = (url: string) =>
          Effect.gen(function* () {
            alertActions.set(null)
            yield* Queue.offer(openedUrls, url)
            yield* waitUntil(() => alertActions.get() !== null)
            return alertActions.get()?.message
          })

        yield* Queue.offer(openedUrls, '/new.json')
        yield* startApp
        yield* waitUntil(() => alertActions.get() !== null)
        expect(alertActions.get()).toMatchObject({
          type: 'error',
          title: 'Failed to import group',
        })
        expect(actions.groups.get()).toEqual({})

        expect(yield* open('/valid.json')).toBe('Group imported')
        expect(Object.values(actions.groups.get())).toEqual([
          makeGroup({ id: '1', name: 'Imported' }),
        ])

        expect(yield* open('/missing.json')).toBe('Unable to access the file.')
      }),
    )
  })

  test('should load the saved data and save the changes', async () => {
    const group = makeGroup()
    asyncStorageData.set('teams/Groups', JSON.stringify({ [group.id]: group }))
    await run(
      Effect.gen(function* () {
        yield* startApp
        expect(Ref.getUnsafe(ref).groups).toEqual({ [group.id]: group })

        actions.groups.key(group.id)?.update(_ => ({ ..._, name: 'Renamed' }))
        yield* TestClock.adjust('900 millis')
        expect(asyncStorageData.get('teams/Groups')).not.toContain('Renamed')
        yield* TestClock.adjust('200 millis')
        yield* waitUntil(
          () =>
            asyncStorageData.get('teams/Groups')?.includes('Renamed') ?? false,
        )
      }),
    )
  })
})
