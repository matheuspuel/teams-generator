import { Effect, Layer } from 'effect'
import * as Application from 'expo-application'
import * as Device from 'expo-device'
import packageJSON from 'src/../package.json'
import { localePreferences } from 'src/i18n'
import { IdGenerator } from 'src/services/IdGenerator'
import { type Metadata, MetadataService } from '.'
import { AsyncStorageDefault } from '../AsyncStorage/default'
import { Repository } from '../Repositories'
import { RepositoryDefault } from '../Repositories/default'

export const MetadataServiceDefault = Layer.effect(
  MetadataService,
  Effect.gen(function* () {
    const { Installation } = (yield* Repository).metadata
    const idGenerator = yield* IdGenerator
    const getInstallation = Installation.get().pipe(
      Effect.map(({ id }) => ({ id, isFirstLaunch: false })),
      Effect.catch(() =>
        idGenerator.generate().pipe(
          Effect.tap(id => Effect.ignore(Installation.set({ id }))),
          Effect.map(id => ({ id, isFirstLaunch: true })),
        ),
      ),
    )
    const loadMetadata = Effect.gen(function* () {
      const installation = yield* getInstallation
      const metadata: Metadata = {
        ...(yield* getStaticMetadata),
        installation: { id: installation.id },
        isFirstLaunch: installation.isFirstLaunch,
        launch: { id: yield* idGenerator.generate() },
      }
      return metadata
    })
    const cached = yield* Effect.cached(loadMetadata)
    return { get: () => cached }
  }),
).pipe(
  Layer.provide(
    Layer.provideMerge(
      Layer.mergeAll(RepositoryDefault, IdGenerator.Default),
      AsyncStorageDefault,
    ),
  ),
)

const getStaticMetadata = Effect.sync(() => ({
  device: {
    modelName: Device.modelName,
    osVersion: Device.osVersion,
    platformApiLevel: Device.platformApiLevel,
  },
  application: {
    version: packageJSON.version,
    native: {
      version: Application.nativeApplicationVersion,
      buildVersion: Application.nativeBuildVersion,
    },
  },
  preferences: {
    languageCode: localePreferences.location.languageCode,
    regionCode: localePreferences.location.regionCode,
  },
}))
