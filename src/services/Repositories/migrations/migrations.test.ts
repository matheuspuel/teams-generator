import { beforeEach, describe, expect, test } from 'bun:test'
import { Effect } from 'effect'
import { asyncStorageData } from 'src/mocks/libs/async-storage'
import { RepositoryDefault } from '../default'
import { runMigrations } from '.'

const run = () =>
  runMigrations.pipe(Effect.provide(RepositoryDefault), Effect.runPromise)

const player = { name: 'Ana', rating: 7, active: true }

const readJson = (key: string): any =>
  JSON.parse(asyncStorageData.get(key) ?? 'null')

beforeEach(() => asyncStorageData.clear())

describe('migration 1', () => {
  test('should convert groups that have the creation date', async () => {
    const group = {
      id: 'g1',
      name: 'Group',
      players: [
        { ...player, id: 'p1', position: 'LE', createdAt: 10 },
        { ...player, id: 'p2', position: 'G', createdAt: 20 },
      ],
    }
    asyncStorageData.set('core/groups', JSON.stringify({ g1: group }))
    await run()
    expect(readJson('teams/Groups')).toEqual({
      g1: {
        id: 'g1',
        name: 'Group',
        modality: { _tag: 'StaticModality', id: 'soccer' },
        players: [
          { ...player, id: 'p1', positionAbbreviation: 'le', createdAt: 10 },
          { ...player, id: 'p2', positionAbbreviation: 'g', createdAt: 20 },
        ],
      },
    })
    expect(readJson('telemetry/StorageVersion')).toEqual({ version: 1 })
  })

  test('should generate the creation date following the order of the ids', async () => {
    const group = {
      id: 'g1',
      name: 'Group',
      players: [
        { ...player, id: 'b', position: 'A' },
        { ...player, id: 'a', position: 'M' },
      ],
    }
    asyncStorageData.set('core/groups', JSON.stringify({ g1: group }))
    await run()
    expect(readJson('teams/Groups').g1.players).toEqual([
      { ...player, id: 'a', positionAbbreviation: 'm', createdAt: 0 },
      { ...player, id: 'b', positionAbbreviation: 'a', createdAt: 1 },
    ])
  })

  test('should only register the version on a new installation', async () => {
    await run()
    expect(asyncStorageData.has('teams/Groups')).toBe(false)
    expect(readJson('telemetry/StorageVersion')).toEqual({ version: 1 })
  })

  test('should not run again', async () => {
    asyncStorageData.set('telemetry/StorageVersion', '{"version":1}')
    asyncStorageData.set('core/groups', '{}')
    await run()
    expect(asyncStorageData.has('teams/Groups')).toBe(false)
  })
})
