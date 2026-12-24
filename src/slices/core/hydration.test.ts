import { beforeEach, describe, expect, test } from 'bun:test'
import { Effect, Ref } from 'effect'
import { GroupOrder } from 'src/datatypes'
import { Abbreviation } from 'src/datatypes/Position'
import {
  customModality,
  customReference,
  makeGroup,
  makePlayer,
} from 'src/mocks/data'
import { asyncStorageData } from 'src/mocks/libs/async-storage'
import { IdGenerator } from 'src/services/IdGenerator'
import { RepositoryDefault } from 'src/services/Repositories/default'
import { appStateMachine, appStateMachineInstance } from 'src/state'
import { hydrate, saveState } from './hydration'

const { ref, actions } = appStateMachineInstance

const resetState = () =>
  Ref.set(ref, appStateMachine.initialState).pipe(Effect.runSync)

const getState = () => {
  const { result: _, ...state } = Ref.getUnsafe(ref)
  return state
}

const save = () =>
  saveState().pipe(Effect.provide(RepositoryDefault), Effect.runPromise)

const load = () =>
  hydrate.pipe(Effect.provide(RepositoryDefault), Effect.runPromise)

const storedJson = (key: string): unknown =>
  JSON.parse(asyncStorageData.get(key) ?? 'null')

beforeEach(() => {
  asyncStorageData.clear()
  resetState()
})

describe('persistence', () => {
  test('should restore everything that was changed by the user', async () => {
    // Uses the same actions as the app, since the saved values are plain
    // objects, not the result of decoding a schema
    await Effect.gen(function* () {
      yield* actions.saveModality({
        id: null,
        name: 'Handball',
        positions: [
          {
            oldAbbreviation: null,
            abbreviation: Abbreviation.make('w'),
            name: 'Wing',
          },
        ],
      })
      const modality =
        appStateMachineInstance.actions.customModalities.get()[0]!
      yield* actions.saveGroup({ id: null, name: 'Friends', modality })
      const group = Object.values(actions.groups.get())[0]!
      yield* actions.savePlayer({
        id: null,
        group,
        name: 'Ana',
        positionAbbreviation: Abbreviation.make('w'),
        rating: 7.5,
      })
    }).pipe(Effect.provide(IdGenerator.Default), Effect.runPromise)
    actions.parameters.teamsCountMethod.toggle()
    actions.parameters.playersRequired.set(6)
    actions.parameters.position.set(false)
    actions.groupOrder.select('rating')
    actions.preferences.isRatingVisible.set(false)
    const { groups, customModalities, ...saved } = getState()

    await save()
    resetState()
    expect(getState().groups).toEqual({})
    await load()

    const loaded = getState()
    expect(loaded).toMatchObject(saved)
    // The properties that are not part of the schema are not saved
    expect(groups).toMatchObject(loaded.groups)
    expect(Object.values(loaded.groups)[0]?.players).toHaveLength(1)
    expect(Object.values(loaded.groups)[0]?.modality).toEqual({
      _tag: 'CustomModality',
      id: customModalities[0]!.id,
    })
    expect(loaded.customModalities).toEqual([
      {
        _tag: 'CustomModality',
        id: customModalities[0]!.id,
        name: 'Handball',
        positions: [{ abbreviation: Abbreviation.make('w'), name: 'Wing' }],
      },
    ])
  })

  test('should keep the storage format used by the previous versions', async () => {
    const group = makeGroup({
      modality: customReference,
      players: [makePlayer()],
    })
    actions.groups.insert(group)
    actions.customModalities.set([customModality])
    await save()
    expect(storedJson('teams/Groups')).toEqual({
      g1: {
        id: 'g1',
        name: 'Group',
        modality: { _tag: 'CustomModality', id: 'm1' },
        players: [
          {
            id: 'p1',
            name: 'Player',
            rating: 5,
            positionAbbreviation: 'a',
            active: true,
            createdAt: 0,
          },
        ],
      },
    })
    expect(storedJson('core/Modality')).toEqual([
      {
        _tag: 'CustomModality',
        id: 'm1',
        name: 'Handball',
        positions: [
          { abbreviation: 'gk', name: 'Keeper' },
          { abbreviation: 'w', name: 'Wing' },
        ],
      },
    ])
    expect(storedJson('core/parameters')).toEqual({
      teamsCountMethod: { _tag: 'count' },
      teamsCount: 2,
      playersRequired: 11,
      position: true,
      rating: true,
    })
    expect(storedJson('core/groupOrder')).toEqual([
      { _tag: 'date', reverse: false },
    ])
    expect(storedJson('core/preferences')).toEqual({ isRatingVisible: true })
  })

  test('should load parameters saved by the first version', async () => {
    asyncStorageData.set(
      'core/parameters',
      JSON.stringify({ teamsCount: 4, position: false, rating: true }),
    )
    await load()
    expect(getState().parameters).toEqual({
      teamsCountMethod: { _tag: 'count' },
      teamsCount: 4,
      playersRequired: 11,
      position: false,
      rating: true,
    })
  })

  test('should use the defaults if there is no saved data', async () => {
    await load()
    const { result: _, ...initial } = appStateMachine.initialState
    expect(getState()).toEqual(initial)
  })

  test('should use the defaults if the saved data is invalid', async () => {
    asyncStorageData.set('teams/Groups', '{"a":1}')
    asyncStorageData.set('core/groupOrder', '[]')
    asyncStorageData.set('core/preferences', 'invalid')
    asyncStorageData.set('core/Modality', '{}')
    asyncStorageData.set('core/parameters', 'null')
    await load()
    expect(getState().groups).toEqual({})
    expect(getState().groupOrder).toEqual(GroupOrder.initial)
    expect(getState().preferences).toEqual({ isRatingVisible: true })
    expect(getState().customModalities).toEqual([])
  })
})
