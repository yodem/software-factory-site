// Consent and Google Analytics. Every Google address is intercepted: nothing here is real traffic.
// Needs both builds (README): out-ga/ with the dummy id on 4174, out/ without one on 4173.
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type BrowserContext, type Page } from '@playwright/test'
import { decisionById } from '../lib/content'
import { PARTS, path } from '../lib/levels'
import { ROOMS } from '../lib/rooms'

const ID = 'G-TEST000000', PLAIN_SITE = 'http://localhost:4173'
const KEY = 'analytics-consent'
const yes = { answer: 'yes', version: 1, date: '2026-12-01T00:00:00.000Z' }
const Q = 'spec.validation-first', D = decisionById.get(Q)!
const [first, second] = D.options.map((o) => o.name)
const SECRET = 'zebra-never-sent'

/** Everything that leaves for another host is written down, and nothing of it arrives. */
async function watch(context: BrowserContext) {
  const out: string[] = []
  await context.route((u) => u.hostname !== 'localhost', (r) => { out.push(r.request().url()); return r.fulfill({ contentType: 'text/javascript', body: '' }) })
  await context.route(/\.mp4$/, (r) => r.abort())
  return out
}
/** Sets storage once per tab, so that a reload keeps what the page did since. */
const store = (page: Page, items: Record<string, unknown>) => page.addInitScript((all) => {
  if (sessionStorage.getItem('seeded')) return
  sessionStorage.setItem('seeded', '1')
  for (const [k, v] of Object.entries(all)) localStorage.setItem(k, JSON.stringify(v))
}, items)
const template = (level = 1, answers = {}) => ({ 'factory-template': { answers, extra: '', level } })
const layer = (page: Page) => page.evaluate(() => ((window as any).dataLayer ?? []).map((a: any) => Array.from(a as ArrayLike<unknown>))) as Promise<any[][]>
const events = async (page: Page) => (await layer(page)).filter((a) => a[0] === 'event').map((a) => [a[1], a[2]])
const card = (page: Page) => page.locator('.consent')
const say = (page: Page, name: 'Yes, count my visit' | 'No, thanks') => page.getByRole('button', { name }).click()
const pick = (page: Page, i = 0) => page.locator('.pick').nth(i).click()

test('before a yes nothing goes to Google and no cookie is set; the card waits for the level question', async ({ page, context }) => {
  const out = await watch(context)
  await page.goto('/'); await expect(page.locator('dialog.levels')).toBeVisible(); await expect(card(page)).toHaveCount(0)
  await page.locator('dialog.levels button').first().click(); await expect(card(page)).toBeVisible()
  await page.goto('/plan/validation-first/'); await pick(page); await page.mouse.wheel(0, 600)
  await page.goto('/doc/'); await page.mouse.wheel(0, 4000); await page.goto('/output/'); await expect(card(page)).toBeVisible()
  expect(out).toEqual([]); expect(await context.cookies()).toEqual([]); expect(await layer(page)).toEqual([])
  expect(await page.evaluate((k) => localStorage.getItem(k), KEY)).toBeNull()
})

test('after a no nothing is loaded, the card does not return, and the site works', async ({ page, context }) => {
  const out = await watch(context); await store(page, template())
  await page.goto('/plan/validation-first/'); await say(page, 'No, thanks'); await expect(card(page)).toHaveCount(0)
  await pick(page); await expect(page.locator('.options > li').first()).toHaveAttribute('data-on', 'true')
  await page.reload(); await expect(page.locator('.options > li').first()).toHaveAttribute('data-on', 'true'); await expect(card(page)).toHaveCount(0)
  await page.goto('/output/'); await expect(page.locator('#prompt')).toBeAttached(); await expect(card(page)).toHaveCount(0)
  expect(out).toEqual([]); expect(await context.cookies()).toEqual([])
  expect(await page.evaluate((k) => JSON.parse(localStorage.getItem(k)!), KEY)).toMatchObject({ answer: 'no', version: 1, date: expect.stringMatching(/^\d{4}-\d\d-\d\dT/) })
})

test('a yes loads Google Analytics for analytics only, and no page view is sent by hand', async ({ page, context }) => {
  const out = await watch(context); await store(page, template())
  await page.goto('/plan/validation-first/'); expect(out).toEqual([]); await say(page, 'Yes, count my visit'); await expect(card(page)).toHaveCount(0)
  await expect.poll(() => out).toEqual([`https://www.googletagmanager.com/gtag/js?id=${ID}`])
  const l = await layer(page)
  expect(l[0]).toEqual(['consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied' }])
  expect(l[1]).toEqual(['consent', 'update', { analytics_storage: 'granted' }])
  expect(l.find((a) => a[0] === 'config')).toEqual(['config', ID, { allow_google_signals: false, allow_ad_personalization_signals: false }])
  await page.locator('.bar a').click(); await page.getByRole('link', { name: 'Read as a document' }).click(); await expect(page).toHaveURL(/\/doc\/$/)
  expect((await layer(page)).filter((a) => JSON.stringify(a).includes('page_view'))).toEqual([])
  await page.reload(); await expect(card(page)).toHaveCount(0); await expect.poll(() => out.length).toBe(2)
})

test('a changed question text is asked again, and nothing runs meanwhile', async ({ page, context }) => {
  const out = await watch(context); await store(page, { ...template(), [KEY]: { ...yes, version: 0 } })
  await page.goto('/output/'); await expect(card(page)).toBeVisible(); expect(out).toEqual([])
})

for (const [what, date] of [['no date', undefined], ['a date that is none', 'soon'], ['a number for a date', 1]] as const) test(`a stored choice with ${what} counts as unanswered`, async ({ page, context }) => {
  const out = await watch(context), broken: string[] = []; page.on('pageerror', (e) => broken.push(e.message))
  await store(page, { ...template(), [KEY]: { answer: 'yes', version: 1, date } })
  await page.goto('/privacy/'); await expect(page.locator('.choice [role="status"]')).toHaveText('You have not chosen yet, so nothing is counted.')
  await page.goto('/output/'); await expect(card(page)).toBeVisible()
  expect(out).toEqual([]); expect(broken).toEqual([])
})

// one of every kind of page
const KINDS = ['/', '/plan/', '/plan/validation-first/', '/doc/', '/output/', '/start/', '/privacy/', '/guide/', '/guide/plan/', '/guide/plan/validation-first/', '/nothing-here/']
for (const [width, height] of [[390, 844], [1440, 900]]) test(`after a yes every page shows a way to the privacy page at ${width}x${height}`, async ({ page, context }) => {
  await watch(context); await page.setViewportSize({ width, height }); await page.emulateMedia({ reducedMotion: 'reduce' }); await store(page, { [KEY]: yes, ...template() })
  for (const u of KINDS) {
    await page.goto(u); await page.evaluate(() => document.fonts.ready)
    const link = page.locator('a[href="/privacy/"]:is(.top a, .foot a)'); await expect(link, u).toHaveCount(1)
    await link.scrollIntoViewIfNeeded(); await expect(link, u).toBeInViewport({ ratio: 1 })
    // nothing lies on it, and it lies on nothing of the header
    expect(await link.evaluate((a) => { const b = a.getBoundingClientRect(), hit = [b.left + 1, b.left + b.width / 2, b.right - 1].every((x) => document.elementFromPoint(x, b.top + b.height / 2) === a)
      const others = [...document.querySelectorAll('.top .brand, .top nav')].filter((e) => { const r = e.getBoundingClientRect(); return b.left < r.right && b.right > r.left && b.top < r.bottom && b.bottom > r.top })
      return { hit, on: others.length, wide: document.documentElement.scrollWidth - innerWidth } }), u).toEqual({ hit: true, on: 0, wide: 0 })
  }
  await page.goto('/plan/validation-first/'); await page.locator('.top .privacy').click(); await expect(page).toHaveURL(/\/privacy\/$/)
})

test('each event fires once, with its fields', async ({ page, context }) => {
  await watch(context); await context.grantPermissions(['clipboard-read', 'clipboard-write']); await store(page, { [KEY]: yes })
  await page.goto('/'); await page.locator('dialog.levels button').nth(1).click()
  await expect.poll(() => events(page)).toEqual([['level_chosen', { level: 'intermediate' }]])

  await page.goto('/plan/validation-first/'); await pick(page); await pick(page) // picked, then taken back: one event
  await page.getByRole('button', { name: 'Leave this out' }).click()
  await page.getByRole('button', { name: 'Advanced' }).click(); await page.getByRole('button', { name: 'Advanced' }).click()
  expect(await events(page)).toEqual([['option_picked', { question_id: Q, option_name: first, level: 'intermediate' }], ['question_left_out', { question_id: Q, level: 'intermediate' }], ['level_chosen', { level: 'advanced' }]])

  await page.goto('/plan/'); await page.getByRole('button', { name: 'Beginner' }).click(); await page.getByRole('button', { name: /^Show \d+ more/ }).click()
  expect(await events(page)).toEqual([['level_chosen', { level: 'beginner' }], ['level_chosen', { level: 'intermediate' }]])

  await page.goto('/doc/'); await page.locator('.depth button').nth(0).click()
  const box = page.locator('#validation-first').getByRole('checkbox').nth(1); await box.click(); await box.click()
  await page.locator('.depth button').nth(1).click()
  const select = page.locator('.set select').first(), small = (await select.getAttribute('id'))!, option = decisionById.get(small)!.options[0].name
  await select.selectOption(option); await select.selectOption('-')
  await page.getByRole('link', { name: 'See the factory' }).click()
  expect(await events(page)).toEqual([['level_chosen', { level: 'beginner' }], ['option_picked', { question_id: Q, option_name: second, level: 'beginner' }], ['level_chosen', { level: 'intermediate' }],
    ['option_picked', { question_id: small, option_name: option, level: 'intermediate' }], ['question_left_out', { question_id: small, level: 'intermediate' }], ['view_changed', { view: 'factory' }]])

  await page.goto('/output/'); await page.getByRole('combobox', { name: 'Level' }).selectOption('3')
  await page.getByRole('button', { name: 'Copy the prompt' }).click(); await expect(page.getByText('Copied.')).toBeVisible()
  const file = page.waitForEvent('download'); await page.getByRole('button', { name: 'Download only the template' }).click(); await file
  await page.getByRole('link', { name: 'Read as a document' }).click()
  expect(await events(page)).toEqual([['level_chosen', { level: 'advanced' }], ['template_copied', { level: 'advanced' }], ['template_downloaded', { level: 'advanced' }], ['view_changed', { view: 'doc' }]])

  await page.goto('/start/'); await page.getByRole('button', { name: 'Copy the prompt' }).click(); await expect(page.getByText('Copied.')).toBeVisible()
  expect(await events(page)).toEqual([['start_prompt_copied', { level: 'advanced' }]])
})

test('saved answers, a loaded template and a pasted project report fire nothing', async ({ page, context }) => {
  await watch(context); await store(page, { [KEY]: yes, ...template(3, { [Q]: { picks: [first], skipped: false }, 'context.map-file': { picks: [], skipped: true } }) })
  for (const u of ['/', '/plan/validation-first/', '/doc/', '/start/']) { await page.goto(u); await page.waitForTimeout(300); expect(await events(page), u).toEqual([]) }
  await page.getByLabel('2. Paste what it gives back').fill(`### A\n- id: ${Q}\n- choice: ${first}\n- today: ${SECRET}\n`); await page.getByRole('button', { name: 'Fill in what I do today' }).click()
  expect(await events(page)).toEqual([])
  await page.goto('/output/'); page.on('dialog', (d) => d.accept())
  await page.getByLabel('Your template').fill(`format: factory-template/2\nlevel: advanced\n\n### A\n- id: ${Q}\n- status: decided\n- choice: ${second}\n- note: ${SECRET}\n`)
  await page.getByRole('button', { name: 'Load this template' }).click(); await expect(page.getByText(/Loaded 1 decisions/)).toBeVisible()
  expect(await events(page)).toEqual([])
})

test('what you type never leaves', async ({ page, context }) => {
  const out = await watch(context); await store(page, { [KEY]: yes, ...template() })
  await page.goto('/plan/validation-first/'); await page.getByRole('button', { name: 'Something else' }).click(); await page.locator('#own').fill(SECRET)
  await page.getByRole('button', { name: 'Add a note' }).click(); await page.locator('#note').fill(SECRET); await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Your team’s standard' }).click(); await page.locator('#today').fill(SECRET); await page.locator('#std').fill(SECRET); await page.keyboard.press('Escape')
  await pick(page)
  expect(JSON.stringify(await layer(page))).not.toContain(SECRET)
  await page.goto('/doc/'); await page.locator('#validation-first-own').fill(SECRET); await page.locator('#validation-first-std').fill(SECRET)
  expect(JSON.stringify(await layer(page))).not.toContain(SECRET); expect(out.join()).not.toContain(SECRET)
})

test('withdrawing on the privacy page stops sending at once, in every tab, and removes the cookies', async ({ page, context }) => {
  const out = await watch(context); await store(page, { [KEY]: yes, ...template() })
  await page.goto('/privacy/'); await expect(page.locator('.choice [aria-pressed="true"]')).toHaveText('Yes, count my visit'); await expect(card(page)).toHaveCount(0)
  const other = await context.newPage(); await other.goto('/plan/validation-first/'); await pick(other)
  expect(await events(other)).toHaveLength(1)
  await page.evaluate(() => { document.cookie = '_ga=GA1.1.1; path=/'; document.cookie = '_ga_TEST000000=GS1.1; path=/' })
  expect(await context.cookies()).toHaveLength(2)
  await say(page, 'No, thanks')
  await expect(page.getByRole('status')).toContainText('no, nothing is counted')
  expect(await context.cookies()).toEqual([])
  for (const p of [page, other]) await expect.poll(() => p.evaluate((id) => (window as any)[`ga-disable-${id}`], ID)).toBe(true)
  await pick(other, 1); expect(await events(other)).toHaveLength(1)
  const before = out.length; await other.reload(); await other.waitForTimeout(300); expect(out.length).toBe(before); await expect(card(other)).toHaveCount(0)
  // and a yes again is as easy
  await say(page, 'Yes, count my visit'); await expect.poll(() => page.evaluate((id) => (window as any)[`ga-disable-${id}`], ID)).toBe(false)
})

test('?ga_internal=1 marks the owner’s visits, =0 takes it away', async ({ page, context }) => {
  await watch(context); await store(page, template())
  await page.goto('/output/?ga_internal=1'); await expect(page).toHaveURL(/\/output\/$/); await say(page, 'Yes, count my visit')
  expect(await layer(page)).toContainEqual(['set', { traffic_type: 'internal' }])
  await page.goto('/output/'); expect(await layer(page)).toContainEqual(['set', { traffic_type: 'internal' }])
  await page.goto('/output/?ga_internal=0'); expect(JSON.stringify(await layer(page))).not.toContain('internal')
})

for (const [width, height] of [[360, 640], [375, 667], [390, 844], [801, 600], [900, 700], [1024, 768], [1100, 600], [1440, 900]]) test(`the card lies on nothing at ${width}x${height}`, async ({ page, context }) => {
  await watch(context); await page.setViewportSize({ width, height }); await page.emulateMedia({ reducedMotion: 'reduce' }); await store(page, template())
  for (const u of ['/', '/groundwork/', '/plan/', '/plan/validation-first/', '/doc/', '/output/']) {
    await page.goto(u); await expect(card(page)).toBeVisible(); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(300)
    expect(await page.evaluate(() => {
      const c = document.querySelector('.consent')!.getBoundingClientRect(), on = (r: DOMRect) => c.left < r.right - .5 && c.right > r.left + .5 && c.top < r.bottom - .5 && c.bottom > r.top + .5
      const rects = (sel: string) => [...document.querySelectorAll(sel)].flatMap((e) => { const r = document.createRange(); r.selectNodeContents(e); return [...r.getClientRects()] })
      // on a question only its own machine counts: its neighbours already stand partly behind the panel
      const machines = document.querySelector('.factory[data-mode="part"]') ? '.room [data-on] .line' : '.room .line'
      const bad = [...document.querySelectorAll(`.top, .panel, .strip, .sign, .lswitch, ${machines}`)].filter((e) => on(e.getBoundingClientRect())).map((e) => e.getAttribute('class')!)
      if (rects('.hero h1, .hero p, .page > *, .doc h1, .toc').some(on)) bad.push('text')
      // nor do the signs run into the words once the factory has made room
      const words = rects('.hero h1, .hero p')
      for (const s of document.querySelectorAll('.sign')) { const b = s.getBoundingClientRect(); if (words.some((r) => b.left < r.right && b.right > r.left && b.top < r.bottom && b.bottom > r.top)) bad.push(`sign on words: ${s.textContent}`) }
      if (c.left < 0 || c.right > innerWidth || c.top < 0 || c.bottom > innerHeight) bad.push('outside the window')
      if (document.documentElement.scrollWidth > innerWidth) bad.push('page scrolls sideways')
      return bad
    }), u).toEqual([])
  }
  // once answered, the room it took is given back
  await page.goto('/plan/'); await say(page, 'No, thanks'); expect(await page.evaluate(() => document.documentElement.style.getPropertyValue('--ask'))).toBe('')
})

test('with the card up at 1100x600, every machine can still be reached at the fullest level', async ({ page, context }) => {
  await watch(context); await page.setViewportSize({ width: 1100, height: 600 }); await page.emulateMedia({ reducedMotion: 'reduce' }); await store(page, template(3))
  const bad: string[] = []
  const reach = (id: string) => page.evaluate((id) => { const b = document.querySelector(`[data-part="${id}"] .halo`)!.getBoundingClientRect()
    for (let i = 1; i < 14; i++) for (let j = 1; j < 14; j++) if (document.elementFromPoint(b.left + (b.width * i) / 14, b.top + (b.height * j) / 14)?.closest(`[data-part="${id}"]`)) return true; return false }, id)
  for (const r of ROOMS) { await page.goto(`/${r.id}/`); await expect(card(page)).toBeVisible(); await expect(page.locator('.room a').first()).toBeAttached(); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(200)
    for (const p of PARTS.filter((x) => x.room === r.id)) if (!await reach(p.id)) bad.push(`${r.id}: ${p.id}`)
  }
  // and beside an open question, the neighbours too
  await page.goto('/plan/validation-first/'); await expect(card(page)).toBeVisible(); await page.waitForTimeout(400)
  for (const id of ['spec', 'board']) if (!await reach(id)) bad.push(`question: ${id}`)
  expect(bad.length, bad.join(', ')).toBe(0)
})

test('the card works from the keyboard and traps nothing', async ({ page, context }) => {
  await watch(context); await store(page, template()); await page.goto('/output/'); await expect(card(page)).toBeVisible()
  const yesButton = card(page).getByRole('button', { name: 'Yes, count my visit' }), no = card(page).getByRole('button', { name: 'No, thanks' })
  await yesButton.focus(); await page.keyboard.press('Tab'); await expect(no).toBeFocused()
  expect(await no.evaluate((e) => getComputedStyle(e).outlineStyle)).toBe('solid')
  await page.keyboard.press('Tab'); expect(await page.evaluate(() => !!document.activeElement!.closest('.consent'))).toBe(false)
  const [a, b] = [await yesButton.boundingBox(), await no.boundingBox()]
  expect([Math.round(a!.width), a!.height]).toEqual([Math.round(b!.width), b!.height])
  await no.focus(); await page.keyboard.press('Enter'); await expect(card(page)).toHaveCount(0)
})

for (const scheme of ['light', 'dark'] as const) test(`accessible with the card and on the privacy page: ${scheme}`, async ({ page, context }) => {
  await watch(context); await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' }); await store(page, template())
  for (const u of ['/', '/plan/validation-first/', '/doc/', '/output/', '/privacy/']) {
    await page.goto(u); await page.waitForTimeout(400)
    const r = await new AxeBuilder({ page }).analyze()
    expect(r.violations.map((v) => `${u} ${v.id}: ${v.nodes.slice(0, 2).map((n) => n.html.slice(0, 130)).join(' | ')}`)).toEqual([])
  }
})

test('the Search Console tag is in the server HTML of every kind of page', async ({ request }) => {
  for (const u of ['/', '/plan/', '/plan/validation-first/', '/doc/', '/output/', '/start/', '/privacy/', '/guide/', '/guide/plan/', '/guide/plan/validation-first/', '/nothing-here/'])
    expect(await (await request.get(u)).text(), u).toContain('<meta name="google-site-verification" content="test-token"/>')
})

test('without the id there is no card, no script, no setting and no tag', async ({ page, context, request }) => {
  const out: string[] = []; page.on('request', (r) => { if (new URL(r.url()).hostname !== 'localhost') out.push(r.url()) })
  await store(page, { [KEY]: yes, ...template() })
  for (const u of ['/', '/plan/validation-first/', '/output/', '/privacy/']) {
    await page.goto(PLAIN_SITE + u); await page.waitForTimeout(300)
    await expect(page.locator('.consent, .choice'), u).toHaveCount(0); expect(await page.evaluate(() => 'gtag' in window), u).toBe(false)
  }
  await expect(page.locator('.lead')).toHaveText('This site does not use analytics.')
  expect(out).toEqual([]); expect(await context.cookies()).toEqual([])
  expect(await (await request.get(PLAIN_SITE + '/')).text()).not.toContain('google-site-verification')
})
