import { afterEach, describe, expect, test } from 'bun:test'
import type { ExpoConfig } from '@expo/config-types'
import easConfig from '../eas.json'
import packageJSON from '../package.json'

const originalVariant = process.env['APP_VARIANT']

afterEach(() => {
  if (originalVariant === undefined) delete process.env['APP_VARIANT']
  else process.env['APP_VARIANT'] = originalVariant
})

const loadConfig = async (variant: string): Promise<ExpoConfig> => {
  process.env['APP_VARIANT'] = variant
  // The query avoids getting the config that was loaded for another variant
  const path = `../app.config.js?variant=${variant}`
  return ((await import(path)) as { default: ExpoConfig }).default
}

describe('app config', () => {
  test('should not download updates on the app of the stores', async () => {
    const { env } = easConfig.build.production
    expect(await loadConfig(env.APP_VARIANT)).toMatchObject({
      name: 'Teams Generator',
      version: packageJSON.version,
      scheme: 'teams-generator',
      updates: { enabled: false },
      android: { package: 'dev.matheuspuel.sorteiotimes' },
      ios: { bundleIdentifier: 'dev.matheuspuel.sorteiotimes' },
    })
  })

  test('should let the preview app be installed beside the one of the stores', async () => {
    const { env } = easConfig.build['pr-preview']
    expect(await loadConfig(env.APP_VARIANT)).toMatchObject({
      name: 'Teams Generator (preview)',
      scheme: 'teams-generator-preview',
      runtimeVersion: { policy: 'fingerprint' },
      updates: { enabled: true },
      android: {
        package: 'dev.matheuspuel.sorteiotimes.preview',
        adaptiveIcon: { foregroundImage: './assets/adaptive-icon-preview.png' },
      },
      ios: {
        bundleIdentifier: 'dev.matheuspuel.sorteiotimes.preview',
        icon: './assets/ios-icon-preview.png',
      },
    })
  })

  test('should use the scheme of the preview app on the workflow', async () => {
    const { scheme } = await loadConfig('preview')
    const workflow = await Bun.file('.github/workflows/ci.yml').text()
    expect(workflow).toContain(`app-scheme: ${String(scheme)}\n`)
  })
})
