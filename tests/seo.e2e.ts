// What a search engine, an answer engine and an agent get: the built pages as they are sent, read without running a script.
import fs from 'node:fs'
import { expect, test, type APIRequestContext, type Page } from '@playwright/test'
import { decisionById, decisions } from '../lib/content'
import { standardOf } from '../lib/standards'
import { ROOMS } from '../lib/rooms'
import { parseTemplate } from '../lib/template'
import { index } from '../lib/content'

test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop' && !info.title.startsWith('the words'), 'the files are the same on a phone'))

type Read = {
  path: string; title: string; h1: string; text: string; what: string; links: string[]; ld: any[]; rawLd: string[]
  meta: Record<string, string[]>; canonical: string[]; markdown: string[]
}
/** Every page of the sitemap, fetched as sent and parsed by the browser without running it. `site` is the address the build says it has. */
let cache: Promise<{ site: string; locs: string[]; sitemap: string; pages: Read[] }> | undefined
const read = (page: Page, request: APIRequestContext) => (cache ??= (async () => {
  const get = async (p: string) => { const r = await request.get(p); expect(r.status(), p).toBe(200); return r.text() }
  const site = /^Sitemap: (.+)\/sitemap\.xml$/m.exec(await get('/robots.txt'))![1]
  const sitemap = await get('/sitemap.xml'), locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])
  const html: [string, string][] = []
  for (let i = 0; i < locs.length; i += 16) html.push(...await Promise.all(locs.slice(i, i + 16).map(async (u) => { const path = u.slice(site.length); return [path, await get(path)] as [string, string] })))
  const pages = await page.evaluate((all) => all.map(([path, source]) => {
    const d = new DOMParser().parseFromString(source, 'text/html'), meta: Record<string, string[]> = {}
    for (const m of d.querySelectorAll('meta[name], meta[property]')) (meta[(m.getAttribute('name') ?? m.getAttribute('property'))!] ??= []).push(m.getAttribute('content') ?? '')
    const rawLd = [...d.querySelectorAll('script[type="application/ld+json"]')].map((s) => s.textContent!)
    const links = [...d.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')!)
    const canonical = [...d.querySelectorAll('link[rel="canonical"]')].map((l) => l.getAttribute('href')!)
    const markdown = [...d.querySelectorAll('link[rel="alternate"][type="text/markdown"]')].map((l) => l.getAttribute('href')!)
    d.querySelectorAll('script, style, template').forEach((x) => x.remove())
    const h1 = d.querySelector('h1'); h1?.querySelectorAll('button').forEach((b) => b.remove())
    // words of neighbouring elements must not run together
    const walk = d.createTreeWalker(d.body, NodeFilter.SHOW_TEXT), words: string[] = []
    while (walk.nextNode()) words.push(walk.currentNode.textContent!)
    return { path, title: d.title, h1: h1?.textContent?.trim() ?? '', text: words.join(' ').replace(/\s+/g, ' '), what: d.querySelector('.what')?.textContent ?? '', links, ld: rawLd.map((x) => JSON.parse(x)), rawLd, meta, canonical, markdown }
  }), html)
  return { site, locs, sitemap, pages }
})())

const parts = (p: string) => p.split('/').filter(Boolean)
const kind = (p: string) => { const [a, b, c] = parts(p); return !a ? 'home' : a === 'guide' ? (c ? 'guide-decision' : b ? 'guide-room' : 'guide') : ROOMS.some((r) => r.id === a) ? (b ? 'question' : 'room') : a }
const EVERY = ['/', '/start/', '/doc/', '/guide/', '/output/', '/privacy/', ...ROOMS.flatMap((r) => [`/${r.id}/`, `/guide/${r.id}/`]), ...decisions.flatMap((d) => [`/${d.room}/${d.slug}/`, `/guide/${d.room}/${d.slug}/`])]
const twice = (xs: string[]) => xs.filter((x, i) => xs.indexOf(x) !== i)
const local = (u: string, site: string) => { expect(u.startsWith(`${site}/`), `${u} is not under ${site}`).toBe(true); return u.slice(site.length) }

test('the sitemap holds every page, on the one public address, with no made-up dates', async ({ page, request }) => {
  const { site, locs, sitemap } = await read(page, request)
  expect(locs.map((u) => local(u, site)).sort()).toEqual([...EVERY].sort())
  if (process.env.BASE_URL?.startsWith('https:')) expect(site).toBe(new URL(process.env.BASE_URL).origin)
  // the content has one date for everything, so none is printed; dates that differ would be fine
  const dates = [...sitemap.matchAll(/<lastmod>([^<]+)/g)].map((m) => m[1])
  if (dates.length) expect(new Set(dates).size).toBeGreaterThan(1)
  if (!process.env.BASE_URL) {
    const built = (fs.readdirSync('out', { recursive: true }) as string[]).filter((f) => /(^|\/)index\.html$/.test(f) && !/^(404|_not-found)\//.test(f)).map((f) => `/${f.slice(0, -'index.html'.length)}`)
    expect(built.sort()).toEqual([...EVERY].sort())
  }
})

test('every title is 30 to 60 characters and unlike the others', async ({ page, request }) => {
  const { pages } = await read(page, request)
  expect(pages.filter((p) => p.title.length < 30 || p.title.length > 60).map((p) => `${p.title.length} ${p.path} ${p.title}`)).toEqual([])
  expect(twice(pages.map((p) => p.title))).toEqual([])
  for (const p of pages.filter((p) => kind(p.path) === 'guide-decision')) expect(p.title.startsWith(p.h1), `${p.path} ${p.title}`).toBe(true)
  for (const p of pages.filter((p) => kind(p.path) === 'question')) if (p.h1.length <= 60) expect(p.title.startsWith(p.h1), `${p.path} ${p.title}`).toBe(true); else expect(p.title, p.path).toContain('?')
})

test('every description is 70 to 160 characters, unlike the others, and ends as a sentence', async ({ page, request }) => {
  const { pages } = await read(page, request), all = pages.map((p) => ({ p: p.path, d: p.meta.description ?? [] }))
  expect(all.filter(({ d }) => d.length !== 1 || d[0].length < 70 || d[0].length > 160 || !/[.?!]["”’)]?$/.test(d[0])).map(({ p, d }) => `${p} ${d[0]?.length} ${d[0]}`)).toEqual([])
  expect(twice(all.map(({ d }) => d[0]))).toEqual([])
  expect(pages.filter((p) => /—|groundwork|foundation|localhost:(?!4173)|@\w+\.\w/i.test(`${p.title} ${p.meta.description?.[0]}`)).map((p) => p.path)).toEqual([])
})

test('every page names itself as canonical, once', async ({ page, request }) => {
  const { site, pages } = await read(page, request)
  expect(pages.filter((p) => p.canonical.length !== 1 || p.canonical[0] !== site + p.path).map((p) => `${p.path} ${p.canonical}`)).toEqual([])
})

test('every page has a share title, text, address and a 1200x630 picture that is served', async ({ page, request }) => {
  const { site, pages } = await read(page, request)
  for (const p of pages) {
    const m = (k: string) => p.meta[k]?.[0]
    expect([m('og:title'), m('og:description'), m('og:url'), m('og:image'), m('og:type'), m('twitter:card'), m('twitter:image')], p.path)
      .toEqual([p.title, p.meta.description?.[0], site + p.path, `${site}/og.png`, kind(p.path) === 'guide-decision' ? 'article' : 'website', 'summary_large_image', `${site}/og.png`])
  }
  const r = await request.get('/og.png'), png = await r.body()
  expect(r.status()).toBe(200); expect(png.subarray(1, 4).toString()).toBe('PNG')
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]); expect(png.length).toBeLessThan(400_000)
})

test('structured data: the site on home, the way down on the rest, an article only on a guide page', async ({ page, request }) => {
  const { site, locs, pages } = await read(page, request)
  for (const p of pages) {
    for (const raw of p.rawLd) expect(raw, p.path).not.toContain('<')
    const types = p.ld.map((x) => x['@type']).sort()
    expect(types, p.path).toEqual(p.path === '/' ? ['Organization', 'WebSite'] : kind(p.path) === 'guide-decision' ? ['Article', 'BreadcrumbList'] : ['BreadcrumbList'])
    expect(JSON.stringify(p.ld), p.path).not.toMatch(/FAQPage|Rating|Person|sameAs|author|date(Published|Modified)/)
    for (const x of p.ld) {
      expect(x['@context']).toBe('https://schema.org')
      if (x['@type'] === 'BreadcrumbList') {
        const l = x.itemListElement
        expect(l.length, p.path).toBeGreaterThanOrEqual(2)
        expect(l.map((i: any) => i.position), p.path).toEqual(l.map((_: any, i: number) => i + 1))
        expect(l.at(-1).item, p.path).toBe(site + p.path)
        for (const i of l) { expect(locs, p.path).toContain(i.item); expect(p.text, `${p.path}: ${i.name}`).toContain(i.name) }
      }
      if (x['@type'] === 'Article') { expect(x.headline, p.path).toBe(p.h1); expect(x.url).toBe(site + p.path); expect(p.text.replace(/\s/g, ''), p.path).toContain(x.description.replace(/[\s*`]/g, '')) }
      if (x['@type'] === 'WebSite') expect([x.name, x.url]).toEqual(['Software factory', `${site}/`])
      if (x['@type'] === 'Organization') {
        expect([x.name, x.url]).toEqual(['Software factory', `${site}/`])
        const r = await request.get(local(x.logo, site)), png = await r.body()
        expect(r.status()).toBe(200); expect(Math.min(png.readUInt32BE(16), png.readUInt32BE(20))).toBeGreaterThanOrEqual(112)
      }
    }
  }
})

test('the standards written for this site are in the agent files too', async ({ request }) => {
  const full = await (await request.get('/llms-full.txt')).text()
  for (const id of ['intake.raw-idea', 'intake.goals', 'review.lens-library']) {
    const first = standardOf(decisionById.get(id)!).starter.split('\n').slice(0, 2).join('\n'), file = await (await request.get(`/agents/${id}.md`)).text()
    expect(file, id).toContain(first); expect(full, id).toContain(first)
  }
})

test('home and the document say what a software factory is, in two short sentences', async ({ page, request }) => {
  const { pages } = await read(page, request)
  const [home, doc] = ['/', '/doc/'].map((u) => pages.find((p) => p.path === u)!)
  expect(home.what).toBe(doc.what)
  const sentences = home.what.match(/[^.]+\./g) ?? []
  expect(sentences).toHaveLength(2); expect(sentences[0]).toMatch(/^A software factory is /)
  for (const s of sentences) expect(s.trim().split(/\s+/).length, s).toBeLessThanOrEqual(25)
})

test('the words are seen on home and cover no sign, at every size', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => localStorage.setItem('factory-template', JSON.stringify({ answers: {}, extra: '', level: 1 })))
  const phone = page.viewportSize()!.width <= 800
  for (const [width, height] of phone ? [[page.viewportSize()!.width, page.viewportSize()!.height], [375, 667]] : [[1100, 600], [1280, 720], [1440, 900]]) {
    await page.setViewportSize({ width, height }); await page.goto('/'); await expect(page.locator('.sign').first()).toBeVisible(); await page.evaluate(() => document.fonts.ready)
    await expect(page.locator('.hero .what')).toBeVisible()
    const on = await page.evaluate(() => {
      const words = [...document.querySelectorAll('.hero h1, .hero p')].flatMap((x) => { const r = document.createRange(); r.selectNodeContents(x); return [...r.getClientRects()] })
      return [...document.querySelectorAll('.sign, .lswitch, .strip')].filter((s) => { const c = s.getBoundingClientRect(); return words.some((r) => c.left < r.right && c.right > r.left && c.top < r.bottom && c.bottom > r.top) }).map((s) => s.textContent)
    })
    expect(on, `${width}x${height}`).toEqual([])
  }
  await page.goto('/doc/'); await expect(page.locator('.doc .what')).toBeVisible()
})

const OWN: Record<string, string> = { '/': 'home', '/start/': 'start', '/guide/': 'guide' }
const agentFiles = async (request: APIRequestContext) => {
  const txt = await (await request.get('/llms.txt')).text()
  return { txt, files: [...new Set([...txt.matchAll(/\/agents\/([\w.-]+)\.md/g)].map((m) => m[1]))] }
}

test('a page links a Markdown copy only when it has one, and the copy is there', async ({ page, request }) => {
  const { site, pages } = await read(page, request), seen = new Map<string, string>()
  for (const p of pages) {
    const [a, b, c] = parts(p.path), k = kind(p.path)
    const want = k === 'question' ? `${p.path.slice(1)}` : ''
    const d = decisions.find((x) => (want ? x.room === a && x.slug === b : k === 'guide-decision' && x.room === b && x.slug === c))
    const file = d ? `/agents/${d.id}.md` : k === 'room' ? `/agents/${a}.md` : k === 'guide-room' ? `/agents/${b}.md` : OWN[p.path] ? `/agents/${OWN[p.path]}.md` : ''
    // the document and the template have none: one says it in other words, the other is yours alone
    expect(p.markdown, p.path).toEqual(file ? [site + file] : [])
    if (file) seen.set(file, '')
  }
  for (const f of seen.keys()) { const r = await request.get(f); expect(r.status(), f).toBe(200); expect((await r.text()).startsWith('# '), f).toBe(true) }
})

test('each Markdown copy names its page, in its first lines and in a canonical header', async ({ page, request }) => {
  const { site } = await read(page, request), { files } = await agentFiles(request)
  expect(files.length).toBeGreaterThan(decisions.length)
  const rules = (JSON.parse(fs.readFileSync('vercel.json', 'utf8')).headers ?? []) as { source: string; headers: { key: string; value: string }[] }[]
  for (const f of [...files, ...Object.values(OWN)]) {
    const d = decisions.find((x) => x.id === f), r = ROOMS.find((x) => x.id === f)
    const path = d ? `/guide/${d.room}/${d.slug}/` : r ? `/guide/${r.id}/` : Object.keys(OWN).find((p) => OWN[p] === f) ?? '/guide/'
    const res = await request.get(`/agents/${f}.md`)
    expect((await res.text()).split('\n').slice(0, 14), f).toContain(`page: ${site}${path}`)
    const hits = rules.flatMap((rule) => { const m = new RegExp(`^${rule.source.replace(/\./g, '\\.').replace(':slug', '([^/.]+)')}$`).exec(`/agents/${f}.md`); return m ? rule.headers.map((h) => h.value.replace(':slug', m[1] ?? '')) : [] })
    expect(hits, f).toHaveLength(1)
    const [, url] = /^<([^>]+)>; rel="canonical"$/.exec(hits[0])!
    expect(new URL(url).pathname, f).toBe(path)
    if (process.env.BASE_URL?.startsWith('https:')) expect(res.headers().link, f).toBe(`<${site}${path}>; rel="canonical"`)
  }
})

test('an agent can use the whole guide without a browser', async ({ request }) => {
  const { txt } = await agentFiles(request)
  expect(txt).toContain('## How an agent uses this site')
  for (const s of ['/agents/options.md', 'factory/template.md', '/llms-full.txt']) expect(txt).toContain(s)
  // the example it shows is a template the site can load
  const got = parseTemplate(/```\n([\s\S]+?)```/.exec(txt)![1], index)
  expect([got.found, got.warnings]).toEqual([1, []])
  const full = await (await request.get('/llms-full.txt')).text()
  for (const d of decisions) { expect(full).toContain(`id: ${d.id}\n`); expect(full).toContain(d.explanation) }
})

test('robots.txt lets everyone in', async ({ request }) => {
  const t = await (await request.get('/robots.txt')).text()
  expect(t.match(/^User-agent: .*$/gm)).toEqual(['User-agent: *']); expect(t).toContain('Allow: /'); expect(t).not.toContain('Disallow')
})

test('every page in the sitemap is reached from home by plain links', async ({ page, request }) => {
  const { pages } = await read(page, request), by = new Map(pages.map((p) => [p.path, p]))
  const seen = new Set(['/']), queue = ['/']
  for (const at of queue) for (const href of by.get(at)?.links ?? []) { const p = href.split(/[?#]/)[0]; if (by.has(p) && !seen.has(p)) { seen.add(p); queue.push(p) } }
  expect([...by.keys()].filter((p) => !seen.has(p))).toEqual([])
})
