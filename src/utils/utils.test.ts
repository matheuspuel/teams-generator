import { describe, expect, test } from 'bun:test'
import { Duration, Effect, Order, Schema } from 'effect'
import { TestClock } from 'effect/testing'
import packageJSON from 'src/../package.json'
import { locale, localePreferences, t } from 'src/i18n'
import { enTranslation } from 'src/i18n/translations/en'
import { ptTranslation } from 'src/i18n/translations/pt'
import { asyncStorageData } from 'src/mocks/libs/async-storage'
import { makeTheme } from 'src/theme'
import { darkTheme } from 'src/theme/dark'
import { lightTheme } from 'src/theme/light'
import { appVersionName, matchEnv } from './Metadata'
import { enforceErrorInstance, fatal } from './Error'
import { factorial } from './Math'
import { normalize } from './String'
import { Timestamp } from './datatypes'
import { Color } from './datatypes/Color'
import { average } from './datatypes/Number'
import { toEquivalence } from './datatypes/Order'
import { createStorage } from './storage'

describe('Color', () => {
  test('should parse and format hex colors', () => {
    expect(Color.hex('#0a80FF').toHex()).toBe('#0a80ffff')
    expect(Color.hex('#0a80ff80')).toEqual(Color.rgb(10, 128, 255, 128))
    expect(String(Color.rgb(0, 1, 2, 3))).toBe('#00010203')
    expect(Schema.encodeSync(Color.FromHex)(Color.rgb(255, 0, 0))).toBe(
      '#ff0000ff',
    )
  })

  test('should reject invalid colors', () => {
    const isValid = (value: string) =>
      Schema.decodeOption(Color.FromHex)(value)._tag === 'Some'
    expect(isValid('#123456')).toBe(true)
    expect(['', '123456', '#12345', '#12345g', '#g23456'].some(isValid)).toBe(
      false,
    )
  })

  test('should change the opacity', () => {
    const color = Color.hex('#123456')
    expect(color.setOpacity(16).toHex()).toBe('#12345610')
    expect(color.setOpacityFactor(0.5).toHex()).toBe('#12345680')
  })

  test('should tint and shade keeping the opacity', () => {
    const color = Color.rgb(100, 0, 200, 50)
    expect(color.tint(0)).toEqual(color)
    expect(color.tint(1)).toEqual(Color.rgb(255, 255, 255, 50))
    expect(color.shade(1)).toEqual(Color.rgb(0, 0, 0, 50))
    expect(color.shade(0.5)).toEqual(Color.rgb(50, 0, 100, 50))
  })

  test('should create a palette from light to dark', () => {
    const base = Color.rgb(100, 100, 100)
    const reds = Object.values(Color.buildPaletteFor(base)).map(_ => _.red)
    expect(reds[4]).toBe(100)
    expect(reds).toEqual(reds.toSorted((a, b) => b - a))
    expect(new Set(reds).size).toBe(9)
  })
})

describe('Timestamp', () => {
  const at = (value: number) => Timestamp.Timestamp.make(value)

  test('should add and subtract durations', () => {
    expect(Timestamp.add('2 seconds')(at(500))).toBe(at(2500))
    expect(Timestamp.subtract('1 second')(at(2500))).toBe(at(1500))
  })

  test('should calculate differences', () => {
    const toMillis = Duration.toMillis
    expect(toMillis(Timestamp.differenceFrom(at(1000))(at(4000)))).toBe(3000)
    expect(toMillis(Timestamp.differenceTo(at(4000))(at(1000)))).toBe(3000)
  })

  test('should compare', () => {
    expect(Timestamp.isBefore(at(2))(at(1))).toBe(true)
    expect(Timestamp.isBefore(at(2))(at(2))).toBe(false)
    expect(Timestamp.isAfter(at(2))(at(3))).toBe(true)
    expect(Timestamp.isAfter(at(2))(at(1))).toBe(false)
  })

  test('should get the current time', async () => {
    const now = await Effect.andThen(TestClock.adjust(42), Timestamp.now).pipe(
      Effect.provide(TestClock.layer()),
      Effect.runPromise,
    )
    expect(now).toBe(at(42))
  })
})

describe('storage', () => {
  const storage = createStorage({
    key: 'key',
    schema: Schema.Struct({ count: Schema.NumberFromString }),
  })
  const get = () => storage.get().pipe(Effect.option, Effect.runPromise)

  test('should store the encoded value', async () => {
    await storage.set({ count: 1 }).pipe(Effect.runPromise)
    expect(asyncStorageData.get('key')).toBe('{"count":"1"}')
    expect(await get()).toMatchObject({ value: { count: 1 } })
  })

  test('should fail if there is no valid value', async () => {
    asyncStorageData.set('key', '{}')
    expect((await get())._tag).toBe('None')
    await storage.remove().pipe(Effect.runPromise)
    expect(asyncStorageData.has('key')).toBe(false)
    expect((await get())._tag).toBe('None')
  })
})

describe('i18n', () => {
  test('should use the first supported language of the device', () => {
    expect(locale).toBe('en-US')
    expect(localePreferences.calendar._tag).toBe('None')
    expect(t('Teams')).toBe('Teams')
  })

  test('should have the same texts in all languages', () => {
    expect(Object.keys(ptTranslation).sort()).toEqual(
      Object.keys(enTranslation).sort(),
    )
    expect(Object.values(ptTranslation).every(_ => _.length > 0)).toBe(true)
  })
})

describe('theme', () => {
  const light = makeTheme(lightTheme)
  const dark = makeTheme(darkTheme)

  test('should select the values of each theme', () => {
    const cases = { light: 1, dark: 2 }
    expect(light.matchType(cases)).toBe(1)
    expect(dark.matchType(cases)).toBe(2)
    expect(light.colors.text.normal).toEqual(lightTheme.colors.text.dark)
    expect(dark.colors.text.normal).toEqual(darkTheme.colors.text.light)
  })

  test('should increase the contrast with the background', () => {
    const gray = Color.rgb(100, 100, 100)
    expect(light.colors.tone(0.5)(gray).red).toBe(50)
    expect(light.colors.tone(-1)(gray).red).toBe(255)
    expect(dark.colors.tone(1)(gray).red).toBe(255)
    expect(dark.colors.tone(-0.5)(gray).red).toBe(50)
    expect(dark.colors.toneStatic(0.5)(gray).red).toBe(50)
    expect(dark.colors.toneStatic(-1)(gray).red).toBe(255)
  })
})

describe('other utils', () => {
  test('should identify the environment', () => {
    expect(appVersionName).toBe(`v${packageJSON.version} (DEV)`)
    expect(
      matchEnv({ development: 1, preview: 2, staging: 3, production: 4 }),
    ).toBe(1)
  })

  test('should convert unknown errors', () => {
    const error = new TypeError('a')
    expect(enforceErrorInstance(error)).toBe(error)
    expect(enforceErrorInstance('b').message).toBe('b')
    expect(enforceErrorInstance(1).message).toBe('Unknown type of error')
    expect(() => fatal('reason')).toThrow('reason')
  })

  test('should normalize texts', () => {
    expect(normalize('ÁÇÃo ñ')).toBe('acao n')
  })

  test('should calculate', () => {
    expect([0, 1, 5].map(factorial)).toEqual([1, 1, 120])
    expect(average([1, 2, 6])).toBe(3)
    expect(average([])).toBeNull()
  })

  test('should create an equivalence from an order', () => {
    const isEquivalent = toEquivalence(
      Order.mapInput(Order.Number, (_: string) => _.length),
    )
    expect(isEquivalent('a', 'b')).toBe(true)
    expect(isEquivalent('a', 'bb')).toBe(false)
  })
})
