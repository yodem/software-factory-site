'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from 'react'
import { answer, current, GA_ID, initAnalytics, subscribe } from '@/lib/analytics'
import { ROOMS } from '@/lib/rooms'
import { useTemplate } from '@/lib/store'

const useChoice = () => useSyncExternalStore(subscribe, current, () => undefined)

/** The same two buttons everywhere: no is as easy and as plain as yes. */
const Answers = ({ now }: { now?: 'yes' | 'no' }) => <p className="row">
  <button className="btn2" aria-pressed={now && now === 'yes'} onClick={() => answer('yes')}>Yes, count my visit</button>
  <button className="btn2" aria-pressed={now && now === 'no'} onClick={() => answer('no')}>No, thanks</button></p>

/** The factory fills the window; every other page is read and scrolled. */
export const isFactory = (path: string) => { const at = path.split('/').filter(Boolean); return !at.length || (at.length <= 2 && ROOMS.some((r) => r.id === at[0])) }

/** The way to the privacy page at the end of a page that is read. In the factory it stands in the header, which has no room for it on a phone's guide pages. */
export function Foot() {
  const path = usePathname()
  return isFactory(path) ? null : <footer className="foot"><Link href="/privacy/">Privacy</Link></footer>
}

/** The question, asked once. On a reading page it stands in the page; in the factory, the factory makes room for it (globals.css). */
export default function Consent() {
  const path = usePathname(), at = path.split('/').filter(Boolean), choice = useChoice(), { level } = useTemplate(), ref = useRef<HTMLElement>(null)
  useEffect(initAnalytics, [])
  const factory = isFactory(path)
  // never over the opening question about the level, and not beside the setting itself
  const ask = !!GA_ID && choice === null && at[0] !== 'privacy' && (at.length > 0 || !!level)
  useLayoutEffect(() => {
    const e = ref.current
    if (!ask || !e) return
    const root = document.documentElement
    // the card beside the scene fits itself again when the window changes, so say that it did
    const room = new ResizeObserver(() => { root.style.setProperty('--ask', `${e.offsetHeight}px`); dispatchEvent(new Event('resize')) })
    room.observe(e)
    return () => { room.disconnect(); root.style.removeProperty('--ask'); dispatchEvent(new Event('resize')) }
  }, [ask, factory])
  if (!ask) return null
  return <section ref={ref} className="consent" data-over={factory ? (at.length ? 'room' : 'home') : undefined} aria-label="Counting visits">
    <p>May Google Analytics count your visit and the choices you make, not what you type? It shows what helps readers. You can change this on the <Link href="/privacy/">privacy page</Link>.</p>
    <Answers />
  </section>
}

/** The same choice on the privacy page, to change at any time. */
export function Setting() {
  const choice = useChoice()
  if (!GA_ID) return null
  return <div className="choice">
    <p role="status">{choice ? `Your choice: ${choice.answer === 'yes' ? 'yes, visits are counted' : 'no, nothing is counted'}. Made on ${choice.date.slice(0, 10)}.` : 'You have not chosen yet, so nothing is counted.'}</p>
    <Answers now={choice?.answer} />
  </div>
}
