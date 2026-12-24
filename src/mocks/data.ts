import { Schema } from 'effect'
import { Group, Modality, Player } from 'src/datatypes'
import { futsal, soccer } from 'src/datatypes/Modality'

export const makePlayer = (
  data: Partial<(typeof Player.Player)['Encoded']> = {},
): Player =>
  Schema.decodeSync(Player.Player)({
    id: 'p1',
    name: 'Player',
    rating: 5,
    positionAbbreviation: 'a',
    active: true,
    createdAt: 0,
    ...data,
  })

export const makeGroup = (
  data: Partial<(typeof Group.Group)['Encoded']> = {},
): Group =>
  Schema.decodeSync(Group.Group)({
    id: 'g1',
    name: 'Group',
    modality: { _tag: 'StaticModality', id: soccer.id },
    players: [],
    ...data,
  })

export const customModality = Schema.decodeSync(Modality.CustomModality)({
  _tag: 'CustomModality',
  id: 'm1',
  name: 'Handball',
  positions: [
    { abbreviation: 'gk', name: 'Keeper' },
    { abbreviation: 'w', name: 'Wing' },
  ],
})

export const soccerReference = {
  _tag: 'StaticModality',
  id: soccer.id,
} as const

export const futsalReference = {
  _tag: 'StaticModality',
  id: futsal.id,
} as const

export const customReference = {
  _tag: 'CustomModality',
  id: customModality.id,
} as const
