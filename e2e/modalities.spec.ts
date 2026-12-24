import { expect, test } from './app'

test('creates, uses and deletes a modality', async ({ app }) => {
  await app.selectFromMenu('Edit modalities')
  await expect(app.heading('Modalities')).toBeVisible()
  await app.button('New modality').click()

  await app.button('Save').click()
  await expect(app.text('Required field').first()).toBeVisible()

  await app.field('Ex: Soccer').fill('Handball')
  await app.field('Ex: GK').fill('gk')
  await expect(app.field('Ex: GK')).toHaveValue('GK')
  await app.field('Ex: Goalkeeper').fill('Keeper')
  await app.button('New position').click()
  await app.field('Ex: GK').nth(1).fill('w')
  await app.field('Ex: Goalkeeper').nth(1).fill('Wing')
  await app.button('Move up').nth(1).click()
  await expect(app.field('Ex: Goalkeeper').first()).toHaveValue('Wing')
  await app.saveAndGoTo('Modalities')
  await expect(app.text('Handball')).toBeVisible()

  await app.goBackTo('Groups')
  await app.createGroup({ name: 'Friends', modality: 'Handball' })
  await app.openGroup('Friends')
  await app.createPlayer({ name: 'Ana', position: 'Keeper' })
  await expect(app.text('GK')).toBeVisible()
  await app.goBackTo('Groups')

  // Not allowed while it is being used
  await app.selectFromMenu('Edit modalities')
  await app.text('Handball').click()
  await app.button('Delete modality').click()
  await app.button('Delete').click()
  await expect(
    app.text('This modality is being used by a group and cannot be deleted'),
  ).toBeVisible()
  await app.goBackTo('Modalities')
  await app.goBackTo('Groups')

  await app.openGroup('Friends')
  await app.selectFromMenu('Edit group')
  await app.radio('Soccer').first().click()
  await app.saveAndGoTo('Group')
  await app.goBackTo('Groups')
  await app.selectFromMenu('Edit modalities')
  await app.text('Handball').click()
  await app.button('Delete modality').click()
  await app.button('Delete').click()
  await expect(app.heading('Modalities')).toBeVisible()
  await expect(app.text('Handball')).toBeHidden()
})

test('does not allow to edit the default modalities', async ({ app }) => {
  await app.selectFromMenu('Edit modalities')
  await expect(app.button('Soccer')).toBeDisabled()
})
