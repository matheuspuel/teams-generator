// Preloaded by `bun test` to replace the native modules, that are not available
// outside of a device, by fakes

import { plugin } from 'bun'
import { nativeMocks } from './libs'
import * as AsyncStorage from './libs/async-storage'
import * as ExpoFileSystem from './libs/expo-file-system'
import * as ExpoLocalization from './libs/expo-localization'

const modules: Record<string, object> = {
  '@react-native-async-storage/async-storage': AsyncStorage,
  'expo-application': {
    nativeApplicationVersion: '1.2.3',
    nativeBuildVersion: '45',
  },
  'expo-constants': {
    default: { expoConfig: { extra: { envName: 'development' } } },
  },
  'expo-device': { modelName: 'Phone', osVersion: '16', platformApiLevel: 36 },
  'expo-document-picker': { getDocumentAsync: nativeMocks.getDocumentAsync },
  'expo-file-system': ExpoFileSystem,
  'expo-linking': {
    openURL: nativeMocks.openURL,
    getInitialURL: nativeMocks.getInitialURL,
    addEventListener: (
      _type: 'url',
      listener: (event: { url: string }) => void,
    ) => {
      nativeMocks.urlListeners.add(listener)
      return { remove: () => nativeMocks.urlListeners.delete(listener) }
    },
  },
  'expo-localization': ExpoLocalization,
  'expo-sharing': { shareAsync: nativeMocks.shareAsync },
  'expo-splash-screen': {
    preventAutoHideAsync: nativeMocks.preventAutoHideAsync,
    hideAsync: nativeMocks.hideAsync,
  },
  'react-native': { Share: { share: nativeMocks.share } },
}

plugin({
  name: 'native-modules',
  setup: build => {
    for (const [name, exports] of Object.entries(modules)) {
      build.module(name, () => ({ exports: { ...exports }, loader: 'object' }))
    }
  },
})
