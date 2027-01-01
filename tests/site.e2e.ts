import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { decisionById, decisions } from '../lib/content'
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
test('little text until you ask: at most 80 words on a question, more on demand', async ({ page }) => {
  await start(page, 1)
  for (const id of path(1)) { const [, slug] = id.split('.'), room = ROOMS.find((r) => r.topics.includes(id.split('.')[0]))!.id
    await page.goto(`/${room}/${slug}/`); const words = (await page.locator('.scrolls').innerText()).split(/\s+/).length; expect(words, id).toBeLessThanOrEqual(80) }
  const before = (await page.locator('.scrolls').innerText()).length
  await page.locator('.moreb').first().click(); expect((await page.locator('.detail').innerText()).length).toBeGreaterThan(150)
})
test('every station has a sign and a text; every machine in every room has its own outline, at each level', async ({ page }) => {
  test.skip(!wide(page)); test.setTimeout(120_000); await page.emulateMedia({ reducedMotion: 'reduce' }); await start(page, 1)
  await page.goto('/'); await settled(page); await expect(page.locator('.sign')).toHaveCount(8); await expect(page.locator('.plant a')).toHaveCount(8)
  for (const r of ROOMS.filter((x) => x.n)) { await page.locator(`.sign[href="/${r.id}/"]`).hover(); await expect(page.locator('.tip b')).toHaveText(r.name) }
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
test('the hover card keeps off the title, for every sign and outline', async ({ page }) => {
  test.skip(!wide(page), 'a phone shows no hover card'); test.setTimeout(120_000); await page.emulateMedia({ reducedMotion: 'reduce' }); await page.route(/\.mp4$/, (r) => r.abort()); await start(page, 1)
  const bad: string[] = []
  for (const [width, height] of [[1100, 600], [1280, 720], [1440, 900]]) {
    await page.setViewportSize({ width, height }); await page.goto('/'); await settled(page); await expect(page.locator('.sign').first()).toBeVisible(); await page.evaluate(() => document.fonts.ready)
    for (const r of ROOMS.filter((x) => x.n)) for (const what of [`.sign[href="/${r.id}/"]`, `.plant a[data-room="${r.id}"]`]) {
      await page.mouse.move(width / 2, 4); await expect(page.locator('.tip')).toHaveCount(0)
      const at = await page.evaluate((sel) => { const el = document.querySelector(sel)!, b = el.getBoundingClientRect() // a point where the mouse really meets it
        for (let i = 1; i < 14; i++) for (let j = 1; j < 14; j++) { const x = b.left + (b.width * i) / 14, y = b.top + (b.height * j) / 14; if (document.elementFromPoint(x, y)?.closest(sel)) return [x, y] } return null }, what)
      expect(at, `${width}x${height} ${what} cannot be reached`).not.toBeNull()
      await page.mouse.move(at![0], at![1]); await expect(page.locator('.tip b')).toHaveText(r.name)
      const wrong = await page.evaluate(() => {
        const c = document.querySelector('.tip')!.getBoundingClientRect(), out: string[] = []
        for (const e of document.querySelectorAll('.hero h1, .hero p')) { const range = document.createRange(); range.selectNodeContents(e)
          if ([...range.getClientRects()].some((t) => c.left < t.right && c.right > t.left && c.top < t.bottom && c.bottom > t.top)) out.push(`lies on “${e.textContent!.slice(0, 30)}”`) }
        if (c.left < 0 || c.top < 0 || c.right > innerWidth || c.bottom > innerHeight) out.push('leaves the window')
        return out
      })
      bad.push(...wrong.map((w) => `${width}x${height} ${what}: ${w}`))
    }
  }
  expect(bad).toEqual([])
})
test('in every room the hover card keeps off the level switch, the card and the window’s edge', async ({ page }) => {
  test.skip(!wide(page), 'a phone shows no hover card'); test.setTimeout(120_000); await page.emulateMedia({ reducedMotion: 'reduce' }); await page.route(/\.(mp4|webp)$/, (r) => r.abort()); await start(page, 3)
  const bad: string[] = []
  for (const [width, height] of [[1100, 600], [1440, 900]]) {
    await page.setViewportSize({ width, height })
    for (const r of ROOMS) { await page.goto(`/${r.id}/`); await expect(page.locator('.room a').first()).toBeAttached(); await page.evaluate(() => document.fonts.ready)
      for (const p of PARTS.filter((x) => x.room === r.id)) { const where = `${width}x${height} ${p.id}`
        await page.mouse.move(width - 2, 2); await expect(page.locator('.tip')).toHaveCount(0)
        const at = await page.evaluate((id) => { const b = document.querySelector(`[data-part="${id}"] .halo`)!.getBoundingClientRect()
          for (let i = 1; i < 14; i++) for (let j = 1; j < 14; j++) { const x = b.left + (b.width * i) / 14, y = b.top + (b.height * j) / 14; if (document.elementFromPoint(x, y)?.closest(`[data-part="${id}"]`)) return [x, y] } return null }, p.id)
        if (!at) { bad.push(`${where}: cannot be reached`); continue }
        await page.mouse.move(at[0], at[1]); await expect(page.locator('.tip b')).toHaveText(p.name)
        bad.push(...(await page.evaluate(() => { const c = document.querySelector('.tip')!.getBoundingClientRect(), on = (sel: string) => { const b = document.querySelector(sel)!.getBoundingClientRect(); return c.left < b.right && c.right > b.left && c.top < b.bottom && c.bottom > b.top }
          return [on('.lswitch') && 'lies on the level switch', on('.panel') && 'lies on the card', (c.left < 0 || c.top < document.querySelector('.stage')!.getBoundingClientRect().top || c.right > innerWidth || c.bottom > innerHeight) && 'leaves the window'].filter(Boolean) })).map((w) => `${where}: ${w}`))
      }
    }
  }
  expect(bad).toEqual([])
})
for (const [width, height] of [[801, 600], [1100, 600], [1280, 720], [1440, 900], [1920, 1080]]) test(`a room’s picture fills the stage, cuts no machine on the left and stays put between levels at ${width}x${height}`, async ({ page }) => {
  test.skip(!wide(page), 'on a phone the picture is a band over the card'); test.setTimeout(90_000); await page.setViewportSize({ width, height })
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.route(/\.(mp4|webp)$/, (r) => r.abort()); await start(page, 1)
  const bad: string[] = [], placed = new Map<string, string>()
  const look = async (url: string, level: number) => {
    await page.goto(url); await expect(page.locator('.room a').first()).toBeAttached(); await page.locator('.panel[data-size]').waitFor(); await page.evaluate(() => document.fonts.ready)
    const got = await page.evaluate(() => new Promise<{ gap: boolean; left: number; at: string }>((done) => requestAnimationFrame(() => requestAnimationFrame(() => {
      const s = document.querySelector('.stage')!.getBoundingClientRect(), e = document.querySelector<HTMLElement>('.picture.room')!, b = e.getBoundingClientRect()
      done({ gap: b.left > s.left + .5 || b.top > s.top + .5 || b.right < s.right - .5 || b.bottom < s.bottom - .5, left: Math.min(...[...document.querySelectorAll('.room .line')].map((x) => x.getBoundingClientRect().left)) - s.left, at: e.style.transform }) }))))
    if (got.gap) bad.push(`${url} level ${level}: the picture does not fill the stage`)
    return got
  }
  for (const level of [1, 2, 3]) {
    await page.evaluate((v) => localStorage.setItem('factory-template', JSON.stringify({ answers: {}, extra: '', level: v })), level).catch(() => { /* no page yet: level 1 is set */ })
    for (const r of ROOMS) { const got = await look(`/${r.id}/`, level)
      if (got.left < 8) bad.push(`/${r.id}/ level ${level}: the leftmost machine is ${Math.round(got.left)}px from the left edge`)
      if (placed.has(r.id) && placed.get(r.id) !== got.at) bad.push(`/${r.id}/ level ${level}: the room moved`)
      placed.set(r.id, got.at)
    }
  }
  for (const r of ROOMS) { const d = decisions.filter((x) => x.room === r.id).at(-1)!; await look(`/${d.room}/${d.slug}/`, 3) }
  expect(bad).toEqual([])
})
test('an answer saved before Setup left the line still loads, counts and shows on its card', async ({ page }) => {
  // as the browser of an earlier visitor holds it: these ids and option names are those of that time
  const old = { answers: { 'intake.ticket-template': { picks: ['Problem / Idea / Direction'] }, 'spec.validation-first': { picks: ['Unit tests as gate'] }, 'context.map-file': { picks: ['Short index map pointing to docs'], note: 'as we had it' } }, extra: '', level: 1 }
  const bad = watch(page); await page.addInitScript((v) => { if (!localStorage.getItem('factory-template')) localStorage.setItem('factory-template', v) }, JSON.stringify(old))
  for (const [id, { picks }] of Object.entries(old.answers)) { const d = decisionById.get(id)!
    await page.goto(`/${d.room}/${d.slug}/`); await expect(page.locator('.options > li[data-on]')).toHaveCount(1); await expect(page.locator('.options > li').nth(d.options.findIndex((o) => o.name === picks[0]))).toHaveAttribute('data-on', 'true') }
  await page.goto('/output/'); await expect(page.locator('.count')).toHaveText(`3/${path(1).length}`)
  const prompt = await page.locator('#prompt').inputValue(); for (const { picks } of Object.values(old.answers)) expect(prompt).toContain(`- choice: ${picks[0]}`)
  expect(bad).toEqual([])
})
test('the stations stand in the order of the work, from left to right, and a line joins them', async ({ page }) => {
  test.skip(!wide(page)); await page.emulateMedia({ reducedMotion: 'reduce' }); await start(page, 1); await page.goto('/'); await settled(page)
  const line = ROOMS.filter((r) => r.n), at: number[] = []
  for (const r of line) { const b = (await page.locator(`.sign[href="/${r.id}/"]`).boundingBox())!; at.push(b.x + b.width / 2) }
  expect(at).toEqual([...at].sort((a, b) => a - b)); const y = async (id: string) => (await page.locator(`.sign[href="/${id}/"]`).boundingBox())!.y; expect(await y('learn'), 'Learn is upstairs').toBeLessThan(await y('ship') - 40); await expect(page.locator('[href="/groundwork/"].sign, .plant [data-room="groundwork"]')).toHaveCount(0)
  const d = (await page.locator('.route path').getAttribute('d'))!; expect(d.match(/C/g)).toHaveLength(7)
})
test('Setup stands apart, first in the strip, with no number in any list', async ({ page }) => {
  await start(page, 1); const bad = watch(page); await page.goto('/')
  const first = page.locator('.strip li').first(), link = first.getByRole('link'); await expect(link).toHaveText('Setup under every station'); await expect(first).toHaveClass('apart')
  await link.hover(); await link.focus(); await expect(page.locator('.tip')).toHaveCount(0); await page.keyboard.press('Enter'); await expect(page).toHaveURL(/\/groundwork\/$/)
  await expect(page.locator('.panel h1')).toHaveText('Setup')
  await page.goto('/'); if (wide(page)) await link.click(); else await link.tap(); await expect(page).toHaveURL(/\/groundwork\/$/)
  for (const p of ['/guide/', '/guide/groundwork/', '/doc/', '/output/']) { await page.goto(p); expect(await page.locator('body').innerText(), p).not.toMatch(/\d\.? +Setup/) }
  expect(await (await page.request.get('/agents/groundwork.md')).text()).toMatch(/^# Setup:/)
  expect(bad).toEqual([])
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
  await page.getByRole('link', { name: 'Change: How will you know an agent did not change the tests?' }).click(); await expect(page.getByRole('link', { name: 'Detail of: Single verify entry point' })).toBeVisible()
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
  for (const path of ['/', '/plan/', '/plan/validation-first/', '/spare/', '/output/', '/privacy/', '/guide/', '/guide/review/', '/guide/review/findings-as-data/']) {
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

for (const [w, h] of [[1440, 900], [1280, 720]]) for (const third of [0, 1, 2]) test(`the card never scrolls at ${w}x${h}, whatever is open (${third + 1} of 3)`, async ({ page }, info) => {
  test.skip(info.project.name === 'phone', 'on a phone the card is the page'); test.setTimeout(90_000)
  await page.setViewportSize({ width: w, height: h }); await page.emulateMedia({ reducedMotion: 'reduce' }); await page.route(/\.(webp|mp4)$/, (r) => r.abort())
  await page.addInitScript(() => localStorage.setItem('factory-template', JSON.stringify({ answers: {}, extra: '', level: 3 })))
  const urls = [...ROOMS.map((r) => `/${r.id}/`), ...decisions.map((d) => `/${d.room}/${d.slug}/`)].filter((_, i) => i % 3 === third), bad: string[] = []
  for (const u of urls) {
    await page.goto(u); await page.locator('.panel[data-size]').waitFor()
    bad.push(...await page.evaluate(async (at) => {
      const body = document.querySelector('.scrolls')!, out: string[] = [], frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
      const look = async (what: string) => { await frame(); const d = body.scrollHeight - body.clientHeight; if (d > 1) out.push(`${at} ${what}: ${d}px`); const edge = body.getBoundingClientRect().right; for (const e of body.querySelectorAll('li, p, button, .pc')) if (e.getBoundingClientRect().right > edge + 1) { out.push(`${at} ${what}: cut off at the side`); break } }
      await look('closed')
      for (const sel of ['.moreb', '.scrolls details > summary']) for (let i = 0; i < document.querySelectorAll(sel).length; i++) { const b = () => document.querySelectorAll<HTMLElement>(sel)[i]; b().click(); await look(`${sel} ${i}`); b().click(); await frame() }
      return out
    }, u))
  }
  expect(bad).toEqual([])
})

test('a selected button stays readable with the mouse on it', async ({ page }, info) => {
  test.skip(info.project.name === 'phone', 'no mouse')
  await page.goto('/plan/'); await page.keyboard.press('Escape')
  for (const sel of ['.lswitch [aria-pressed="true"]', '.strip [aria-current]']) {
    const b = page.locator(sel), look = () => b.evaluate((e) => getComputedStyle(e).backgroundColor)
    const rest = await look(); await b.hover(); await page.waitForTimeout(300); expect(await look(), sel).toBe(rest)
  }
})
