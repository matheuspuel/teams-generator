import { expect, test } from './app'

test('creates, edits and deletes a group', async ({ app }) => {
  await expect(app.heading('Groups')).toBeVisible()
  await expect(app.text('No groups registered')).toBeVisible()

  await app.createGroup({ name: 'Friends', modality: 'Futsal' })
  await expect(app.text('No groups registered')).toBeHidden()
  await expect(app.text('Futsal')).toBeVisible()

  await app.openGroup('Friends')
  await expect(app.heading('Group')).toBeVisible()
  await app.selectFromMenu('Edit group')
  await expect(app.field('Ex: Thursday soccer')).toHaveValue('Friends')
  await expect(app.radio('Futsal')).toBeChecked()
  await app.field('Ex: Thursday soccer').fill('Best friends')
  await app.radio('Volleyball').click()
  await app.saveAndGoTo('Group')

  await app.selectFromMenu('Delete group')
  await expect(app.text('Best friends')).toBeVisible()
  await app.button('Cancel').click()
  await expect(app.heading('Group')).toBeVisible()
  await app.selectFromMenu('Delete group')
  await app.button('Delete').click()
  await expect(app.text('No groups registered')).toBeVisible()
})

test('requires a name to create a group', async ({ app }) => {
  await app.button('New group').click()
  await expect(app.button('Save')).toBeDisabled()
  await app.field('Ex: Thursday soccer').fill('   ')
  await expect(app.button('Save')).toBeDisabled()
  await app.field('Ex: Thursday soccer').fill('Friends')
  await expect(app.button('Save')).toBeEnabled()
})

test('keeps the data after the app is restarted', async ({ app, page }) => {
  await app.createGroup({ name: 'Friends' })
  await app.openGroup('Friends')
  await app.createPlayer({ name: 'Ana' })
  await expect(app.text('Ana')).toBeVisible()
  // Changes are saved with a small delay
  await expect
    .poll(() => page.evaluate(() => JSON.stringify(localStorage)))
    .toContain('Ana')

  await page.goto('/')
  await expect(app.text('Soccer')).toBeVisible()
  await app.openGroup('Friends')
  await expect(app.text('Ana')).toBeVisible()
})

test('exports a group and imports it', async ({ app, page }) => {
  await app.createGroup({ name: 'Friends' })
  await app.openGroup('Friends')
  await app.createPlayer({ name: 'Ana', position: 'Goalkeeper' })
  const downloadEvent = page.waitForEvent('download')
  await app.selectFromMenu('Export group')
  const download = await downloadEvent
  expect(download.suggestedFilename()).toBe('friends.sorteio-times.json')
  const file = await download.path()

  await app.selectFromMenu('Delete group')
  await app.button('Delete').click()
  await expect(app.heading('Groups')).toBeVisible()
  await expect(app.text('No groups registered')).toBeVisible()

  const fileChooserEvent = page.waitForEvent('filechooser')
  await app.selectFromMenu('Import group')
  await (await fileChooserEvent).setFiles(file)
  await expect(app.text('Group imported')).toBeVisible()
  await app.openGroup('Friends')
  await expect(app.text('Ana')).toBeVisible()
  await expect(app.text('GK')).toBeVisible()
})

test('shows why a file could not be imported', async ({ app, page }) => {
  const fileChooserEvent = page.waitForEvent('filechooser')
  await app.selectFromMenu('Import group')
  await (
    await fileChooserEvent
  ).setFiles({
    name: 'invalid.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{}'),
  })
  await expect(app.text('Failed to import group')).toBeVisible()
  await expect(app.text('The file is invalid or corrupted.')).toBeVisible()
  await expect(app.text('No groups registered')).toBeVisible()
})
