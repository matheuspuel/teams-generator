import { expect, test } from './app'

test.beforeEach(async ({ app }) => {
  await app.createGroup({ name: 'Friends' })
  await app.openGroup('Friends')
})

test('creates, edits and deletes a player', async ({ app, page }) => {
  await expect(app.text('No players registered')).toBeVisible()
  await app.button('New player').click()
  await expect(app.button('Save')).toBeDisabled()
  await expect(app.radio('Striker')).toBeChecked()
  await app.field('Ex: Jack').fill('Ana')
  await app.radio('Goalkeeper').click()
  await app.saveAndGoTo('Group')
  await expect(app.text('Ana')).toBeVisible()
  await expect(app.text('GK')).toBeVisible()
  await expect(app.text('5.0')).toBeVisible()

  await app.text('Ana').click()
  await expect(app.field('Ex: Jack')).toHaveValue('Ana')
  await app.field('Ex: Jack').fill('Anna')
  await app.saveAndGoTo('Group')
  await expect(app.text('Anna')).toBeVisible()

  await app.text('Anna').click()
  await app.button('Delete player').click()
  await expect(app.text('No players registered')).toBeVisible()
  expect(page.url()).toMatch(/\/groups\/\w+$/)
})

test('changes the rating using the slider', async ({ app, page }) => {
  await app.button('New player').click()
  await app.field('Ex: Jack').fill('Ana')
  const from = await app.text('5').boundingBox()
  const to = await app.text('8').boundingBox()
  if (!from || !to) throw new Error('Slider not found')
  // The numbers are below the slider
  const y = from.y - 12
  await page.mouse.move(from.x + from.width / 2, y)
  await page.mouse.down()
  await page.mouse.move(to.x, y, { steps: 5 })
  await page.mouse.move(to.x + to.width / 2, y)
  await page.mouse.up()
  await expect(app.text('8.0')).toBeVisible()
  await app.saveAndGoTo('Group')
  await expect(app.text('8.0')).toBeVisible()
})

test('selects the players that will participate', async ({ app }) => {
  for (const name of ['Ana', 'Bob', 'Carl']) await app.createPlayer({ name })
  await expect(app.text('(3 players selected)')).toBeVisible()

  await app.checkbox('Bob').click()
  await expect(app.checkbox('Bob')).not.toBeChecked()
  await expect(app.text('(2 players selected)')).toBeVisible()

  await app.selectFromMenu('Select all')
  await expect(app.checkbox('Bob')).toBeChecked()
  await app.selectFromMenu('Select all')
  await expect(app.text('(No players selected)')).toBeVisible()

  await app.checkbox('Ana').click()
  await expect(app.text('(1 player selected)')).toBeVisible()
  await expect(app.button('Generate teams (1 player selected)')).toBeDisabled()
})

test('sorts the players', async ({ app, page }) => {
  for (const name of ['Bob', 'Carl', 'Ana']) await app.createPlayer({ name })
  const names = () => app.text(/^(Ana|Bob|Carl)$/).allTextContents()
  await expect.poll(names).toEqual(['Bob', 'Carl', 'Ana'])

  await app.selectFromMenu('Sort')
  await app.text('Name').click()
  await expect(page).toHaveURL(/\/groups\/\w+$/)
  await expect.poll(names).toEqual(['Ana', 'Bob', 'Carl'])

  await app.selectFromMenu('Sort')
  await app.text('Name').click()
  await expect.poll(names).toEqual(['Carl', 'Bob', 'Ana'])
})
