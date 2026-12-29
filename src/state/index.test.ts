import { describe, expect, test } from 'bun:test'
import { StateMachine } from '@matheuspuel/state-machine'
import { Effect, Fiber, Layer, Ref } from 'effect'
import { TestClock } from 'effect/testing'
import { GroupOrder } from 'src/datatypes'
import { futsal } from 'src/datatypes/Modality'
import { Abbreviation } from 'src/datatypes/Position'
import { t } from 'src/i18n'
import {
  customModality,
  customReference,
  futsalReference,
  makeGroup,
  makePlayer,
  soccerReference,
} from 'src/mocks/data'
import { playersMock } from 'src/mocks/Player'
import { IdGenerator } from 'src/services/IdGenerator'
import { ShareService } from 'src/services/Share'
import { Id } from 'src/utils/Entity'
import { appStateMachine } from '.'

const runApp = () => {
  const instance = StateMachine.run(appStateMachine)
  return { ...instance, get: () => Ref.getUnsafe(instance.ref) }
}

const run = <A, E>(effect: Effect.Effect<A, E, IdGenerator>) =>
  effect.pipe(
    Effect.provide(Layer.mergeAll(IdGenerator.Test, TestClock.layer())),
    Effect.runPromise,
  )

const other = Id.make('other')

describe('groups', () => {
  test('should create a group', async () => {
    const { actions, get } = runApp()
    await run(
      actions.saveGroup({ id: null, name: 'New', modality: futsalReference }),
    )
    expect(Object.values(get().groups)).toEqual([
      makeGroup({ id: '1', name: 'New', modality: futsalReference }),
    ])
  })

  test('should rename a group keeping the players', async () => {
    const { actions, get } = runApp()
    const group = makeGroup({ players: [makePlayer()] })
    actions.groups.insert(group)
    await run(
      actions.saveGroup({
        id: group.id,
        name: 'Renamed',
        modality: soccerReference,
      }),
    )
    expect(get().groups[group.id]).toEqual({ ...group, name: 'Renamed' })
  })

  test('should adjust positions when the modality of the group changes', async () => {
    const { actions, get } = runApp()
    const group = makeGroup({
      players: [makePlayer({ positionAbbreviation: 'z' })],
    })
    actions.groups.insert(group)
    await run(
      actions.saveGroup({
        id: group.id,
        name: group.name,
        modality: futsalReference,
      }),
    )
    expect(get().groups[group.id]?.modality).toEqual(futsalReference)
    expect(
      get().groups[group.id]?.players.map(
        _ => _.positionAbbreviation as string,
      ),
    ).toEqual(['f'])
  })

  test('should not change a group to a modality that does not exist', async () => {
    const { actions, get } = runApp()
    const group = makeGroup()
    actions.groups.insert(group)
    await run(
      actions.saveGroup({
        id: group.id,
        name: 'Renamed',
        modality: customReference,
      }),
    )
    expect(get().groups[group.id]).toEqual(group)
  })

  test('should toggle the selection of the players', () => {
    const { actions, get } = runApp()
    const group = makeGroup({
      players: [
        makePlayer({ id: 'p1', active: true }),
        makePlayer({ id: 'p2', active: false }),
      ],
    })
    actions.groups.insert(group)
    const active = () => get().groups[group.id]?.players.map(_ => _.active)
    actions.groups.key(group.id)?.players.toggleAll()
    expect(active()).toEqual([true, true])
    actions.groups.key(group.id)?.players.toggleAll()
    expect(active()).toEqual([false, false])
    actions.groups.key(group.id)?.players.id(Id.make('p2'))?.active.toggle()
    expect(active()).toEqual([false, true])
  })
})

describe('players', () => {
  const data = {
    name: 'Ana',
    positionAbbreviation: Abbreviation.make('m'),
    rating: 8,
  } as const

  test('should create a player', async () => {
    const { actions, get } = runApp()
    const group = makeGroup()
    actions.groups.insert(group)
    await run(
      Effect.gen(function* () {
        yield* TestClock.adjust(1234)
        yield* actions.savePlayer({ ...data, id: null, group })
      }),
    )
    expect(get().groups[group.id]?.players).toMatchObject([
      { ...data, id: '1', active: true, createdAt: 1234 },
    ])
  })

  test('should edit a player keeping the other data', async () => {
    const { actions, get } = runApp()
    const player = makePlayer({ active: false, createdAt: 7 })
    const group = makeGroup({ players: [player, makePlayer({ id: 'p2' })] })
    actions.groups.insert(group)
    await run(actions.savePlayer({ ...data, id: player.id, group }))
    expect(get().groups[group.id]?.players).toMatchObject([
      { ...data, id: player.id, active: false, createdAt: 7 },
      makePlayer({ id: 'p2' }),
    ])
  })

  test('should remove a player', () => {
    const { actions, get } = runApp()
    const group = makeGroup({
      players: [makePlayer({ id: 'p1' }), makePlayer({ id: 'p2' })],
    })
    actions.groups.insert(group)
    actions.groups.key(group.id)?.players.removeItem({ id: Id.make('p1') })
    expect(get().groups[group.id]?.players).toEqual([makePlayer({ id: 'p2' })])
  })
})

describe('modalities', () => {
  const positions = [
    {
      oldAbbreviation: Abbreviation.make('w'),
      abbreviation: Abbreviation.make('x'),
      name: 'Wing',
    },
  ]

  test('should create a modality', async () => {
    const { actions, get } = runApp()
    actions.customModalities.set([customModality])
    await run(actions.saveModality({ id: null, name: 'New', positions }))
    expect(get().customModalities.map(_ => _.name as string)).toEqual([
      'New',
      'Handball',
    ])
    expect(get().customModalities[0]?.id).toBe(Id.make('1'))
  })

  test('should edit a modality and the positions of the players using it', async () => {
    const { actions, get } = runApp()
    actions.customModalities.set([customModality])
    const group = makeGroup({
      id: 'custom',
      modality: customReference,
      players: [makePlayer({ positionAbbreviation: 'w' })],
    })
    const otherGroup = makeGroup({ players: [makePlayer()] })
    actions.groups.insert(group)
    actions.groups.insert(otherGroup)
    await run(
      actions.saveModality({
        id: customModality.id,
        name: 'Edited',
        positions,
      }),
    )
    expect(get().customModalities).toMatchObject([
      { id: customModality.id, name: 'Edited', positions },
    ])
    expect(
      get().groups[group.id]?.players.map(
        _ => _.positionAbbreviation as string,
      ),
    ).toEqual(['x'])
    expect(get().groups[otherGroup.id]).toEqual(otherGroup)
  })

  test('should ignore edits of a modality that does not exist', async () => {
    const { actions, get } = runApp()
    await run(actions.saveModality({ id: other, name: 'Edited', positions }))
    expect(get().customModalities).toEqual([])
  })

  test('should not accept duplicated abbreviations', async () => {
    const { actions, get } = runApp()
    const error = await run(
      actions
        .saveModality({
          id: null,
          name: 'New',
          positions: [...positions, ...positions],
        })
        .pipe(Effect.flip),
    )
    expect(error).toBe('duplicatePositions')
    expect(get().customModalities).toEqual([])
  })

  test('should only remove modalities that are not used', async () => {
    const { actions, get } = runApp()
    actions.customModalities.set([customModality])
    const group = makeGroup({ modality: customReference })
    actions.groups.insert(group)
    const error = await run(
      actions.removeModality(customModality).pipe(Effect.flip),
    )
    expect(error).toEqual({ _tag: 'ModalityInUseError' })
    expect(get().customModalities).toEqual([customModality])

    actions.groups.remove(group.id)
    await run(actions.removeModality({ id: other }))
    expect(get().customModalities).toEqual([customModality])
    await run(actions.removeModality(customModality))
    expect(get().customModalities).toEqual([])
  })

  test('should find the modality of a group', () => {
    const { actions } = runApp()
    const group = makeGroup({ modality: futsalReference })
    actions.groups.insert(group)
    expect(actions.getGroupModality({ group })).toEqual(futsal)
    expect(actions.getGroupModality({ group: { id: other } })).toBeNull()
    expect(actions.getModality(customReference)).toBeNull()
  })
})

describe('parameters', () => {
  test('should change the value of the selected method', () => {
    const { actions, get } = runApp()
    actions.parameters.incrementMethod()
    expect(get().parameters).toMatchObject({
      teamsCount: 3,
      playersRequired: 11,
    })
    actions.parameters.teamsCountMethod.toggle()
    actions.parameters.decrementMethod()
    expect(get().parameters).toMatchObject({
      teamsCountMethod: { _tag: 'playersRequired' },
      teamsCount: 3,
      playersRequired: 10,
    })
    actions.parameters.teamsCountMethod.toggle()
    expect(get().parameters.teamsCountMethod).toEqual({ _tag: 'count' })
  })

  test('should not go below the minimum', () => {
    const { actions, get } = runApp()
    actions.parameters.decrementMethod()
    expect(get().parameters.teamsCount).toBe(2)
    actions.parameters.playersRequired.set(2)
    actions.parameters.playersRequired.decrement()
    expect(get().parameters.playersRequired).toBe(2)
  })
})

describe('group order', () => {
  test('should prioritize the last selected criteria', () => {
    const { actions, get } = runApp()
    expect(get().groupOrder).toEqual(GroupOrder.initial)
    actions.groupOrder.select('name')
    actions.groupOrder.select('rating')
    expect(get().groupOrder).toEqual([
      { _tag: 'rating', reverse: false },
      { _tag: 'name', reverse: false },
      { _tag: 'date', reverse: false },
    ])
    actions.groupOrder.select('name')
    expect(get().groupOrder.map(_ => _._tag)).toEqual([
      'name',
      'rating',
      'date',
    ])
  })

  test('should reverse when the same criteria is selected again', () => {
    const { actions, get } = runApp()
    actions.groupOrder.select('date')
    expect(get().groupOrder).toEqual([{ _tag: 'date', reverse: true }])
  })
})

describe('result', () => {
  const group = makeGroup({ players: playersMock })
  const setup = () => {
    const instance = runApp()
    instance.actions.groups.insert(group)
    return instance
  }
  const generate = (actions: ReturnType<typeof runApp>['actions']) =>
    Effect.gen(function* () {
      const fiber = yield* Effect.forkChild(actions.generateResult({ group }))
      yield* TestClock.adjust('1 second')
      return yield* Fiber.join(yield* Fiber.join(fiber))
    })
  const shareLayer = (messages: Array<{ title: string; message: string }>) =>
    Layer.succeed(ShareService, {
      shareMessage: _ => Effect.sync(() => void messages.push(_)),
      shareFile: () => Effect.void,
    })

  test('should generate teams using only the active players', async () => {
    const { actions, get } = setup()
    const inactive = playersMock[0]!
    actions.groups.key(group.id)?.players.id(inactive.id)?.active.set(false)
    actions.parameters.teamsCount.set(3)
    const teams = await run(
      Effect.tap(generate(actions), () => TestClock.adjust(1)),
    )
    expect(teams).toHaveLength(3)
    expect(
      teams
        .flat()
        .map(_ => _.id)
        .sort(),
    ).toEqual(
      playersMock
        .filter(_ => _.active)
        .slice(1)
        .map(_ => _.id)
        .sort(),
    )
    expect(get().result).toEqual({ _tag: 'Done', teams })
  })

  test('should generate teams with a fixed number of players', async () => {
    const { actions } = setup()
    actions.parameters.teamsCountMethod.toggle()
    actions.parameters.playersRequired.set(5)
    const teams = await run(generate(actions))
    const active = playersMock.filter(_ => _.active).length
    expect(teams).toHaveLength(Math.ceil(active / 5))
    expect(teams[0]).toHaveLength(5)
  })

  test('should stop the generation', async () => {
    const { actions, get } = setup()
    const fiber = Effect.runFork(Effect.never)
    actions.result.set({ _tag: 'Running', fiber })
    await run(actions.result.interruptGeneration())
    expect(fiber.pollUnsafe()?._tag).toBe('Failure')
    actions.result.set({ _tag: 'Idle' })
    await run(actions.result.interruptGeneration())
    expect(get().result).toEqual({ _tag: 'Idle' })
  })

  test('should share the generated teams', async () => {
    const { actions } = setup()
    const teams = [[makePlayer({ name: 'Ana' })], [makePlayer({ name: 'Bob' })]]
    const expected = {
      title: 'Teams',
      message: 'Team 1\n\nAna (ST)\n\nTeam 2\n\nBob (ST)',
    }
    const messages: Array<{ title: string; message: string }> = []
    const share = (args: { group: { id: Id } }) =>
      run(
        actions.shareResult(args, t).pipe(Effect.provide(shareLayer(messages))),
      )

    await share({ group })
    expect(messages).toEqual([])

    actions.result.set({ _tag: 'Done', teams })
    await share({ group })
    expect(messages).toEqual([expected])

    actions.result.set({
      _tag: 'Running',
      fiber: Effect.runFork(Effect.succeed(teams)),
    })
    await share({ group })
    expect(messages).toEqual([expected, expected])

    await share({ group: { id: other } })
    expect(messages).toHaveLength(2)
  })
})

test('should start using the default configuration', () => {
  expect(appStateMachine.initialState).toMatchObject({
    groups: {},
    customModalities: [],
    preferences: { isRatingVisible: true },
    result: { _tag: 'Idle' },
  })
})
