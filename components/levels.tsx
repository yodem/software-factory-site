'use client'
import Link from 'next/link'
import { useEffect, useRef } from 'react'
import { LEVELS, PARTS, partLevel, path } from '@/lib/levels'
import { getLevel, setLevel, useTemplate } from '@/lib/store'

/** The first thing a visitor meets: how deep to go. Closing it without a choice means Beginner. */
export default function Levels() {
  const { level } = useTemplate(), ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = ref.current; if (!d) return; const l = getLevel(); if (!l && !d.open) d.showModal(); if (l && d.open) d.close() }, [level])
  return <dialog ref={ref} className="levels" aria-labelledby="lv" onClose={() => { if (!level) setLevel(1) }}><div>
    <h2 id="lv">How deep do you want to go?</h2><p>Each level adds machines to every room. None go away. Every question asks how you want to work from now on.</p>
    <ul>{LEVELS.map((l) => <li key={l.id} data-n={l.n}><button onClick={() => setLevel(l.n)}>
      <svg viewBox="0 0 64 48" aria-hidden="true">{[1, 2, 3].map((k) => <path key={k} d={`M32 ${36 - k * 9}l24 9-24 9-24-9z`} className={k <= l.n ? 'on' : 'off'} />)}</svg>
      <b>{l.name}{l.n === 1 && <span className="tag">Start here</span>}</b><span className="small">{PARTS.filter((p) => partLevel(p) <= l.n).length} machines, {path(l.n).length} questions</span></button></li>)}</ul>
    <div className="ors"><p className="or">Rather just read? <Link href="/doc/">Open it all as one plain document</Link></p>
      <p className="or">Have a project already? <Link href="/start/">Let your agent fill in what you do today</Link></p></div>
  </div></dialog>
}
