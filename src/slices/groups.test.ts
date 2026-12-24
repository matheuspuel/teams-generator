import { describe, expect, test } from 'bun:test'
import type { Modality } from 'src/datatypes'
import { basketball, futsal, soccer, volleyball } from 'src/datatypes/Modality'
import { Abbreviation } from 'src/datatypes/Position'
import {
  customModality,
  customReference,
  makeGroup,
  makePlayer,
  soccerReference,
} from 'src/mocks/data'
import { appStateMachine } from 'src/state'
import { Id } from 'src/utils/Entity'
import {
  adjustPlayerPosition,
  getGroupModality,
  getModality,
  getPlayer,
} from './groups'

const changeModality = (
  prevModality: Modality | null,
  modality: Modality,
  position: string,
): string =>
  adjustPlayerPosition({
    prevModality,
    nextModality: { _tag: 'unchanged', modality },
  })(makePlayer({ positionAbbreviation: position })).positionAbbreviation

describe('adjustPlayerPosition', () => {
  test('should map positions from soccer to futsal', () => {
    expect(
      soccer.positions.map(_ => [
        _.abbreviation as string,
        changeModality(soccer, futsal, _.abbreviation),
      ]),
    ).toEqual([
      ['g', 'g'],
      ['z', 'f'],
      ['le', 'ae'],
      ['ld', 'ad'],
      ['v', 'f'],
      ['m', 'p'],
      ['a', 'p'],
    ])
  })

  test('should map positions from futsal to soccer', () => {
    expect(
      futsal.positions.map(_ => [
        _.abbreviation as string,
        changeModality(futsal, soccer, _.abbreviation),
      ]),
    ).toEqual([
      ['g', 'g'],
      ['f', 'z'],
      ['ae', 'le'],
      ['ad', 'ld'],
      ['p', 'a'],
    ])
  })

  test('should use the default position if there is no equivalent', () => {
    expect(changeModality(customModality, soccer, 'w')).toBe('a')
    expect(changeModality(customModality, futsal, 'w')).toBe('p')
    expect(changeModality(customModality, volleyball, 'w')).toBe('l')
    expect(changeModality(customModality, basketball, 'w')).toBe('c')
    expect(changeModality(null, soccer, 'w')).toBe('a')
    expect(changeModality(soccer, customModality, 'z')).toBe('gk')
  })

  test('should keep a position that exists in both modalities', () => {
    expect(changeModality(null, customModality, 'w')).toBe('w')
    expect(changeModality(soccer, soccer, 'z')).toBe('z')
  })

  test('should follow the positions renamed when editing a modality', () => {
    const modality = {
      ...customModality,
      positions: [
        {
          oldAbbreviation: null,
          abbreviation: Abbreviation.make('new'),
          name: 'New',
        },
        {
          oldAbbreviation: Abbreviation.make('w'),
          abbreviation: Abbreviation.make('x'),
          name: 'Wing',
        },
      ],
    }
    const adjust = (position: string): string =>
      adjustPlayerPosition({
        prevModality: customModality,
        nextModality: { _tag: 'edited', modality },
      })(makePlayer({ positionAbbreviation: position })).positionAbbreviation
    expect(adjust('w')).toBe('x')
    expect(adjust('gk')).toBe('new')
  })
})

describe('selectors', () => {
  const player = makePlayer()
  const group = makeGroup({ modality: customReference, players: [player] })
  const state = {
    ...appStateMachine.initialState,
    groups: { [group.id]: group },
    customModalities: [customModality],
  }

  test('should find modalities', () => {
    expect(getModality(soccerReference)(state)).toEqual(soccer)
    expect(getModality(customReference)(state)).toEqual(customModality)
    expect(
      getModality({ _tag: 'CustomModality', id: Id.make('other') })(state),
    ).toBeNull()
    expect(getGroupModality({ group })(state)).toEqual(customModality)
    expect(
      getGroupModality({ group: { id: Id.make('other') } })(state),
    ).toBeNull()
  })

  test('should find players', () => {
    expect(getPlayer({ group, player })(state)).toEqual(player)
    expect(
      getPlayer({ group, player: { id: Id.make('other') } })(state),
    ).toBeNull()
    expect(
      getPlayer({ group: { id: Id.make('other') }, player })(state),
    ).toBeNull()
  })
})
