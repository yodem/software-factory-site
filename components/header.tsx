'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { isFactory } from './analytics'
import { levelChosen, track } from '@/lib/analytics'
import { LEVELS, path as leaves, type Level } from '@/lib/levels'
import { setLevel, useTemplate } from '@/lib/store'
import { isDecided } from '@/lib/template'
import { setView, useView } from '@/lib/view'
import { useNight } from './factory'

export default function Header() {
  const { answers, level = 1 } = useTemplate(), night = useNight(), path = usePathname(), doc = useView() === 'doc' || path.startsWith('/doc/')
  const ids = leaves(level), n = ids.filter((id) => isDecided(answers[id])).length
  const flip = () => { const t = night ? 'light' : 'dark'; document.documentElement.dataset.theme = t; try { localStorage.setItem('theme', t) } catch { /* the choice lasts for this visit */ } }
  const off = /^\/(guide|output)\//.test(path) // elsewhere the level switch stands on the picture
  const cur = (p: string) => (path.startsWith(p) ? 'page' : undefined)
  return <header className="top">
    <Link href={doc ? '/doc/' : '/'} className="brand" aria-label="Software factory, home"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M3 28V13l8 5v-5l8 5V5h9v23z" fill="currentColor" /><rect x="11" y="21" width="7" height="7" className="spark" /></svg><span>Software factory</span></Link>
    {isFactory(path) && <Link href="/privacy/" className="privacy">Privacy</Link>}
    <nav aria-label="Site">{off && <label className="lvl"><span className="wide">Level</span> <select aria-label="Level" value={level} onChange={(e) => { const n = Number(e.target.value) as Level; levelChosen(n, level); setLevel(n) }}>{LEVELS.map((l) => <option key={l.n} value={l.n}>{l.name}</option>)}</select></label>}{doc ? <Link href="/" onClick={() => { track('view_changed', { view: 'factory' }); setView('factory') }}><span className="wide">See the factory</span><span className="slim">Factory</span></Link> : <Link href="/doc/" onClick={() => track('view_changed', { view: 'doc' })}><span className="wide">Read as a document</span><span className="slim">Document</span></Link>}
      <Link href="/output/" aria-current={cur('/output')} className="mine"><span className="wide">Your template</span><span className="slim">Template</span> <span className="count" aria-label={`${n} of ${ids.length} decisions made at this level`}>{n}/{ids.length}</span></Link>
      <button onClick={flip} className="flip" aria-label={night ? 'Switch to the day shift' : 'Switch to the night shift'}><svg viewBox="0 0 24 24" aria-hidden="true">{night ? <><circle cx="12" cy="12" r="4.500" fill="currentColor" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></> : <path d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z" fill="currentColor" />}</svg></button>
    </nav>
  </header>
}
