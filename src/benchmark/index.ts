import * as Benchmark from 'benchmark'
import { Arbitrary, Effect } from 'effect'
import { Player } from 'src/datatypes'
import { soccer } from 'src/datatypes/Modality'
import { type Criteria, distributeTeams } from 'src/datatypes/TeamsGenerator'
import { distributeTeamsUsingCombinations } from 'src/mocks/bruteForceTeams'

const sample1 = Arbitrary.sampleEffect(
  Arbitrary.array(Arbitrary.schema(Player.Player), {
    minLength: 8,
    maxLength: 8,
  }),
  { count: 1 },
).pipe(Effect.runSync)[0]!

const criteria1: Criteria = {
  position: true,
  rating: true,
  distribution: { _tag: 'numOfTeams', numOfTeams: 2 },
}
const criteria2: Criteria = {
  position: true,
  rating: true,
  distribution: { _tag: 'fixedNumberOfPlayers', fixedNumberOfPlayers: 4 },
}

const modality = soccer

void (async () => {
  await new Promise(resolve => {
    new Benchmark.Suite()
      .add('balanceTeamsBySwappingPlayers1', function (this: unknown) {
        distributeTeams({
          players: sample1,
          modality,
          criteria: criteria1,
        }).pipe(Effect.runSync)
      })
      .add('balanceTeamsUsingCombinations1', function (this: unknown) {
        distributeTeamsUsingCombinations({
          players: sample1,
          modality,
          criteria: criteria1,
        }).pipe(Effect.runSync)
      })
      .on('cycle', function (event: any) {
        console.log(String(event.target))
      })
      .on('complete', function (this: any) {
        console.log('Fastest is ' + this.filter('fastest').map('name'))
        resolve(undefined)
      })
      .run({ async: true })
  })

  await new Promise(resolve => {
    new Benchmark.Suite()
      .add('balanceTeamsBySwappingPlayers2', function (this: unknown) {
        distributeTeams({
          players: sample1,
          modality,
          criteria: criteria2,
        }).pipe(Effect.runSync)
      })
      .add('balanceTeamsUsingCombinations2', function (this: unknown) {
        distributeTeamsUsingCombinations({
          players: sample1,
          modality,
          criteria: criteria2,
        }).pipe(Effect.runSync)
      })
      .on('cycle', function (event: any) {
        console.log(String(event.target))
      })
      .on('complete', function (this: any) {
        console.log('Fastest is ' + this.filter('fastest').map('name'))
        resolve(undefined)
      })
      .run({ async: true })
  })
})()

/**
balanceTeamsBySwappingPlayers1 x 2,231 ops/sec ±3.12% (70 runs sampled)
balanceTeamsUsingCombinations1 x 742 ops/sec ±4.45% (77 runs sampled)
Fastest is balanceTeamsBySwappingPlayers1
balanceTeamsBySwappingPlayers2 x 2,096 ops/sec ±4.04% (81 runs sampled)
balanceTeamsUsingCombinations2 x 689 ops/sec ±3.40% (77 runs sampled)
Fastest is balanceTeamsBySwappingPlayers2
*/
