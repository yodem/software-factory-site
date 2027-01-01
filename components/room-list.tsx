'use client'
import Link from 'next/link'
import { levelChosen } from '@/lib/analytics'
import { LEVELS, leavesOf, partLevel, partsOf, type Level } from '@/lib/levels'
import { setLevel, useTemplate } from '@/lib/store'
import { isDecided } from '@/lib/template'
import { hrefOf } from '@/lib/href'
/** The machines of one room, by name. */
export default function RoomList({ room }: { room: string }) {
  const { answers, level = 1 } = useTemplate(), parts = partsOf(room, level), up = level < 3 ? (level + 1) as Level : null
  const more = up ? partsOf(room, up).filter((p) => partLevel(p) > level).length : 0
  return <><ul className="machines">{parts.map((p) => { const l = leavesOf(p, level), n = l.filter((id) => isDecided(answers[id])).length; return <li key={p.id}><Link href={hrefOf(p, level, answers)}><b>{p.name}</b><span className="small">{p.does}</span><span className="tally" aria-label={`${n} of ${l.length} decided`}>{n === l.length ? '✓' : `${n}/${l.length}`}</span></Link></li> })}</ul>
    {up && more > 0 && <button className="btn2" onClick={() => { levelChosen(up, level); setLevel(up) }}>Show {more} more from {LEVELS[up - 1].name}</button>}</>
}
