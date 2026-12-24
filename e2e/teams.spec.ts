import { expect, test } from './app'

const names = ['Ana', 'Bob', 'Carl', 'Dan', 'Eva', 'Fay']
const anyName = new RegExp(`^(${names.join('|')})$`)

test.beforeEach(async ({ app }) => {
  await app.createGroup({ name: 'Friends' })
  await app.openGroup('Friends')
  for (const [i, name] of names.entries()) {
    await app.createPlayer({
      name,
      position: i < 2 ? 'Goalkeeper' : 'Striker',
    })
  }
  await app.button('Generate teams (6 players selected)').click()
  await expect(app.text('Parameters')).toBeVisible()
})

test('generates balanced teams', async ({ app }) => {
  await app.button('Generate teams').click()
  await expect(app.heading('Result')).toBeVisible()
  await expect(app.text('Team 1')).toBeVisible()
  await expect(app.text('Team 2')).toBeVisible()
  await expect(app.text('Team 3')).toBeHidden()

  const players = await app.text(anyName).allTextContents()
  expect(players.toSorted()).toEqual(names)
  // There is a goalkeeper on each team, that is always the first player
  expect([players[0], players[3]].toSorted()).toEqual(['Ana', 'Bob'])

  await expect(app.text('Average rating: 5.00')).toHaveCount(2)
  await app.button('Hide ratings').click()
  await expect(app.text('Average rating: 5.00')).toHaveCount(0)
  await app.button('Show ratings').click()
  await expect(app.text('Average rating: 5.00')).toHaveCount(2)

  await app.goBackTo('Group')
})

test('uses the selected parameters', async ({ app }) => {
  await app.button('Increase').click()
  await app.button('Generate teams').click()
  await expect(app.text('Team 3')).toBeVisible()
  await expect(app.text('Number of players: 2')).toHaveCount(3)
})

test('generates teams with a fixed number of players', async ({ app }) => {
  await app.button('Number of teams').click()
  await expect(app.text('Fixed number of players per team')).toBeVisible()
  await expect(app.text('11')).toBeVisible()
  for (let i = 0; i < 7; i++) await app.button('Decrease').click()
  await app.checkbox('Consider positions').click()
  await expect(app.checkbox('Consider positions')).not.toBeChecked()
  await app.button('Generate teams').click()
  await expect(app.text('Number of players: 4')).toHaveCount(1)
  await expect(app.text('Number of players: 2')).toHaveCount(1)
})

test('shares the generated teams', async ({ app, page }) => {
  await page.evaluate(() => {
    const shared: Array<unknown> = []
    Object.assign(window, { shared })
    navigator.share = async data => void shared.push(data)
  })
  await app.button('Generate teams').click()
  await expect(app.text('Team 1')).toBeVisible()
  await app.button('Share').click()
  await expect
    .poll(() => page.evaluate(() => JSON.stringify((window as any).shared)))
    .toMatch(/Teams.*Team 1.*\(GK\).*\(ST\).*Team 2.*\(GK\)/)
})
