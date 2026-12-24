import { pipe, Schema } from 'effect'
import { NonEmptyString } from 'src/utils/datatypes/NonEmptyString'

export const Abbreviation = pipe(
  NonEmptyString,
  Schema.check(Schema.isMaxLength(3), Schema.isLowercased()),
  Schema.brand('Abbreviation'),
)
export type Abbreviation = Schema.Schema.Type<typeof Abbreviation>

export interface StaticPosition extends Schema.Schema.Type<
  typeof StaticPosition
> {}
export const StaticPosition = Schema.Struct({
  abbreviation: Abbreviation,
  abbreviationLabel: Schema.String,
  name: NonEmptyString,
})

export interface CustomPosition extends Schema.Schema.Type<
  typeof CustomPosition
> {}
export const CustomPosition = Schema.Struct({
  abbreviation: Abbreviation,
  name: Schema.NonEmptyString,
})

export type Position = StaticPosition | CustomPosition

export const toAbbreviationString = (position: Position): string =>
  'abbreviationLabel' in position
    ? position.abbreviationLabel.toUpperCase()
    : position.abbreviation.toUpperCase()
