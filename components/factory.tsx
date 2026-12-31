'use client'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { partByLeaf, partsOf, leavesOf } from '@/lib/levels'
import { LISTED, ROOMS } from '@/lib/rooms'
import { useTemplate } from '@/lib/store'
import { isDecided } from '@/lib/template'
import LevelSwitch from './level-switch'
import Levels from './levels'
import { useCovered } from './panel'

const Stage = dynamic(() => import('./stage'), { ssr: false, loading: () => <div className="stage" /> })

const media = (q: string) => (f: () => void) => { const m = window.matchMedia(q); m.addEventListener('change', f); return () => m.removeEventListener('change', f) }
const useMedia = (q: string) => useSyncExternalStore(media(q), () => window.matchMedia(q).matches, () => false)
const attrs = (f: () => void) => { const o = new MutationObserver(f); o.observe(document.documentElement, { attributeFilter: ['data-theme'] }); return () => o.disconnect() }
export const useNight = () => {
  const os = useMedia('(prefers-color-scheme: dark)')
  const set = useSyncExternalStore(attrs, () => document.documentElement.dataset.theme ?? '', () => '')
  return set ? set === 'dark' : os
}

/** The factory, and the strip under it: Setup, set apart, then the eight stations. The strip is plain links, so it also works without scripts. */
export default function Factory() {
  const at = usePathname().split('/').filter(Boolean)
  const { answers, level: chosen } = useTemplate()
  const narrow = useMedia('(max-width: 800px)'), calm = useMedia('(prefers-reduced-motion: reduce)')
  const [hot, setHot] = useState<string | null>(null), covered = useCovered()
  const room = ROOMS.find((r) => r.id === at[0]) ?? null, off = at.length > 2 || (at.length > 0 && !room)
  useEffect(() => { setHot(null) }, [at.join('/')])
  if (off) return null
  const part = at[1] ? partByLeaf.get(leafOf(room!.id, at[1]))?.id ?? null : null
  const level = chosen ?? (room ? 1 : 3), level1 = chosen ?? 1 // before a choice, the full plant stands behind the cards
  // a machine opened by its address may belong to a higher level than yours: show it anyway
  const need = part ? ([1, 2, 3] as const).find((l) => partsOf(room!.id, l).some((p) => p.id === part))! : 1
  return <div className="factory" data-mode={part ? 'part' : room ? 'room' : 'home'}>
    <Stage level={Math.max(level, need) as 1 | 2 | 3} answers={answers} room={room?.id ?? null} part={part} hot={hot} setHot={setHot} covered={room && !narrow ? covered : 0} calm={calm} narrow={narrow} />
    <nav aria-label="Rooms" className="strip"><ol>{LISTED.map((r) => { const l = partsOf(r.id, level1).flatMap((p) => leavesOf(p, level1)), n = l.filter((id) => isDecided(answers[id])).length; return <li key={r.id} className={r.n ? undefined : 'apart'}>
      <Link href={`/${r.id}/`} aria-current={room?.id === r.id ? 'page' : undefined} data-hot={hot === r.id || undefined} data-done={n === l.length || undefined}
        onPointerEnter={() => setHot(r.id)} onPointerLeave={() => setHot(null)} onFocus={() => setHot(r.id)} onBlur={() => setHot(null)}>{(n === l.length || r.n) && <span className="n">{n === l.length ? '✓' : r.n}</span>} {r.name}{!r.n && <> <span className="under">under every station</span></>}</Link></li> })}</ol><Link className="privacy" href="/privacy/">Privacy</Link></nav>
    <LevelSwitch />
    {!room && <Levels />}
  </div>
}
const leafOf = (room: string, slug: string) => [...partByLeaf.keys()].find((id) => id.split('.')[1] === slug && partByLeaf.get(id)!.room === room) ?? ''
