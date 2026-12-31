// Google Analytics 4, only after a yes. Without NEXT_PUBLIC_GA_ID there is no card, no script and no setting.
// No page_view is ever sent by hand: GA's enhanced measurement counts the page changes inside the site.
import { levelId, type Level } from './levels.ts'

const id = process.env.NEXT_PUBLIC_GA_ID ?? ''
export const GA_ID = /^G-[A-Z0-9]{4,16}$/.test(id) ? id : ''
export const CONSENT_KEY = 'analytics-consent', INTERNAL_KEY = 'ga-internal'
/** Raise this when the words of the question or of the privacy page change what a yes means: everyone is asked again. */
export const TEXT_VERSION = 1

/** Every event the site sends, and what goes with it. Names from the guide only: never a word the visitor typed. */
export type Events = {
  level_chosen: { level: string }
  option_picked: { question_id: string; option_name: string; level: string }
  question_left_out: { question_id: string; level: string }
  template_copied: { level: string }
  template_downloaded: { level: string }
  start_prompt_copied: { level: string }
  view_changed: { view: 'factory' | 'doc' }
}

export type Choice = { answer: 'yes' | 'no'; version: number; date: string }
type Gtag = Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void; [off: `ga-disable-${string}`]: boolean }
const w = () => window as unknown as Gtag
/** `undefined` until the browser has been asked. */
let choice: Choice | null | undefined
const subs = new Set<() => void>()

function read(): Choice | null {
  try {
    const v = JSON.parse(localStorage.getItem(CONSENT_KEY) ?? 'null')
    return v && v.version === TEXT_VERSION && (v.answer === 'yes' || v.answer === 'no') && typeof v.date === 'string' && !Number.isNaN(Date.parse(v.date)) ? v : null
  } catch { return null }
}
const internal = () => { try { return localStorage.getItem(INTERNAL_KEY) === '1' } catch { return false } }

/** Runs only after a yes: everything that has to do with advertising stays denied. */
function start() {
  const g = w()
  g[`ga-disable-${GA_ID}`] = false
  if (g.gtag) return g.gtag('consent', 'update', { analytics_storage: 'granted' })
  const layer = (g.dataLayer ??= [])
  // gtag.js reads the `arguments` object itself, not an array
  g.gtag = function () { layer.push(arguments) }
  g.gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied' })
  g.gtag('consent', 'update', { analytics_storage: 'granted' })
  g.gtag('js', new Date())
  if (internal()) g.gtag('set', { traffic_type: 'internal' })
  g.gtag('config', GA_ID, { allow_google_signals: false, allow_ad_personalization_signals: false })
  document.head.appendChild(Object.assign(document.createElement('script'), { async: true, src: `https://www.googletagmanager.com/gtag/js?id=${GA_ID}` }))
}

/** Stops sending at once, and removes the cookies on this host and every domain above it. */
function stop() {
  const g = w()
  g[`ga-disable-${GA_ID}`] = true
  g.gtag?.('consent', 'update', { analytics_storage: 'denied' })
  const parts = location.hostname.split('.'), domains = ['', ...parts.slice(0, -1).map((_, i) => `;domain=${parts.slice(i).join('.')}`)]
  for (const name of document.cookie.split(';').map((c) => c.split('=')[0].trim()).filter((n) => /^_ga(_|$)/.test(n)))
    for (const d of domains) document.cookie = `${name}=;max-age=0;path=/${d}`
}

function apply(next: Choice | null) {
  choice = next
  if (next?.answer === 'yes') start(); else stop()
  subs.forEach((f) => f())
}

export function answer(a: Choice['answer']) {
  const next: Choice = { answer: a, version: TEXT_VERSION, date: new Date().toISOString() }
  try { localStorage.setItem(CONSENT_KEY, JSON.stringify(next)) } catch { /* the answer lasts for this visit */ }
  apply(next)
}

/** Once per page load. `?ga_internal=1` marks the owner's own browser, `=0` takes the mark away. */
export function initAnalytics() {
  if (!GA_ID || choice !== undefined) return
  const url = new URL(location.href), mark = url.searchParams.get('ga_internal')
  if (mark === '1' || mark === '0') {
    try { if (mark === '1') localStorage.setItem(INTERNAL_KEY, '1'); else localStorage.removeItem(INTERNAL_KEY) } catch { /* storage is blocked */ }
    url.searchParams.delete('ga_internal'); history.replaceState(history.state, '', url)
  }
  // another tab changed the answer, or cleared the storage
  window.addEventListener('storage', (e) => { if (e.key === CONSENT_KEY || e.key === null) apply(read()) })
  apply(read())
}

export const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
export const current = () => choice

/** Sends nothing without a yes in this page. */
export function track<K extends keyof Events>(name: K, params: Events[K]) {
  if (typeof window === 'undefined' || !GA_ID || choice?.answer !== 'yes') return
  w().gtag?.('event', name, params)
}
export const levelChosen = (n: Level, was?: Level) => { if (n !== was) track('level_chosen', { level: levelId(n) }) }
