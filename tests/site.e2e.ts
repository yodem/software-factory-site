import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { PARTS, partLevel, path } from '../lib/levels'
import { ROOMS } from '../lib/rooms'

const wide = (p: Page) => p.viewportSize()!.width > 800
const watch = (page: Page) => { const bad: string[] = []; page.on('pageerror', (e) => bad.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') bad.push(m.text()) }); return bad }

const start = (page: Page, level: number) => page.addInitScript((v) => { if (!localStorage.getItem('factory-template')) localStorage.setItem('factory-template', JSON.stringify({ answers: {}, extra: '', level: v })) }, level)
const settled = async (page: Page) => { await expect(page.locator('.picture').last()).toBeVisible(); await page.waitForTimeout(250) }

test('pick a level, answer it all, take the prompt, bring it back', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  const bad = watch(page); page.on('dialog', (d) => d.accept())
  await page.goto('/')
  await page.getByRole('dialog').getByRole('button').first().click()
  await expect(page.getByRole('dialog')).toBeHidden()
  await page.getByRole('link', { name: 'start at the first' }).click()
  const all = path(1)
  for (const id of all) {
    await expect(page).toHaveURL(new RegExp(`/${id.split('.')[1]}/$`))
    await page.locator('.pick').first().click()
    await expect(page.locator('.options > li').first()).toHaveAttribute('data-on', 'true')
    await page.locator('.bar a').click()
  }
  await expect(page.getByText(`${all.length} decisions made`)).toBeVisible()
  await expect(page.locator('.count')).toHaveText(`${all.length}/${all.length}`)
  await page.getByRole('button', { name: 'Copy the prompt' }).click()
  await expect(page.getByText('Copied.')).toBeVisible()
  const prompt = await page.evaluate(() => navigator.clipboard.readText())
  expect(prompt.match(/^- status: decided$/gm)).toHaveLength(all.length)
  await page.evaluate(() => localStorage.clear()); await page.reload()
  await page.getByLabel('Your template').fill(prompt)
  await page.getByRole('button', { name: 'Load this template' }).click()
  await expect(page.getByText(`Loaded ${all.length} decisions.`)).toBeVisible()
  await expect(page.locator('.count')).toHaveText(`${all.length}/${all.length}`)
  expect(bad).toEqual([])
})
test('the header fits', async ({ page }) => {
  await start(page, 2); await page.goto('/')
  for (const w of [360, 390, 820, 1024, 1280]) { await page.setViewportSize({ width: w, height: 800 }); await page.waitForTimeout(100)
    const b = (await page.locator('.flip').boundingBox())!; expect(b.x + b.width, `${w}`).toBeLessThanOrEqual(w)
}
})
test('Escape on the level cards means Beginner, and it is remembered', async ({ page }) => {
  await page.goto('/'); await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape'); await expect(page.getByRole('dialog')).toBeHidden(); await page.waitForTimeout(100); await expect(page.getByRole('button', { name: 'Beginner' })).toHaveAttribute('aria-pressed', 'true')
  await page.reload(); await page.waitForTimeout(300); await expect(page.getByRole('dialog')).toBeHidden()
})
test('little text until you ask: at most 75 words on a question, more on demand', async ({ page }) => {
  await start(page, 1)
  for (const id of path(1)) { const [, slug] = id.split('.'), room = ROOMS.find((r) => r.topics.includes(id.split('.')[0]))!.id
    await page.goto(`/${room}/${slug}/`); const words = (await page.locator('.scrolls').innerText()).split(/\s+/).length; expect(words, id).toBeLessThanOrEqual(75) }
  const before = (await page.locator('.scrolls').innerText()).length
  await page.locator('.moreb').first().click(); expect((await page.locator('.scrolls').innerText()).length).toBeGreaterThan(before + 150)
})
test('every station has a sign and a text; every machine in every room has its own outline, at each level', async ({ page }) => {
  test.skip(!wide(page)); test.setTimeout(120_000); await page.emulateMedia({ reducedMotion: 'reduce' }); await start(page, 1)
  await page.goto('/'); await settled(page); await expect(page.locator('.sign')).toHaveCount(9)
  for (const r of ROOMS) { await page.locator(`.sign[href="/${r.id}/"]`).hover(); await expect(page.locator('.tip b')).toHaveText(r.name) }
  for (const r of ROOMS) { await page.goto(`/${r.id}/`); await settled(page)
    for (const [level, name] of [[1, 'Beginner'], [2, 'Intermediate'], [3, 'Advanced']] as const) {
      await page.getByRole('group', { name: 'Level' }).getByRole('button', { name }).click(); await page.waitForTimeout(80)
      const want = PARTS.filter((p) => p.room === r.id && partLevel(p) <= level); await expect(page.locator('.room a')).toHaveCount(want.length)
      for (const p of want) { // a point that belongs to this machine, is not under the card and not off the screen
        const at = await page.evaluate((id) => { const el = document.querySelector<SVGPathElement>(`[data-part="${id}"] .halo`)!, b = el.getBoundingClientRect()
          for (let i = 1; i < 14; i++) for (let j = 1; j < 14; j++) { const x = b.left + (b.width * i) / 14, y = b.top + (b.height * j) / 14; if (document.elementFromPoint(x, y)?.closest(`[data-part="${id}"]`)) return [x, y] } return null }, p.id)
        expect(at, `${r.id} ${level} ${p.id} cannot be reached`).not.toBeNull()
        if (level === partLevel(p)) { await page.mouse.move(at![0], at![1]); await expect(page.locator('.tip b')).toHaveText(p.name); const t = (await page.locator('.tip').boundingBox())!; expect(t.x).toBeGreaterThanOrEqual(0); expect(t.y).toBeGreaterThanOrEqual(0) } } }
    await page.getByRole('group', { name: 'Level' }).getByRole('button', { name: 'Beginner' }).click() }
})
test('a station opens its room, a machine opens its question, Back returns', async ({ page }) => {
  test.skip(!wide(page)); await start(page, 1); await page.goto('/'); await settled(page)
  await page.locator('.sign[href="/plan/"]').click(); await expect(page).toHaveURL(/\/plan\/$/); await page.waitForTimeout(1100)
  const b = (await page.locator('[data-part="spec"] .halo').boundingBox())!; await page.mouse.click(b.x + b.width / 2, b.y + 30); await expect(page).toHaveURL(/\/plan\/validation-first\/$/)
  await page.goBack(); await page.goBack(); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Build your own software factory')
})
test('stations and machines work from the keyboard', async ({ page }) => {
  test.skip(!wide(page)); await start(page, 1); await page.goto('/'); await settled(page)
  await page.locator('.sign[href="/verify/"]').focus(); await page.keyboard.press('Tab'); await expect(page.locator('.tip b')).toHaveText('Review'); await page.keyboard.press('Enter'); await expect(page).toHaveURL(/\/review\/$/)
  await settled(page); await page.locator('[data-part="lenses"]').focus(); await page.keyboard.press('Enter'); await expect(page).toHaveURL(/\/review\/lens-library\/$/)
})
test('small decisions are set for you, can be changed, and a standard goes into the prompt', async ({ page }) => {
  await start(page, 2); await page.goto('/verify/verify-entrypoint/')
  await page.locator('.pick').first().click(); await page.getByText('1 small decision, set for you').click()
  await page.getByRole('link', { name: 'Change: Mechanical checks outside the LLM' }).click(); await expect(page.getByRole('link', { name: 'Detail of: Single verify entry point' })).toBeVisible()
  await page.goto('/review/lens-library/'); await page.getByRole('button', { name: 'Your team’s standard' }).click(); await page.getByRole('button', { name: 'Fill in a starting point' }).click()
  await expect(page.locator('#std')).toHaveValue(/Security: input, permissions, secrets/); await page.keyboard.press('Escape')
  await page.goto('/output/'); const p = await page.locator('#prompt').inputValue(); expect(p).toContain('- Product: is this what the user needed'); expect(p).toContain("Details, set to the guide's suggestion:")
})
test('the same numbers everywhere, and a room opened directly shows one level', async ({ page }) => {
  await page.goto('/build/'); await settled(page); await expect(page.locator('.room a')).toHaveCount(PARTS.filter((p) => p.room === 'build' && partLevel(p) === 1).length)
  for (const l of [2, 3] as const) { await page.evaluate((v) => localStorage.setItem('factory-template', JSON.stringify({ answers: { 'verification.mechanical-checks-outside-llm': { picks: ['x'] } }, extra: '', level: v })), l)
    await page.goto('/output/'); await expect(page.locator('.count')).toHaveText(`0/${path(l).length}`); await expect(page.getByText(`Your level has ${path(l).length}.`)).toBeVisible(); await expect(page.getByText('1 small one changed')).toBeVisible() }
})
test('your own answer can be emptied and typed again, and a detail leads back to its open question', async ({ page }) => {
  await start(page, 2); await page.goto('/plan/validation-first/'); await page.getByRole('button', { name: 'Something else' }).click(); await page.locator('#own').fill('Ours'); await page.reload()
  await page.locator('#own').fill(''); await expect(page.locator('#own')).toBeFocused(); await page.locator('#own').fill('New'); await expect(page.locator('#own')).toHaveValue('New')
  await page.goto('/verify/mechanical-checks-outside-llm/'); await page.locator('.pick').first().click(); await page.locator('.bar a').click(); await expect(page).toHaveURL(/verify-entrypoint/)
})
for (const theme of ['light', 'dark'] as const) test(`accessible and inside the screen: ${theme}`, async ({ page }) => {
  await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' })
  await page.goto('/'); await page.waitForTimeout(300)
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `levels ${v.id}: ${v.nodes[0].html.slice(0, 130)}`)).toEqual([])
  await page.keyboard.press('Escape')
  for (const path of ['/', '/plan/', '/plan/validation-first/', '/spare/', '/output/', '/guide/', '/guide/review/', '/guide/review/findings-as-data/']) {
    await page.goto(path); await page.waitForTimeout(300)
    if (path === '/plan/validation-first/') { await page.locator('.moreb').first().click(); await page.locator('.pick').first().click() }
    const r = await new AxeBuilder({ page }).analyze()
    expect(r.violations.map((v) => `${path} ${v.id}: ${v.nodes.slice(0, 2).map((n) => n.html.slice(0, 130)).join(' | ')}`)).toEqual([])
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), path).toBeLessThanOrEqual(0)
  }
})
test('every link inside the site leads somewhere', async ({ page, request }) => {
  test.skip(!wide(page)); await start(page, 3)
  const seen = new Set<string>()
  for (const p of ['/', '/groundwork/', '/guide/', '/guide/learn/', '/output/', '/plan/validation-first/', '/guide/plan/validation-first/']) {
    await page.goto(p); await page.waitForTimeout(400); for (const h of await page.locator('a[href^="/"]').evaluateAll((a) => a.map((x) => x.getAttribute('href')!.split('#')[0]))) seen.add(h)
  }
  const bad = (await Promise.all([...seen].map(async (h) => [h, (await request.get(h)).status()] as const))).filter(([, s]) => s !== 200)
  expect(seen.size).toBeGreaterThan(120); expect(bad).toEqual([])
})
