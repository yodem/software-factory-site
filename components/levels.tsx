'use client'
import Link from 'next/link'
import { useEffect, useRef } from 'react'
import { levelChosen, track } from '@/lib/analytics'
import { LEVELS, path, type Level } from '@/lib/levels'
import { getLevel, setLevel, useTemplate } from '@/lib/store'

/** The first thing a visitor meets: how deep to go. Closing it without a choice means Beginner. */
export default function Levels() {
  const { level } = useTemplate(), ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = ref.current; if (!d) return; const l = getLevel(); if (!l && !d.open) d.showModal(); if (l && d.open) d.close() }, [level])
  return <dialog ref={ref} className="levels" aria-labelledby="lv" onClose={() => { if (!level) setLevel(1) }}><div>
    <h2 id="lv">How deep do you want to go?</h2><p>A software factory is how coding agents take a change from an idea to production. Answer a few questions about how you want to work from now on, and get a template your agent can set up.</p>
    <ul>{LEVELS.map((l) => <li key={l.id} data-n={l.n}><button onClick={() => { levelChosen(l.n); setLevel(l.n) }}>
      <svg viewBox="0 0 64 48" aria-hidden="true">{[1, 2, 3].map((k) => <path key={k} d={`M32 ${36 - k * 9}l24 9-24 9-24-9z`} className={k <= l.n ? 'on' : 'off'} />)}</svg>
      <b>{l.name}{l.n === 1 && <span className="tag">Start here</span>}</b><span className="small">{path(l.n).length} questions{l.n > 1 && `, ${path(l.n - 1 as Level).length} of them from ${LEVELS[l.n - 2].name}`}</span></button></li>)}</ul>
    <div className="ors"><p className="or">Rather just read? <Link href="/doc/" onClick={() => track('view_changed', { view: 'doc' })}>Open it all as one plain document</Link></p>
      <p className="or">Have a project already? <Link href="/start/">Let your agent fill in what you do today</Link></p></div>
  </div></dialog>
}
