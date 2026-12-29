import { describe, expect, test } from 'bun:test'
import { StateMachine } from '@matheuspuel/state-machine'
import {
  Effect,
  FileSystem,
  Layer,
  Path,
  Ref,
  References,
  Schema,
  Stream,
} from 'effect'
import { Group, Modality } from 'src/datatypes'
import {
  type CustomModality,
  futsal,
  futsalPositions,
} from 'src/datatypes/Modality'
import {
  customModality,
  customReference,
  makeGroup,
  makePlayer,
  soccerReference,
} from 'src/mocks/data'
import {
  CanceledOperationError,
  DocumentPicker,
} from 'src/services/DocumentPicker'
import { FileSystemDirectories } from 'src/services/FileSystem/Directories'
import { FileSystemMemory } from 'src/services/FileSystem/memory'
import { IdGenerator } from 'src/services/IdGenerator'
import { Linking } from 'src/services/Linking'
import { ShareService } from 'src/services/Share'
import { appStateMachine } from 'src/state'
import { Id } from 'src/utils/Entity'
import {
  exportGroup,
  extractGroupFromDocumentPicker,
  setupReceiveURLHandler,
} from './group'

const modality0 = Schema.decodeSync(Modality.CustomModality)({
  _tag: 'CustomModality',
  id: 'm0',
  name: 'modality0',
  positions: [
    {
      abbreviation: 'p0',
      name: 'position0',
    },
    {
      abbreviation: 'p1',
      name: 'position1',
    },
    {
      abbreviation: 'p2',
      name: 'position2',
    },
  ],
})

const modality1 = Schema.decodeSync(Modality.CustomModality)({
  _tag: 'CustomModality',
  id: 'm1',
  name: 'modality1',
  positions: [
    {
      abbreviation: 'p0',
      name: 'position3',
    },
    {
      abbreviation: 'p4',
      name: 'position4',
    },
  ],
})

const modality2 = Schema.decodeSync(Modality.CustomModality)({
  _tag: 'CustomModality',
  id: 'm2',
  name: 'modality0',
  positions: [
    {
      abbreviation: 'p0',
      name: 'position5',
    },
    {
      abbreviation: 'p1',
      name: 'position6',
    },
  ],
})

const group0 = Schema.decodeSync(Group.Group)({
  id: 'g0',
  name: 'group0',
  modality: { _tag: 'StaticModality', id: 'm0' },
  players: [
    {
      id: 'p0',
      active: true,
      createdAt: 0,
      name: 'player0',
      positionAbbreviation: 'po0',
      rating: 1,
    },
  ],
})

const group1 = Schema.decodeSync(Group.Group)({
  id: 'g1',
  name: 'group1',
  modality: { _tag: 'CustomModality', id: 'm1' },
  players: [
    {
      id: 'p1',
      active: true,
      createdAt: 1,
      name: 'player1',
      positionAbbreviation: 'po3',
      rating: 3,
    },
    {
      id: 'p2',
      active: false,
      createdAt: 2,
      name: 'player2',
      positionAbbreviation: 'po4',
      rating: 7,
    },
  ],
})

const group2 = Schema.decodeSync(Group.Group)({
  id: 'g2',
  name: 'group2',
  modality: { _tag: 'CustomModality', id: 'm2' },
  players: [
    {
      id: 'p3',
      active: true,
      createdAt: 3,
      name: 'player3',
      positionAbbreviation: 'po5',
      rating: 3,
    },
    {
      id: 'p4',
      active: false,
      createdAt: 4,
      name: 'player4',
      positionAbbreviation: 'po6',
      rating: 7,
    },
  ],
})

const group3 = Schema.decodeSync(Group.Group)({
  id: 'g3',
  name: 'group3',
  modality: { _tag: 'StaticModality', id: futsal.id },
  players: [
    {
      id: 'p5',
      active: true,
      createdAt: 5,
      name: 'player5',
      positionAbbreviation: futsalPositions.f.abbreviation,
      rating: 5,
    },
    {
      id: 'p6',
      active: false,
      createdAt: 6,
      name: 'player6',
      positionAbbreviation: futsalPositions.ad.abbreviation,
      rating: 6,
    },
  ],
})

describe('importGroup state logic', () => {
  test('add group and modality', () => {
    const instance = StateMachine.run(appStateMachine)
    instance.actions.groups.insert(group0)
    instance.actions.customModalities.set([modality0])

    instance.actions
      .importGroupData({ ...group1, modality: modality1 })
      .pipe(Effect.provide(IdGenerator.Test), Effect.runSync)

    const state = Ref.getUnsafe(instance.ref)
    expect(state.groups).toEqual<typeof state.groups>({
      [group0.id]: group0,
      [Id.make('4')]: Schema.decodeSync(Group.Group)({
        id: '4',
        name: 'group1',
        modality: { _tag: 'CustomModality', id: '1' },
        players: [
          {
            id: '2',
            active: true,
            createdAt: 1,
            name: 'player1',
            positionAbbreviation: 'po3',
            rating: 3,
          },
          {
            id: '3',
            active: false,
            createdAt: 2,
            name: 'player2',
            positionAbbreviation: 'po4',
            rating: 7,
          },
        ],
      }),
    })
    expect(state.customModalities).toEqual<ReadonlyArray<CustomModality>>([
      modality0,
      Schema.decodeSync(Modality.CustomModality)({
        _tag: 'CustomModality',
        id: '1',
        name: 'modality1',
        positions: [
          {
            abbreviation: 'p0',
            name: 'position3',
          },
          {
            abbreviation: 'p4',
            name: 'position4',
          },
        ],
      }),
    ])
  })

  test('add group and reuse modality', () => {
    const instance = StateMachine.run(appStateMachine)
    instance.actions.groups.insert(group0)
    instance.actions.customModalities.set([modality0])

    instance.actions
      .importGroupData({ ...group2, modality: modality2 })
      .pipe(Effect.provide(IdGenerator.Test), Effect.runSync)

    const state = Ref.getUnsafe(instance.ref)
    expect(state.groups).toEqual<typeof state.groups>({
      [group0.id]: group0,
      [Id.make('3')]: Schema.decodeSync(Group.Group)({
        id: '3',
        name: 'group2',
        modality: { _tag: 'CustomModality', id: 'm0' },
        players: [
          {
            id: '1',
            active: true,
            createdAt: 3,
            name: 'player3',
            positionAbbreviation: 'po5',
            rating: 3,
          },
          {
            id: '2',
            active: false,
            createdAt: 4,
            name: 'player4',
            positionAbbreviation: 'po6',
            rating: 7,
          },
        ],
      }),
    })
    expect(state.customModalities).toStrictEqual<Array<CustomModality>>([
      modality0,
    ])
  })

  test('add group with static modality', () => {
    const instance = StateMachine.run(appStateMachine)
    instance.actions.groups.insert(group0)
    instance.actions.customModalities.set([modality0])

    instance.actions
      .importGroupData({
        ...group3,
        modality: { _tag: 'StaticModality', id: futsal.id },
      })
      .pipe(Effect.provide(IdGenerator.Test), Effect.runSync)

    const state = Ref.getUnsafe(instance.ref)
    expect(state.groups).toEqual<typeof state.groups>({
      [group0.id]: group0,
      [Id.make('3')]: Schema.decodeSync(Group.Group)({
        id: '3',
        name: 'group3',
        modality: { _tag: 'StaticModality', id: futsal.id },
        players: [
          {
            id: '1',
            active: true,
            createdAt: 5,
            name: 'player5',
            positionAbbreviation: futsalPositions.f.abbreviation,
            rating: 5,
          },
          {
            id: '2',
            active: false,
            createdAt: 6,
            name: 'player6',
            positionAbbreviation: futsalPositions.ad.abbreviation,
            rating: 6,
          },
        ],
      }),
    })
    expect(state.customModalities).toStrictEqual<Array<CustomModality>>([
      modality0,
    ])
  })
})

describe('group files', () => {
  type SharedFile = { title: string; uri: string; mimeType?: string }

  const run = <A, E>(
    effect: Effect.Effect<
      A,
      E,
      | FileSystem.FileSystem
      | Path.Path
      | FileSystemDirectories
      | DocumentPicker
      | ShareService
      | Linking
    >,
    options: {
      sharedFiles?: Array<SharedFile>
      pickedUri?: string
      initialUrl?: string
      openedUrls?: Array<string>
    } = {},
  ) =>
    effect.pipe(
      Effect.provide(
        Layer.mergeAll(
          Layer.succeed(References.MinimumLogLevel, 'None'),
          FileSystemMemory,
          Path.layer,
          FileSystemDirectories.Test,
          Layer.succeed(ShareService, {
            shareMessage: () => Effect.void,
            shareFile: _ =>
              Effect.sync(() => void options.sharedFiles?.push(_)),
          }),
          Layer.succeed(DocumentPicker, {
            getDocument: () =>
              options.pickedUri === undefined
                ? Effect.fail(new CanceledOperationError())
                : Effect.succeed({ uri: options.pickedUri }),
          }),
          Layer.succeed(Linking, {
            openURL: () => Effect.void,
            getInitialURL: () => Effect.succeed(options.initialUrl ?? null),
            startLinkingStream: () =>
              Stream.fromIterable(options.openedUrls ?? []),
          }),
        ),
      ),
      Effect.runPromise,
    )

  const file = (args: { version?: number; type?: string; data?: unknown }) =>
    JSON.stringify({
      application: 'sorteio-times',
      type: args.type ?? 'group',
      version: args.version ?? 2,
      data: args.data ?? {
        id: 'g1',
        name: 'Group',
        players: [],
        modality: soccerReference,
      },
    })

  const importContent = (content: string) =>
    run(
      Effect.gen(function* () {
        const fs = yield* FileSystem.FileSystem
        yield* fs.writeFileString('/picked.json', content)
        return yield* extractGroupFromDocumentPicker()
      }),
      { pickedUri: '/picked.json' },
    )

  const importError = (content: string) =>
    importContent(content).then(
      () => null,
      (error: { _tag: string }) => error._tag,
    )

  const group = makeGroup({
    name: 'Pelada do João / 2ª',
    modality: customReference,
    players: [makePlayer({ positionAbbreviation: 'w' })],
  })

  test('should import the group that was exported', async () => {
    const sharedFiles: Array<SharedFile> = []
    const uri = '/cache/export/pelada-do-joao--2.sorteio-times.json'
    const imported = await run(
      Effect.gen(function* () {
        yield* exportGroup({ group, modality: customModality })
        return yield* extractGroupFromDocumentPicker()
      }),
      { sharedFiles, pickedUri: uri },
    )
    expect(imported).toEqual({ ...group, modality: customModality })
    expect(sharedFiles).toEqual([
      { title: 'Exportar Grupo', uri, mimeType: 'application/json' },
    ])
  })

  test('should not export the names of static modalities', async () => {
    const instance = StateMachine.run(appStateMachine)
    const staticGroup = makeGroup({ name: 'Futsal' })
    instance.actions.groups.insert(staticGroup)
    const content = await run(
      Effect.gen(function* () {
        const fs = yield* FileSystem.FileSystem
        yield* instance.actions.exportGroup({ id: staticGroup.id })
        yield* instance.actions.exportGroup({ id: Id.make('other') })
        return yield* fs.readFileString(
          '/cache/export/futsal.sorteio-times.json',
        )
      }),
    )
    expect(JSON.parse(content)).toEqual({
      application: 'sorteio-times',
      type: 'group',
      version: 2,
      data: {
        id: 'g1',
        name: 'Futsal',
        players: [],
        modality: soccerReference,
      },
    })
  })

  test('should identify files from other versions', async () => {
    expect(await importError(file({ version: 2 }))).toBeNull()
    expect(await importError(file({ version: 3, data: {} }))).toBe(
      'NewerVersionError',
    )
    expect(await importError(file({ version: 1 }))).toBe('OldVersionError')
  })

  test('should reject invalid files', async () => {
    expect(await importError('invalid')).toBe('SchemaError')
    expect(await importError(file({ type: 'other' }))).toBe('SchemaError')
    expect(await importError(file({ data: { id: 'g1' } }))).toBe('SchemaError')
  })

  test('should reject files that are too large', async () => {
    const padding = ' '.repeat(10 * 1024 * 1024)
    expect(await importError(file({}) + padding)).toBe('FileTooLargeError')
  })

  test('should fail if there is no file', async () => {
    const importFrom = (pickedUri?: string) =>
      run(extractGroupFromDocumentPicker().pipe(Effect.flip), {
        pickedUri,
      }).then(_ => _._tag)
    expect(await importFrom('/missing.json')).toBe('PlatformError')
    expect(await importFrom()).toBe('CanceledOperationError')
  })

  test('should import the files opened using the app', async () => {
    const results = await run(
      Effect.gen(function* () {
        const fs = yield* FileSystem.FileSystem
        yield* fs.writeFileString('/first.json', file({}))
        yield* fs.writeFileString('/second.json', file({ version: 3 }))
        const stream = setupReceiveURLHandler()
        return yield* Stream.runCollect(stream)
      }),
      {
        initialUrl: '/first.json',
        openedUrls: ['/second.json', '/first.json'],
      },
    )
    expect(results.map(_ => _._tag)).toEqual(['Success', 'Failure', 'Success'])
  })

  test('should ignore a missing initial URL', async () => {
    expect(await run(Stream.runCollect(setupReceiveURLHandler()))).toHaveLength(
      0,
    )
  })
})
