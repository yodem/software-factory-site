import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

const spec = 'spec.validation-first', check = 'verification.verify-entrypoint'
const back = `Here is what I found.\n\n\`\`\`\n<<<FACTORY-TEMPLATE\n### A\n- id: ${spec}\n- choice: unit tests as gate\n- today: Tests come last. Seen in tests/.\n\n### B\n- id: ${check}\n- choice: Per-repo verify script\n- today: One script. Seen in scripts/check.sh.\nFACTORY-TEMPLATE>>>\n\`\`\`\n\n1. Who decides?`

test('start from your project: copy, paste, everything found is filled in and nothing of yours is replaced', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.addInitScript((id) => { if (!localStorage.getItem('factory-template')) localStorage.setItem('factory-template', JSON.stringify({ answers: { [id]: { picks: [], own: 'Ours' } }, extra: '', level: 1 })) }, check)
  await page.goto('/start/'); await expect(page.locator('#ask')).toBeHidden(); await expect(page.locator('.start .btn')).toHaveCount(1)
  await page.getByRole('button', { name: 'Copy the prompt' }).click(); await expect(page.getByText('Copied.')).toBeVisible()
  const prompt = await page.evaluate(() => navigator.clipboard.readText()); expect(prompt).toContain('Only read.'); expect(prompt).toContain(`\`${spec}\``)
  const box = page.getByLabel('2. Paste what it gives back'), go = page.getByRole('button', { name: 'Fill in my answers' }); await expect(go).toBeDisabled()
  await box.fill(prompt); await go.click(); await expect(page.getByText('This is the prompt itself')).toBeVisible()
  await box.fill(back); await go.click()
  await expect(page.getByText('Filled in 1 answer and 2 “what we do today” notes. You had already filled in 1 question, and what you wrote was kept.')).toBeVisible()
  await expect(page.locator('.count')).toContainText('2/15')
  await page.getByRole('link', { name: 'See your template' }).click(); await expect(page).toHaveURL(/\/output\/$/)
  const out = await page.locator('#prompt').inputValue(); expect(out).toContain('- choice: Unit tests as gate'); expect(out).toContain('- own: Ours'); expect(out).toContain('- today: One script. Seen in scripts/check.sh.')
  await page.getByRole('link', { name: 'Let your agent fill in what you do today' }).click(); await expect(page).toHaveURL(/\/start\/$/)
})
test('the level cards lead to it, it opens no dialog, and the cards still wait in the factory', async ({ page }) => {
  await page.goto('/'); const cards = page.locator('dialog.levels'); await expect(cards).toContainText('Every question asks how you want to work from now on.')
  if (page.viewportSize()!.width > 800) for (const p of await cards.locator('.or').all()) expect((await p.boundingBox())!.height).toBeLessThan(40)
  await cards.getByRole('link', { name: 'Let your agent fill in what you do today' }).click(); await expect(page).toHaveURL(/\/start\/$/); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Start from your project')
  await page.reload(); await page.waitForTimeout(300); await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.getByLabel('2. Paste what it gives back').fill(back); await page.getByRole('button', { name: 'Fill in my answers' }).click()
  await page.getByRole('link', { name: 'Go to the factory' }).click(); await expect(cards).toBeVisible()
})
for (const scheme of ['light', 'dark'] as const) test(`the start page is accessible and fits: ${scheme}`, async ({ page }) => {
  await page.emulateMedia({ colorScheme: scheme }); await page.goto('/start/'); await page.getByText('See the prompt').click()
  await page.getByLabel('2. Paste what it gives back').fill(`${back.split('<<<')[0]}\n### A\n- id: ${spec}\n- choice: Something new\n`); await page.getByRole('button', { name: 'Fill in my answers' }).click(); await page.getByText('1 line to check').click()
  const r = await new AxeBuilder({ page }).analyze(); expect(r.violations.map((v) => `${v.id}: ${v.nodes.slice(0, 2).map((n) => n.html.slice(0, 140)).join(' | ')}`)).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0)
})
