import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { decisionById } from '../lib/content'
import { path } from '../lib/levels'

test('the document: everything written out on one page, with no pictures, film or movement', async ({ page }) => {
  const heavy: string[] = []; page.on('request', (r) => { if (/\/scene\//.test(r.url())) heavy.push(r.url()) })
  await page.goto('/doc/')
  for (const level of [1, 2, 3] as const) {
    await page.locator('.depth button').nth(level - 1).click(); const ids = path(level); await expect(page.locator('.q')).toHaveCount(ids.length)
    await expect(page.locator('.o input')).toHaveCount(ids.reduce((n, id) => n + decisionById.get(id)!.options.length, 0))
  }
  await expect(page.locator('.doc :is(img, video, details, dialog)')).toHaveCount(0); await expect(page.locator('.stage')).toHaveCount(0); expect(heavy).toEqual([])
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0); expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
  // nothing from the guide is hidden: each option's own words are on the page
  const seen = await page.locator('.doc').innerText(); for (const id of path(3)) for (const o of decisionById.get(id)!.options) for (const s of o.pros) expect(seen, `${id}: ${s}`).toContain(s.replace(/[`*]/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[.;]\s*$/, ''))
})
test('the document and the factory share one set of answers, and the choice of view is remembered', async ({ page }) => {
  await page.goto('/'); await page.locator('dialog.levels').getByRole('link', { name: /plain document/ }).click(); await expect(page).toHaveURL(/\/doc\/$/)
  const q = page.locator('#validation-first'); await q.getByRole('checkbox').first().check(); await expect(page.locator('.mine .count')).toContainText('1/16')
  await page.goto('/'); await expect(page).toHaveURL(/\/doc\/$/); await expect(q.getByRole('checkbox').first()).toBeChecked()
  await page.locator('.mine').click(); await expect(page).toHaveURL(/\/output\/$/); await expect(page.locator('.nine a').first()).toHaveAttribute('href', '/doc/#groundwork')
  await page.goto('/doc/'); await page.locator('.top nav a').first().click(); await expect(page).toHaveURL(/localhost:\d+\/$|vercel\.app\/$/); await expect(page.locator('.stage')).toBeVisible()
  await page.goto('/plan/validation-first/'); await expect(page.locator('.pick').first()).toHaveAttribute('aria-pressed', 'true')
})
for (const scheme of ['light', 'dark'] as const) test(`the document is accessible: ${scheme}`, async ({ page }) => {
  await page.emulateMedia({ colorScheme: scheme }); await page.goto('/doc/'); const r = await new AxeBuilder({ page }).analyze()
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.slice(0, 2).map((n) => n.html.slice(0, 140)).join(' | ')}`)).toEqual([])
})
test('the document says what you do today, and marks the option it matches', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('factory-template', JSON.stringify({ level: 1, extra: '', answers: { 'verification.verify-entrypoint': { picks: [], today: 'Now: Per-repo verify script\nCI calls it. Seen in scripts/verify.sh.' } } })))
  await page.goto('/doc/'); const q = page.locator('#verify-entrypoint'); await expect(q.locator('.now')).toContainText('Seen in scripts/verify.sh.')
  await expect(q.getByText('(you do this today)')).toHaveCount(1); await expect(page.locator('.now')).toHaveCount(1); await expect(q.getByRole('checkbox', { checked: true })).toHaveCount(0)
})
