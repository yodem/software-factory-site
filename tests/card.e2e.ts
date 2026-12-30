import { expect, test, type Page } from '@playwright/test'
import { decisionById, decisions } from '../lib/content'
import { leafLevel, parentOf, path, type Level } from '../lib/levels'
import { PLAIN } from '../lib/plain'
import { ROOMS } from '../lib/rooms'

const at = (id: string) => { const d = decisionById.get(id)!; return `/${d.room}/${d.slug}/` }
const start = (page: Page, level: number, answers = {}) => page.addInitScript((v) => { if (!localStorage.getItem('factory-template')) localStorage.setItem('factory-template', v) }, JSON.stringify({ answers, extra: '', level }))
const more = (page: Page, id: string, name: string) => page.locator('.moreb').nth(decisionById.get(id)!.options.findIndex((o) => o.name === name)).click()

// Every state of every card and room, on the smallest windows. SIZES=all walks the larger ones too.
const small = [[1100, 600], [1280, 640]], sizes = process.env.SIZES === 'all' ? [...small, [1152, 720], [1280, 720], [1440, 780], [1440, 900]] : small, PARTS = { 1: 2, 2: 3, 3: 6 }
for (const [w, h] of sizes) for (const level of [1, 2, 3] as Level[]) for (let k = 0; k < PARTS[level]; k++) test(`nothing scrolls at ${w}x${h}, level ${level}, part ${k + 1} of ${PARTS[level]}`, async ({ page }, info) => {
  test.skip(info.project.name === 'phone', 'on a phone the card is the page'); test.setTimeout(60_000)
  await page.setViewportSize({ width: w, height: h }); await page.emulateMedia({ reducedMotion: 'reduce' }); await page.route(/\.(webp|mp4)$/, (r) => r.abort())
  await page.addInitScript((l) => localStorage.setItem('factory-template', JSON.stringify({ answers: {}, extra: '', level: l })), level)
  const ids = [...path(level), ...decisions.map((d) => d.id).filter((id) => parentOf(id) && leafLevel(id) === level)], bad: string[] = []
  const urls = [...ROOMS.map((r) => `/${r.id}/`), ...ids.map(at)].filter((_, i) => i % PARTS[level] === k)
  for (const u of urls) {
    await page.goto(u); await page.locator('.panel[data-size]').waitFor()
    await page.addStyleTag({ content: '.picture { display: none !important }' }) // the picture is not measured here, and it is slow to draw
    // The walk reports through the window: a promise held only by the debugger is sometimes dropped on a busy machine. A page that really went elsewhere has no report and fails.
    await page.evaluate((at) => { const walk = async () => {
      const body = document.querySelector<HTMLElement>('.scrolls')!, panel = body.parentElement!, out: string[] = [], frame = () => new Promise((r) => setTimeout(r)) // React and the card settle before the next task
      await document.fonts.ready
      let n = 0
      const look = async (what: string) => {
        await frame(); n++
        const say = (s: string) => out.push(`${at} ${what}: ${s}`), box = body.getBoundingClientRect(), p = panel.getBoundingClientRect(), strip = document.querySelector('.strip')!.getBoundingClientRect()
        if (body.scrollHeight - body.clientHeight > 0) say(`${body.scrollHeight - body.clientHeight}px too tall`)
        if (body.scrollWidth - body.clientWidth > 0) say(`${body.scrollWidth - body.clientWidth}px too wide`)
        if (document.documentElement.scrollWidth > innerWidth || p.left < 0 || p.right > innerWidth || p.bottom > strip.top) say('the card leaves its place')
        for (const e of body.querySelectorAll<HTMLElement>('*')) {
          const r = e.getBoundingClientRect(); if (!r.width || e.matches('option')) continue
          if (r.right > box.right + 1 || r.left < box.left - 1) { say(`cut off at the side: ${e.className || e.tagName}`); break }
          if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== 'visible') { say(`scrolls sideways: ${e.tagName}`); break }
          if (parseFloat(getComputedStyle(e).fontSize) < 14) { say(`small type: ${e.tagName}`); break }
        }
      }
      const all = (s: string) => [...document.querySelectorAll<HTMLElement>(s)]
      await look('closed')
      for (let i = 0; i < all('.moreb').length; i++) { all('.moreb')[i].click(); await look(`option ${i + 1}`); all('.moreb')[i].click(); await frame() }
      const sum = all('.mini > summary')[0]; if (sum) { sum.click(); await look('small decisions'); sum.click(); await frame() }
      const picks = all('.pick'); if (!picks.length) return { out, n }
      picks.at(-1)!.click(); await look('own answer') // stays open below: the fullest card there is
      for (const b of picks.slice(0, -1)) b.click()
      await look('everything picked, own answer open')
      all('.moreb')[0].click(); await look('option 1, picked'); all('.moreb')[0].click()
      return { out, n }
    }; void walk().then((x) => { (window as any).walked = x }) }, u)
    const r = await (await page.waitForFunction(() => (window as any).walked as { out: string[]; n: number } | undefined, undefined, { polling: 50, timeout: 20_000 })).jsonValue() as { out: string[]; n: number }
    bad.push(...r.out); expect(r.n, u).toBeGreaterThan(/^\/[^/]+\/$/.test(u) ? 0 : 4)
  }
  expect(bad).toEqual([])
})

test('every room opens with what happens there, above its machines', async ({ page }) => {
  await start(page, 1)
  for (const r of ROOMS) {
    await page.goto(`/${r.id}/`); const about = page.locator('.ask + .about'); await expect(about).toBeVisible(); await expect(about).toContainText(r.about)
    await expect(page.locator('.about + .machines')).toBeVisible(); await expect(about.getByRole('link', { name: 'Read everything' })).toHaveAttribute('href', `/guide/${r.id}/`)
  }
})
test('only what the guide marks as thin is called thin; the rest shows the sources of the question', async ({ page }) => {
  await start(page, 3)
  const bare = decisions.find((d) => d.options.some((o) => !o.thin && !o.sources.length))
  test.skip(!bare, 'every option has a source of its own')
  await page.goto(at(bare!.id))
  for (const o of bare!.options) {
    await more(page, bare!.id, o.name); const b = page.locator('.evidence')
    await expect(b).toHaveText(o.thin ? 'Thin evidence' : !o.sources.length ? 'Sources for the question' : o.sources.length === 1 ? 'Some support' : 'Good support')
    if (!o.thin && !o.sources.length) {
      await b.click(); const box = page.getByRole('dialog'); await expect(box).toContainText('not this option alone')
      for (const s of bare!.sources) await expect(box).toContainText(s.title)
      for (const x of bare!.whoDoesIt) await expect(box).toContainText(x.who)
      await page.keyboard.press('Escape')
    }
    await page.getByRole('button', { name: 'All options' }).click()
  }
})
test('one suggestion says where to start, until there is an answer', async ({ page }) => {
  await start(page, 1); await page.goto('/plan/validation-first/'); const hint = page.getByText('Nothing yet? Start here')
  await expect(hint).toHaveCount(1); await page.locator('.pick').first().click(); await expect(hint).toHaveCount(0); await expect(page.locator('.tag').first()).toHaveText('Suggested')
})
test('an opened option begins with an example, and the example never scrolls', async ({ page }) => {
  await start(page, 1)
  for (const id of path(1)) { const [name, o] = Object.entries(PLAIN[id].options).find(([, x]) => x.sample) ?? []; if (!name) continue
    await page.goto(at(id)); await more(page, id, name); await expect(page.locator('.detail > :first-child > b')).toHaveText('In practice')
    expect((await page.locator('.detail pre').innerText()).replace(/\s+/g, ' ').trim(), id).toBe(o!.sample!.replace(/\s+/g, ' ').trim())
    expect(await page.locator('.detail pre').evaluate((e) => e.scrollWidth - e.clientWidth), id).toBeLessThanOrEqual(0) }
})
test('the standard says what to write, today has its own field, and the button says where you are', async ({ page }) => {
  await start(page, 1); await page.goto('/plan/validation-first/'); const b = page.getByRole('button', { name: 'Your team’s standard' })
  await expect(b).toContainText('Your agent will draft it'); await b.click()
  await expect(page.getByText('Leave it empty and your agent drafts it for your yes.')).toBeVisible()
  await page.getByLabel('What you do today').fill('We just try it'); await page.keyboard.press('Escape'); await expect(b).toContainText('Today is noted')
  await b.click(); await page.getByLabel('How you want this done from now on.').fill('A table in every spec'); await page.keyboard.press('Escape'); await expect(b).toContainText('Written')
  const a = await page.evaluate(() => JSON.parse(localStorage.getItem('factory-template')!).answers['spec.validation-first']); expect(a).toMatchObject({ today: 'We just try it', standard: 'A table in every spec' })
})
test('a dialog scrolls only when it is taller than the window', async ({ page }, info) => {
  test.skip(info.project.name === 'phone'); await start(page, 1); await page.goto('/plan/validation-first/')
  for (const name of ['Your team’s standard', 'What is this, and why does it matter?', 'Add a note']) {
    await page.getByRole('button', { name }).click(); const d = await page.locator('dialog[open]').evaluate((e) => ({ over: e.scrollHeight - e.clientHeight, side: e.scrollWidth - e.clientWidth, room: innerHeight - e.getBoundingClientRect().height }))
    expect(d.side, name).toBeLessThanOrEqual(0); if (d.over > 0) expect(d.room, name).toBeLessThanOrEqual(26); await page.keyboard.press('Escape')
  }
})
