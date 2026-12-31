'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { hrefOf } from '@/lib/href'
import { leavesOf, PARTS, type Level } from '@/lib/levels'
import { ROOMS } from '@/lib/rooms'
import scenes from '@/lib/scenes.json'
import { isDecided } from '@/lib/template'
import type { Answer } from '@/lib/types'

type Spot = { d: string; b: number[] }
type Shapes = Record<string, Spot>
const S = scenes as unknown as { w: number; h: number; rw: number; rh: number; home: Shapes; rooms: Record<string, Shapes>; who: Record<string, string>; loops: number[]; roomLoops: string[] }
const byId = new Map(PARTS.map((p) => [p.id, p]))
const clamp = (v: number, a: number, b: number) => (a > b ? (a + b) / 2 : Math.min(b, Math.max(a, v)))
/** In a room, the machines stand in the left part of the picture; the rest is wall, for the card to lie on. The same at every level, so nothing moves. */
const busyOf = (room: string) => Math.max(...Object.values(S.rooms[`${room}-3`]).map((s) => s.b[0] + s.b[2])) + 40
const leftOf = (room: string) => Math.min(...Object.values(S.rooms[`${room}-3`]).map((s) => s.b[0]))
type View = { k: number; x: number; y: number }
const css = (v: View) => ({ transform: `translate(${v.x}px, ${v.y}px) scale(${v.k})` })

/** The stations of the line. Setup has no sign and no outline in the plant. */
const LINE = ROOMS.filter((r) => r.n)
/** Where a station's sign hangs, in the picture: under its floor. Upstairs is one floor for all. */
const UPSTAIRS = 855
const signOf = (id: string) => { const b = S.home[id].b; return [b[0] + b[2] / 2, b[1] < 750 ? UPSTAIRS : b[1] + b[3] + 3] }
/** The way work takes, from sign to sign. */
const routeOf = (v: View) => LINE.map((r, i, all) => { const p = (id: string) => { const [x, y] = signOf(id); return [v.x + x * v.k, v.y + y * v.k + 15] }, [x, y] = p(r.id); if (!i) return `M${x} ${y}`; const [a, c] = p(all[i - 1].id), m = (a + x) / 2; return `C${m} ${c} ${m} ${y} ${x} ${y}` }).join('')

/** The plant at dusk. A station zooms in and becomes its room; in the room every machine has its own outline. */
export default function Stage({ level, answers, room, part, hot, setHot, covered, calm, narrow }: {
  level: Level; answers: Record<string, Answer>; room: string | null; part: string | null; hot: string | null; setHot: (r: string | null) => void
  covered: number; calm: boolean; narrow: boolean
}) {
  const router = useRouter(), box = useRef<HTMLDivElement>(null), film = useRef<HTMLVideoElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 }), [over, setOver] = useState<string | null>(null), [pan, setPan] = useState(0), [drag, setDrag] = useState(false)
  useLayoutEffect(() => { const e = box.current!, o = new ResizeObserver(() => setSize({ w: e.clientWidth, h: e.clientHeight })); o.observe(e); return () => o.disconnect() }, [])
  useEffect(() => { setOver(null) }, [room, part])
  const { w, h } = size, parts = room ? S.rooms[`${room}-${level}`] ?? {} : {}

  // the plant fills the screen; on a phone it is wider than the screen and can be pulled
  const k0 = Math.max(w / S.w, h / S.h), free = !room && S.w * k0 > w + 40
  const home: View = { k: k0, x: clamp((w - S.w * k0) / 2 + pan, w - S.w * k0, 0), y: h - S.h * k0 }
  const into = useMemo<View | null>(() => {
    if (!room || !w) return null
    const b = S.home[room].b, k = Math.min(room === 'groundwork' ? 2.4 * k0 : 9, (w * 1.05) / b[2])
    return { k, x: clamp(w / 2 - (b[0] + Math.min(b[2], 500) / 2) * k, w - S.w * k, 0), y: clamp(h / 2 - (b[1] + b[3] / 2) * k, h - S.h * k, 0) }
  }, [room, w, h, k0])
  const inside = useMemo<View>(() => {
    const busy = room ? busyOf(room) : 1, see = w - covered, k = Math.max(see / busy, h / S.rh, w / S.rw), b = part && parts[part]?.b
    // the whole room, placed by the window alone (the card at its narrowest), so nothing moves between levels: shifted left only as far as the machines need, and never so far that one is cut or the picture stops short of the right edge
    if (!b) { const beside = narrow ? w : w - Math.min(444, w * .4) - 16, q = Math.max(beside / busy, h / S.rh, w / S.rw)
      return { k: q, x: narrow ? Math.min(0, (w - busy * q) / 2) : Math.max(Math.min(0, beside - busy * q), w - S.rw * q, Math.min(0, room ? 16 - leftOf(room) * q : 0)), y: clamp((h - S.rh * q) * .55, h - S.rh * q, 0) } }
    const z = Math.min(k * 1.6, 1.15, (see * .72) / b[2])
    const q = Math.max(k, z); return { k: q, x: clamp(see / 2 - (b[0] + b[2] / 2) * q, w - S.rw * q, 0), y: clamp(h * .54 - (b[1] + b[3] / 2) * q, h - S.rh * q, 0) }
  }, [w, h, covered, part, parts, room, narrow])

  useEffect(() => { const v = film.current; if (!v) return; if (room || calm) v.pause(); else v.play().catch(() => { /* the still picture stays */ }) }, [room, calm, level])
  const from = useRef<{ x: number; p: number; id: number; moved: boolean } | null>(null)
  const suffix = narrow ? '-s' : '', cur = room ? inside : home
  const spots: Shapes = room ? parts : S.home
  const tb = over ? spots[over]?.b : null, tip = tb && over ? (room ? { name: byId.get(over)!.name, does: byId.get(over)!.does, n: leavesOf(byId.get(over)!, level).length } : (() => { const r = ROOMS.find((x) => x.id === over)!; return { name: r.name, does: r.question, n: 0 } })()) : null
  // the card never lies on the title or the line under it: it goes under its sign, or where there is no room for that, beside the words.
  // In a room it keeps off the panel and the window's edges, and where the level switch is in the way it goes under that.
  const card = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const e = card.current; if (!e) return
    if (room) {
      const s = box.current!.getBoundingClientRect(), right = Math.min(w, document.querySelector<HTMLElement>('.panel')?.offsetLeft ?? w) - 8
      let c = e.getBoundingClientRect()
      if (c.right > right || c.left < 8) { e.style.left = `${Math.max(8, Math.min(c.left, right - c.width)) + c.width / 2}px`; c = e.getBoundingClientRect() }
      const l = document.querySelector('.lswitch')!.getBoundingClientRect()
      if (c.top < s.top + 8 || (c.left < l.right + 8 && c.top < l.bottom + 8)) { e.dataset.below = ''; e.style.top = `${l.bottom + 8 - s.top}px` }
      return
    }
    const words = [...document.querySelectorAll('.hero h1, .hero p')].flatMap((x) => { const r = document.createRange(); r.selectNodeContents(x); return [...r.getClientRects()] })
    const c = e.getBoundingClientRect(), on = words.filter((r) => c.left < r.right && c.right > r.left && c.top < r.bottom && c.bottom > r.top)
    const sign = box.current!.querySelector(`.sign[href="/${over}/"]`)?.getBoundingClientRect(), s = box.current!.getBoundingClientRect()
    if (!on.length) return
    if (sign && sign.bottom + 8 + c.height <= s.bottom) { e.dataset.below = ''; e.style.top = `${sign.bottom + 8 - s.top}px` }
    else e.style.left = `${Math.min(Math.max(...on.map((r) => r.right)) - s.left + 12, w - c.width - 8) + c.width / 2}px`
  })
  const go = (href: string) => (e: React.MouseEvent) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); setOver(null); router.push(href) }
  const mark = (id: string, r: string) => ({
    onPointerEnter: (e: React.PointerEvent) => { if (e.pointerType === 'mouse') { setOver(id); setHot(r) } }, onPointerLeave: () => { setOver(null); setHot(null) },
    onFocus: (e: React.FocusEvent<Element>) => { if (e.currentTarget.matches(':focus-visible')) setOver(id) }, onBlur: () => setOver(null),
  })
  return <div ref={box} className="stage" data-in={room ?? undefined} data-focus={part ? 'part' : undefined} data-free={free || undefined}
    onPointerDown={(e) => { if (free && e.button === 0) from.current = { x: e.clientX, p: pan, id: e.pointerId, moved: false } }}
    onPointerMove={(e) => { const f = from.current; if (!f) return; if (!e.buttons) { from.current = null; setDrag(false); return } const d = e.clientX - f.x; if (!f.moved && Math.abs(d) < 6) return; if (!f.moved) { f.moved = true; box.current!.setPointerCapture(f.id); setDrag(true) } const m = (S.w * k0 - w) / 2; setPan(clamp(f.p + d, -m, m)) }}
    onPointerUp={() => { setTimeout(() => { from.current = null }, 0); setDrag(false) }} onPointerCancel={() => { from.current = null; setDrag(false) }}
    onClickCapture={(e) => { if (from.current?.moved) { e.preventDefault(); e.stopPropagation() } }}>
    {w > 0 && <>
      <div className="picture plant" style={{ width: S.w, height: S.h, ...css(into ?? home), transition: drag || calm ? 'none' : undefined }} inert={!!room}>
        <img src={`/scene/home-${level}${suffix}.webp`} alt="" draggable={false} />
        {!calm && S.loops.includes(level) && <video ref={film} key={level} src={`/scene/home-${level}${suffix}.mp4`} muted loop playsInline autoPlay={!room} preload="auto" aria-hidden="true" />}
        <svg viewBox={`0 0 ${S.w} ${S.h}`} role="group" aria-label="Stations">{[...LINE].reverse().map((r) => <a key={r.id} href={`/${r.id}/`} tabIndex={-1} aria-hidden="true" data-room={r.id} data-on={(hot === r.id || over === r.id) || undefined} draggable={false} onClick={go(`/${r.id}/`)} {...mark(r.id, r.id)}><path d={S.home[r.id].d} /></a>)}</svg>
      </div>
      {room && <div key={`${room}-${level}`} className="picture room" style={{ width: S.rw, height: S.rh, ...css(inside), transition: calm ? 'none' : undefined }}>
        <img src={`/scene/${room}-${level}${suffix}.webp`} alt="" draggable={false} />
        {!calm && S.roomLoops.includes(`${room}-${level}`) && <video src={`/scene/${room}-${level}${suffix}.mp4`} muted loop playsInline autoPlay preload="auto" aria-hidden="true" />}
        <svg viewBox={`0 0 ${S.rw} ${S.rh}`} role="group" aria-label="Machines"><mask id="behind" maskUnits="userSpaceOnUse" x="0" y="0" width={S.rw} height={S.rh}><rect width={S.rw} height={S.rh} fill="#fff" /><path d={S.who[`${room}-${level}`]} fill="#000" style={{ stroke: 'none' }} /></mask><g mask="url(#behind)">{Object.keys(parts).map((id) => { const p = byId.get(id)!, l = leavesOf(p, level), done = l.every((q) => isDecided(answers[q])), href = hrefOf(p, level, answers)
          return <a key={id} href={href} data-part={id} data-on={id === part || undefined} data-done={done || undefined} aria-label={`${p.name}. ${p.does}${done ? ' Decided.' : ''}`} draggable={false} onClick={go(href)} {...mark(id, p.room)}><path className="halo" d={parts[id].d} /><path className="line" d={parts[id].d} /></a> })}</g></svg>
      </div>}
      {!room && !free && <svg className="route" width={w} height={h} aria-hidden="true"><path d={routeOf(home)} /></svg>}
      {!room && <nav aria-label="Stations in the plant">{LINE.map((r) => { const [sx, sy] = signOf(r.id), l = PARTS.filter((p) => p.room === r.id).flatMap((p) => leavesOf(p, level)), done = l.every((q) => isDecided(answers[q]))
        const x = home.x + sx * home.k, y = home.y + sy * home.k
        return x < 20 || x > w - 20 ? null : <Link key={r.id} className="sign" href={`/${r.id}/`} data-on={(hot === r.id || over === r.id) || undefined} style={{ left: x, top: y }} {...mark(r.id, r.id)}><span className="n">{done ? '✓' : r.n}</span> {r.name}</Link> })}</nav>}
      {tip && tb && <div key={`${over} ${w} ${h} ${cur.x}`} ref={card} className="tip" aria-hidden="true" style={{ left: clamp(cur.x + (tb[0] + tb[2] / 2) * cur.k, 140, w - covered - 140), top: cur.y + tb[1] * cur.k > 110 ? cur.y + tb[1] * cur.k - 12 : 110 }}><b>{tip.name}</b><span>{tip.does}</span>{tip.n > 0 && <span className="small">{tip.n} question{tip.n > 1 ? 's' : ''}</span>}</div>}
    </>}
  </div>
}
