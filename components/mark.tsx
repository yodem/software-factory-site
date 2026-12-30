'use client'
import { useTemplate } from '@/lib/store'
import { shortName } from '@/lib/short'
import { isDecided } from '@/lib/template'
/** Shows what you chose, next to a decision. */
export default function Mark({ id }: { id: string }) {
  const a = useTemplate().answers[id]
  if (!isDecided(a)) return null
  return <span className="mark">✓ {a.skipped ? 'Skipped' : [...a.picks.map((p) => shortName(id, p)), a.own?.split('\n')[0]].filter(Boolean).join(' + ')}</span>
}
