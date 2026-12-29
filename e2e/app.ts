import { type Page, test as base, expect } from '@playwright/test'

export type PlayerData = { name: string; position?: string }

/**
 * Actions performed by the user on the app.
 *
 * The previous screens stay mounted, so after each navigation it is necessary
 * to wait for the title of the next screen. Otherwise, the following action
 * could target an element of the screen that is being hidden.
 */
export const makeApp = (page: Page) => {
  const button = (name: string) =>
    page.getByRole('button', { name, exact: true }).filter({ visible: true })
  const heading = (name: string) =>
    page.getByRole('heading', { name, exact: true }).filter({ visible: true })
  const waitForScreen = (title: string) => expect(heading(title)).toBeVisible()
  const text = (text: string | RegExp) =>
    page.getByText(text, { exact: true }).filter({ visible: true })

  return {
    button,
    text,
    heading,
    goBackTo: async (title: string) => {
      await page.goBack()
      await waitForScreen(title)
    },
    saveAndGoTo: async (title: string) => {
      await button('Save').click()
      await waitForScreen(title)
    },
    openGroup: async (name: string) => {
      await text(name).click()
      await waitForScreen('Group')
    },
    checkbox: (name: string) =>
      page
        .getByRole('checkbox', { name, exact: true })
        .filter({ visible: true }),
    radio: (name: string) =>
      page.getByRole('radio', { name }).filter({ visible: true }),
    field: (placeholder: string) =>
      page.getByPlaceholder(placeholder).filter({ visible: true }),
    selectFromMenu: async (name: string) => {
      await button('More options').click()
      await page.getByRole('menuitem', { name, exact: true }).click()
    },
    createGroup: async (args: { name: string; modality?: string }) => {
      await button('New group').click()
      await page.getByPlaceholder('Ex: Thursday soccer').fill(args.name)
      if (args.modality !== undefined) {
        await page.getByRole('radio', { name: args.modality }).click()
      }
      await button('Save').click()
      await waitForScreen('Groups')
    },
    createPlayer: async (args: PlayerData) => {
      await button('New player').click()
      await page.getByPlaceholder('Ex: Jack').fill(args.name)
      if (args.position !== undefined) {
        await page.getByRole('radio', { name: args.position }).click()
      }
      await button('Save').click()
      await waitForScreen('Group')
    },
  }
}

export const test = base.extend<{ app: ReturnType<typeof makeApp> }>({
  app: async ({ page }, use) => {
    await page.goto('/')
    await use(makeApp(page))
  },
})

export { expect }
