'use client'
import { levelChosen } from '@/lib/analytics'
import { LEVELS } from '@/lib/levels'
import { setLevel, useTemplate } from '@/lib/store'
/** Beginner, Intermediate, Advanced: the room fills up or empties while you look. */
export default function LevelSwitch() {
  const { level = 1 } = useTemplate()
  return <section aria-label="How deep"><div className="lswitch" role="group" aria-label="Level">{LEVELS.map((l) => <button key={l.id} aria-pressed={l.n === level} onClick={() => { levelChosen(l.n, level); setLevel(l.n) }}>{l.name}</button>)}</div></section>
}
