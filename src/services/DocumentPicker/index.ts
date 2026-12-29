import { Context, Data, type Effect } from 'effect'
import type { NonEmptyArray } from 'effect/Array'

export class DocumentPicker extends Context.Service<
  DocumentPicker,
  {
    getDocument: (args?: {
      type?: NonEmptyArray<string>
    }) => Effect.Effect<
      { uri: string },
      DocumentPickerError | CanceledOperationError
    >
  }
>()('DocumentPicker') {}

export class DocumentPickerError extends Data.TaggedError(
  'DocumentPickerError',
)<{ cause: Error }> {}

export class CanceledOperationError extends Data.TaggedError(
  'CanceledOperationError',
) {}
