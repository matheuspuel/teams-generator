import {
  Array,
  Boolean,
  flow,
  identity,
  Number,
  Option,
  Order,
  pipe,
  Schema,
  String,
} from 'effect'
import { sumAll } from 'effect/Number'
import type { TranslationFunction } from 'src/i18n'
import { Id } from 'src/utils/Entity'
import { normalize } from 'src/utils/String'
import { Timestamp } from 'src/utils/datatypes'
import { average } from 'src/utils/datatypes/Number'
import type { Modality } from './Modality'
import * as Position from './Position'
import * as Rating from './Rating'

export interface Player extends Schema.Schema.Type<typeof Player> {}
export const Player = Schema.Struct({
  id: Id,
  name: Schema.String,
  rating: Rating.Rating,
  positionAbbreviation: Position.Abbreviation,
  active: Schema.Boolean,
  createdAt: Timestamp.Timestamp,
})

export const isActive = (p: Player) => p.active

const getPositionAndIndex =
  (args: { modality: Modality }) =>
  (player: Player): { position: Position.Position; index: number } | null =>
    pipe(
      identity<
        ReadonlyArray<Position.StaticPosition | Position.CustomPosition>
      >(args.modality.positions),
      Array.findFirstWithIndex(
        po => po.abbreviation === player.positionAbbreviation,
      ),
      Option.map(([position, index]) => ({ position, index })),
      Option.getOrNull,
    )

export const PositionOrd = (args: {
  modality: Modality
}): Order.Order<Player> =>
  Order.mapInput(Number.Order, p =>
    pipe(getPositionAndIndex(args)(p), _ => (_ === null ? -1 : _.index)),
  )

export const NameOrd: Order.Order<Player> = pipe(
  String.Order,
  Order.mapInput(flow(p => p.name, normalize)),
)

export const RatingOrd: Order.Order<Player> = pipe(
  Number.Order,
  Order.mapInput(p => p.rating),
)

export const ActiveOrd: Order.Order<Player> = pipe(
  Boolean.Order,
  Order.mapInput(p => p.active),
)

export const CreatedAtOrder: Order.Order<Player> = pipe(
  Timestamp.Order,
  Order.mapInput(p => p.createdAt),
)

export const position =
  (args: { modality: Modality }) =>
  (player: Player): Position.Position | null =>
    getPositionAndIndex(args)(player)?.position ?? null

export const toString =
  (args: { modality: Modality }): ((player: Player) => string) =>
  p =>
    `${Rating.toString(p.rating)} - ${p.name} (${pipe(position(args)(p), _ =>
      _ ? Position.toAbbreviationString(_) : '-',
    )})`

export const listToString =
  (args: { modality: Modality }) =>
  (players: Array<Player>): string =>
    pipe(
      players,
      Array.sortBy(PositionOrd(args), Order.flip(RatingOrd), NameOrd),
      Array.map(toString(args)),
      Array.join('\n'),
    )

export const toStringSensitive =
  (args: { modality: Modality }) =>
  (player: Player): string =>
    `${player.name} (${pipe(position(args)(player), _ =>
      _ ? Position.toAbbreviationString(_) : '-',
    )})`

export const listToStringSensitive =
  (args: { modality: Modality }) =>
  (players: Array<Player>): string =>
    pipe(
      players,
      Array.sortBy(PositionOrd(args), NameOrd),
      Array.map(toStringSensitive(args)),
      Array.join('\n'),
    )

export const teamListToStringSensitive = (
  args: {
    modality: Modality
    teams: Array<Array<Player>>
  },
  t: TranslationFunction,
): string =>
  pipe(
    args.teams,
    Array.map(listToStringSensitive(args)),
    Array.map((v, i) => `${t('Team')} ${i + 1}\n\n${v}`),
    Array.join('\n\n'),
  )

export const getRatingTotal: (players: Array<Player>) => number = players =>
  sumAll(Array.map(players, p => p.rating))

export const getRatingAverage: (players: Array<Player>) => number | null = flow(
  Array.map(p => p.rating),
  average,
)
