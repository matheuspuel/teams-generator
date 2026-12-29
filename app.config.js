// @ts-check
// Plain JS because Expo can not transpile a TypeScript config with TypeScript 7
// when running on Bun. It also has to work on Node.js, which runs the EAS CLI.

import packageJSON from './package.json'

const brandColor = '#136d15'

/** @returns {import('@expo/config-types').ExpoConfig} */
const getConfig = () => ({
  name:
    'Teams Generator' +
    matchEnv({
      production: '',
      staging: ' (staging)',
      preview: ' (preview)',
      development: ' (dev)',
    }),
  slug: 'teams-generator',
  owner: 'matheuspuel',
  version: packageJSON.version,
  // Ties each preview update to the builds with the same native code
  runtimeVersion:
    envName === 'preview'
      ? { policy: 'fingerprint' }
      : versionWithZeroPatch(packageJSON.version),
  icon: './assets/icon.png',
  orientation: 'portrait',
  userInterfaceStyle: 'automatic',
  androidStatusBar: {
    barStyle: 'light-content',
    backgroundColor: brandColor,
  },
  updates: matchEnv({
    development: false,
    preview: true,
    staging: false,
    production: false,
  })
    ? {
        enabled: true,
        fallbackToCacheTimeout: 10 * 1000,
        url: 'https://u.expo.dev/3bb86839-e6c3-4a30-8246-440f8517683d',
      }
    : { enabled: false },
  assetBundlePatterns: ['**/*'],
  experiments: { typedRoutes: true },
  // The preview has its own scheme, so its links don't open the other variants.
  // The CI workflow uses it too.
  scheme:
    'teams-generator' +
    matchEnv({
      production: '',
      staging: '',
      preview: '-preview',
      development: '',
    }),
  android: {
    package:
      'dev.matheuspuel.sorteiotimes' +
      matchEnv({
        production: '',
        staging: '.staging',
        preview: '.preview',
        development: '.development',
      }),
    adaptiveIcon: {
      backgroundColor: brandColor,
      foregroundImage:
        './assets/adaptive-icon' +
        matchEnv({
          production: '',
          staging: '-staging',
          preview: '-preview',
          development: '-dev',
        }) +
        '.png',
    },
    intentFilters: [
      {
        autoVerify: true,
        action: 'VIEW',
        data: [{ mimeType: 'application/json' }],
        category: ['DEFAULT'],
      },
    ],
    permissions: ['com.google.android.gms.permission.AD_ID'],
  },
  ios: {
    supportsTablet: true,
    bundleIdentifier:
      'dev.matheuspuel.sorteiotimes' +
      matchEnv({
        production: '',
        staging: '.staging',
        preview: '.preview',
        development: '.development',
      }),
    icon:
      './assets/ios-icon' +
      matchEnv({
        production: '',
        staging: '',
        preview: '-preview',
        development: '',
      }) +
      '.png',
    infoPlist: {
      CFBundleAllowMixedLocalizations: true,
      CFBundleDocumentTypes: [
        {
          CFBundleTypeName: 'JSON File',
          LSItemContentTypes: ['public.json'],
          LSHandlerRank: 'Default',
        },
      ],
      LSSupportsOpeningDocumentsInPlace: true,
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  web: { favicon: './assets/favicon.png', bundler: 'metro', output: 'single' },
  locales: {
    en: './languages/en.json',
    pt: './languages/pt.json',
  },
  extra: {
    envName,
    eas: { projectId: '3bb86839-e6c3-4a30-8246-440f8517683d' },
  },
  plugins: [
    ['expo-dev-client', { addGeneratedScheme: envName !== 'preview' }],
    'expo-sharing',
    'expo-font',
    'expo-system-ui',
    ['expo-status-bar', { style: 'light' }],
    'expo-router',
    [
      'expo-splash-screen',
      {
        image: './assets/splash-icon.png',
        backgroundColor: brandColor,
        imageWidth: 200,
        resizeMode: 'contain',
      },
    ],
    ['expo-localization', { supportedLocales: ['en', 'pt'] }],
    [
      'react-native-google-mobile-ads',
      {
        androidAppId: 'ca-app-pub-7021594781994811~2254475974',
        iosAppId: 'ca-app-pub-7021594781994811~6911043889',
      },
    ],
  ],
})

// Helpers

/** @type {(reason: string) => never} */
const fatal = reason => {
  throw new Error(reason)
}

/** @param {string} version */
const versionWithZeroPatch = version => {
  const parts = version.split('.')
  return parts.length === 3 && parts.every(p => p.match(/\d+/))
    ? `${parts[0]}.${parts[1]}.0`
    : fatal('invalid version string')
}

/** @type {unknown} */
const APP_VARIANT = process.env.APP_VARIANT

const envName =
  APP_VARIANT === 'production'
    ? APP_VARIANT
    : APP_VARIANT === 'staging'
      ? APP_VARIANT
      : APP_VARIANT === 'preview'
        ? APP_VARIANT
        : APP_VARIANT === 'development'
          ? APP_VARIANT
          : APP_VARIANT === undefined
            ? 'development'
            : fatal('Unknown app environment')

/**
 * @template A
 * @param {{ development: A, preview: A, staging: A, production: A }} cases
 */
const matchEnv = cases => cases[envName]

export default getConfig()
