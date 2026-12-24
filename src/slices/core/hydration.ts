import { Effect, Ref } from 'effect'
import { GroupOrder } from 'src/datatypes'
import { Repository } from 'src/services/Repositories'
import { appStateMachineInstance } from 'src/state'

export const saveState = () =>
  Effect.gen(function* () {
    const state = yield* Ref.get(appStateMachineInstance.ref)
    const { teams } = yield* Repository
    yield* teams.Groups.set(state.groups)
    yield* teams.Parameters.set(state.parameters)
    yield* teams.Preferences.set(state.preferences)
    yield* teams.GroupOrder.set(state.groupOrder)
    yield* teams.Modality.set(state.customModalities)
  }).pipe(
    Effect.tapError(e => Effect.logError('Failed to save state', e)),
    Effect.ignore,
  )

export const hydrate = Effect.gen(function* () {
  const { teams } = yield* Repository
  const { actions } = appStateMachineInstance
  yield* teams.Groups.get().pipe(Effect.map(actions.groups.set), Effect.ignore)
  yield* teams.Parameters.get().pipe(
    Effect.flatMap(parameters =>
      Ref.update(appStateMachineInstance.ref, _ => ({ ..._, parameters })),
    ),
    Effect.ignore,
  )
  yield* teams.Preferences.get().pipe(
    Effect.orElseSucceed(() => ({ isRatingVisible: true })),
    Effect.map(_ => actions.preferences.isRatingVisible.set(_.isRatingVisible)),
  )
  yield* teams.GroupOrder.get().pipe(
    Effect.orElseSucceed(() => GroupOrder.initial),
    Effect.map(actions.groupOrder.set),
  )
  yield* teams.Modality.get().pipe(
    Effect.orElseSucceed(() => []),
    Effect.map(actions.customModalities.set),
  )
})
