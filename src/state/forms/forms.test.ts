import { describe, expect, test } from 'bun:test'
import { StateMachine } from '@matheuspuel/state-machine'
import { Effect, Option, Ref } from 'effect'
import { soccer } from 'src/datatypes/Modality'
import { Abbreviation } from 'src/datatypes/Position'
import { groupFormStateMachine } from './group'
import { modalityFormStateMachine } from './modality'
import { playerFormStateMachine } from './player'

const submit = <A, E>(actions: { validate: () => Effect.Effect<A, E> }) =>
  actions
    .validate()
    .pipe(Effect.option, Effect.map(Option.getOrNull), Effect.runSync)

describe('player form', () => {
  const run = () => StateMachine.run(playerFormStateMachine)

  test('should require a name', () => {
    const { actions } = run()
    actions.name.set('   ')
    expect(submit(actions)).toBeNull()
    actions.name.set(' Ana ')
    expect(submit(actions)?.name).toBe('Ana')
  })

  test('should round the rating to the closest valid value', () => {
    const { ref, actions } = run()
    const ratingFrom = (percentage: number) => {
      actions.rating.setFromPercentage(percentage)
      return Number(Ref.getUnsafe(ref).rating.value)
    }
    expect([0, 0.26, 0.5, 0.99, 1].map(ratingFrom)).toEqual([0, 2.5, 5, 10, 10])
    actions.rating.set(3)
    expect([-1, 2, Number.NaN].map(ratingFrom)).toEqual([3, 3, 3])
  })
})

describe('group form', () => {
  test('should validate the name and default to soccer', () => {
    const { actions } = StateMachine.run(groupFormStateMachine)
    expect(submit(actions)).toBeNull()
    actions.name.set('Friends')
    expect(submit(actions)).toEqual({
      name: 'Friends',
      modality: soccer,
    })
  })
})

describe('modality form', () => {
  const abv = (value: string) => Abbreviation.make(value)
  const run = () => {
    const instance = StateMachine.run(modalityFormStateMachine)
    instance.actions.setStateFromData({
      name: 'Handball',
      positions: [
        { abbreviation: abv('a'), name: 'A' },
        { abbreviation: abv('b'), name: 'B' },
        { abbreviation: abv('c'), name: 'C' },
      ],
    })
    return {
      ...instance,
      names: () => Ref.getUnsafe(instance.ref).positions.map(_ => _.name.value),
    }
  }

  test('should remember the original abbreviations', () => {
    const { actions } = run()
    actions.positions.index(0)?.abbreviation.set(' XY ')
    expect(submit(actions)?.positions[0]).toEqual({
      oldAbbreviation: abv('a'),
      abbreviation: abv('xy'),
      name: 'A',
    })
  })

  test('should not accept long abbreviations', () => {
    const { actions } = run()
    actions.positions.index(0)?.abbreviation.set('abcd')
    expect(submit(actions)).toBeNull()
  })

  test('should move positions up', () => {
    const { actions, names } = run()
    actions.positions.moveUp(2)
    expect(names()).toEqual(['A', 'C', 'B'])
    actions.positions.moveUp(0)
    actions.positions.moveUp(9)
    expect(names()).toEqual(['A', 'C', 'B'])
  })

  test('should keep at least one position', () => {
    const { actions, names } = run()
    actions.positions.removeItemKeepingAtLeastOne(1)
    expect(names()).toEqual(['A', 'C'])
    actions.positions.removeItemKeepingAtLeastOne(0)
    actions.positions.removeItemKeepingAtLeastOne(0)
    expect(names()).toEqual([''])
  })
})
