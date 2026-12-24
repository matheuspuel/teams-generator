import {
  Array,
  Effect,
  Option,
  Order,
  Record,
  Schema,
  SchemaTransformation,
  identity,
  pipe,
} from 'effect'
import { Rating } from 'src/datatypes'
import { soccer, soccerPositions } from 'src/datatypes/Modality'
import type { GroupsState } from 'src/slices/groups'
import { Id } from 'src/utils/Entity'
import { Timestamp } from 'src/utils/datatypes'
import { createStorage } from 'src/utils/storage'
import { Repository } from '..'

const PositionV2 = Schema.Literals(['G', 'Z', 'LE', 'LD', 'M', 'A'])

const PlayerV1 = Schema.Struct({
  id: Id,
  name: Schema.String,
  rating: Rating.Rating,
  position: PositionV2,
  active: Schema.Boolean,
})

const GroupsV1 = Schema.Record(
  Id,
  Schema.Struct({
    id: Id,
    name: Schema.String,
    players: Schema.Array(PlayerV1),
  }),
)

type GroupsV2 = Schema.Schema.Type<typeof GroupsV2>
const GroupsV2 = Schema.Record(
  Id,
  Schema.Struct({
    id: Id,
    name: Schema.String,
    players: Schema.Array(
      Schema.Struct({ ...PlayerV1.fields, createdAt: Timestamp.Timestamp }),
    ),
  }),
)

const oldGroupsSchema = Schema.Union([
  GroupsV2,
  GroupsV1.pipe(
    Schema.decodeTo(
      Schema.toType(GroupsV2),
      SchemaTransformation.transform<
        GroupsV2,
        Schema.Schema.Type<typeof GroupsV1>
      >({
        decode: Record.map(g => ({
          ...g,
          players: pipe(
            g.players,
            Array.sort(
              Order.mapInput(Order.String, (p: { id: string }) => p.id),
            ),
            Array.map((p, i) => ({
              ...p,
              createdAt: Timestamp.Timestamp.make(i),
            })),
          ),
        })),
        encode: identity,
      }),
    ),
  ),
])

const migrateGroups: (groups: GroupsV2) => GroupsState = Record.map(g => ({
  id: g.id,
  name: g.name,
  modality: { _tag: 'StaticModality' as const, id: soccer.id },
  players: g.players.map(p => ({
    id: p.id,
    name: p.name,
    rating: p.rating,
    active: p.active,
    createdAt: p.createdAt,
    positionAbbreviation: pipe(
      soccer.positions,
      Array.findFirst(pos => pos.abbreviation === p.position.toLowerCase()),
      Option.getOrElse(() => soccerPositions.a),
      _ => _.abbreviation,
    ),
  })),
}))

const oldGroupsStorage = createStorage({
  key: 'core/groups',
  schema: oldGroupsSchema,
})

export const migration1 = Effect.gen(function* () {
  const { teams, metadata } = yield* Repository
  yield* oldGroupsStorage
    .get()
    .pipe(
      Effect.map(migrateGroups),
      Effect.flatMap(teams.Groups.set),
      Effect.ignore,
    )
  yield* metadata.StorageVersion.set({ version: 1 })
})
