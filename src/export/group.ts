import {
  ByteSize,
  Data,
  Effect,
  FileSystem,
  flow,
  Path,
  pipe,
  Schema,
  SchemaTransformation,
  Stream,
  String,
  Struct,
} from 'effect'
import { Group, Modality } from 'src/datatypes'
import { DocumentPicker } from 'src/services/DocumentPicker'
import { FileSystemDirectories } from 'src/services/FileSystem/Directories'
import { Linking } from 'src/services/Linking'
import { ShareService } from 'src/services/Share'
import { normalize } from 'src/utils/String'
import { NonEmptyString } from 'src/utils/datatypes/NonEmptyString'

export const exportGroup = ({
  group,
  modality,
}: {
  group: Group
  modality: Modality
}) =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem
    const path = yield* Path.Path
    const fileUri = yield* makeFileUri(group)
    const data = yield* Schema.encodeEffect(schema)({ ...group, modality })
    const directory = path.dirname(fileUri)
    yield* fs.makeDirectory(directory, { recursive: true })
    yield* fs.writeFileString(fileUri, data)
    yield* (yield* ShareService).shareFile({
      title: 'Exportar Grupo',
      uri: fileUri,
      mimeType: 'application/json',
    })
  }).pipe(
    Effect.tapError(e =>
      Effect.logError(e._tag === 'PlatformError' ? (e.cause ?? e) : e),
    ),
  )

export const extractGroupFromDocumentPicker = () =>
  pipe(
    DocumentPicker.use(_ => _.getDocument()),
    Effect.flatMap(f => extractGroupFromFile({ url: f.uri })),
  )

export const setupReceiveURLHandler = () =>
  Stream.unwrap(
    Effect.map(Linking, linking =>
      pipe(
        Stream.fromEffect(
          Effect.flatMap(linking.getInitialURL(), Effect.fromNullishOr),
        ),
        Stream.catch(() => Stream.empty),
        Stream.concat(linking.startLinkingStream()),
        Stream.mapEffect(url =>
          extractGroupFromFile({ url }).pipe(Effect.exit),
        ),
      ),
    ),
  )

const extractGroupFromFile = (args: { url: string }) =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem
    yield* Effect.log(`Importing group from: ${args.url}`)
    const temporaryImportUri = yield* getTemporaryImportUri
    yield* fs.remove(temporaryImportUri, { force: true })
    yield* fs
      .copyFile(args.url, temporaryImportUri)
      .pipe(Effect.tapCause(_ => Effect.logError(_)))
    const info = yield* fs.stat(temporaryImportUri)
    if (info.size > ByteSize.mebibytes(10))
      return yield* Effect.fail({ _tag: 'FileTooLargeError' } as const)
    const rawData = yield* fs.readFileString(temporaryImportUri)
    return yield* pipe(
      Schema.decodeEffect(schema)(rawData),
      Effect.catch(e =>
        Effect.gen(function* () {
          const { version } =
            yield* Schema.decodeEffect(anyVersionSchema)(rawData)
          return yield* Effect.fail(
            version > currentVersion
              ? new NewerVersionError()
              : version < lastSupportedVersion
                ? new OldVersionError()
                : e,
          )
        }),
      ),
    )
  })

const dataSchema = Schema.Struct({
  ...Struct.omit(Group.Group.fields, ['modality']),
  modality: Schema.Union([
    Schema.Struct({
      _tag: Schema.Literal('StaticModality'),
      id: NonEmptyString,
    }),
    Modality.CustomModality,
  ]),
})

const lastSupportedVersion = 2
const currentVersion = 2

const fileSchema = Schema.Struct({
  application: Schema.Literal('sorteio-times'),
  type: Schema.Literal('group'),
  version: Schema.Literal(currentVersion),
  data: dataSchema,
})

const schema = Schema.fromJsonString(fileSchema).pipe(
  Schema.decodeTo(
    Schema.toType(dataSchema),
    SchemaTransformation.transform<
      Schema.Schema.Type<typeof dataSchema>,
      Schema.Schema.Type<typeof fileSchema>
    >({
      decode: v => v.data,
      encode: v => ({
        application: 'sorteio-times',
        type: 'group',
        version: currentVersion,
        data: v,
      }),
    }),
  ),
)

const anyVersionSchema = Schema.fromJsonString(
  Schema.Struct({
    application: Schema.Literal('sorteio-times'),
    type: Schema.Literal('group'),
    version: Schema.Finite,
  }),
)

const getTemporaryImportUri = Effect.map(
  FileSystemDirectories,
  _ => _.cache + '/import2.json',
)

const makeFileUri = (group: Group) =>
  Effect.map(
    FileSystemDirectories,
    _ => _.cache + '/export/' + toUri(group.name) + '.sorteio-times.json',
  )

const toUri = flow(
  normalize,
  String.replace(/ /g, '-'),
  String.replace(/[^a-z0-9-]/g, ''),
)

export class NewerVersionError extends Data.TaggedError('NewerVersionError') {}

export class OldVersionError extends Data.TaggedError('OldVersionError') {}
