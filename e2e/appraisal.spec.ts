import { expect, test } from '@playwright/test'

test('compares projects, and the chart reads out its values', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.verdict')).toContainText('adds the most value at 12%')
  await page.screenshot({ path: 'shots/compare.png', fullPage: true })
  const chart = page.locator('figure').first().locator('svg')
  await chart.focus()
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight')
  await expect(page.locator('.tip')).toContainText('Year 2')
  const box = (await chart.boundingBox())!
  await page.mouse.move(box.x + box.width - 25, box.y + 80)
  await expect(page.locator('.tip')).toContainText('Year 6')
  await page.locator('figure').first().screenshot({ path: 'shots/tooltip.png' })
})

test('a shared link opens the same figures somewhere else', async ({ page, browser }) => {
  await page.goto('/')
  await page.getByLabel('Project name').first().fill('Biogas digester')
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.getByRole('button', { name: 'Copy a link to this' }).click()
  await expect(page.locator('.shared')).toContainText('Link copied')
  const link = await page.evaluate(() => navigator.clipboard.readText())
  const other = await (await browser.newContext()).newPage()
  await other.goto(link)
  await expect(other.locator('.compare thead')).toContainText('Biogas digester')
})

for (const colorScheme of ['light', 'dark'] as const) {
  test(`fits a phone in ${colorScheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme })
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/')
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
    await page.screenshot({ path: `shots/phone-${colorScheme}.png` })
  })
}
