import { Array, Effect, Layer, pipe } from 'effect'
import type { NonEmptyReadonlyArray } from 'effect/Array'
import * as ExpoDocumentPicker from 'expo-document-picker'
import { enforceErrorInstance } from 'src/utils/Error'
import type { DeepMutable } from 'src/utils/types'
import { CanceledOperationError, DocumentPicker, DocumentPickerError } from '.'

export const DocumentPickerDefault = Layer.succeed(DocumentPicker, {
  getDocument: (args?: { type?: NonEmptyReadonlyArray<string> }) =>
    pipe(
      Effect.tryPromise({
        try: () =>
          ExpoDocumentPicker.getDocumentAsync({
            type: args?.type
              ? (args.type as DeepMutable<typeof args.type>)
              : undefined,
            multiple: false,
            copyToCacheDirectory: false,
          }),
        catch: e => new DocumentPickerError({ cause: enforceErrorInstance(e) }),
      }),
      Effect.flatMap(r =>
        r.canceled
          ? Effect.fail(new CanceledOperationError())
          : Effect.succeed(r),
      ),
      Effect.map(r => r.assets),
      Effect.flatMap(as =>
        Effect.fromOption(Array.head<{ uri: string }>(as)).pipe(
          Effect.mapError(
            () =>
              new DocumentPickerError({
                cause: new Error('No assets received'),
              }),
          ),
        ),
      ),
    ),
})
