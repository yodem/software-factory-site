import type { Diagram as D } from '@/lib/types'
/** Boxes in columns, one column per step. Arrows that go back are drawn dashed underneath. */
export default function Diagram({ d }: { d: D }) {
  const ids = d.nodes.map((n) => n.id), pos = new Map(ids.map((x, i) => [x, i]))
  const edges = d.edges.filter(([a, b]) => pos.has(a) && pos.has(b))
  // find the edges that close a circle, so that the rest can be ranked
  const back = new Set<string[]>(), state = new Map<string, number>()
  const visit = (n: string) => { state.set(n, 1); for (const e of edges) if (e[0] === n) { const s = state.get(e[1]); if (s === 1) back.add(e); else if (!s) visit(e[1]) } state.set(n, 2) }
  ids.forEach((n) => { if (!state.get(n)) visit(n) })
  const rank = new Map(ids.map((x) => [x, 0]))
  for (let k = 0; k < ids.length; k++) for (const e of edges) if (!back.has(e)) rank.set(e[1], Math.max(rank.get(e[1])!, rank.get(e[0])! + 1))
  const cols: string[][] = []
  ids.forEach((n) => { (cols[rank.get(n)!] ??= []).push(n) })
  const W = 140, H = 66, GX = 50, GY = 22, rows = Math.max(...cols.map((c) => c.length))
  const at = new Map<string, { x: number; y: number }>()
  cols.forEach((c, x) => c.forEach((n, y) => at.set(n, { x: 8 + x * (W + GX), y: 8 + (y + (rows - c.length) / 2) * (H + GY) })))
  const width = 16 + cols.length * (W + GX) - GX, bottom = 8 + rows * (H + GY), height = bottom + (back.size ? 18 + back.size * 16 : 0)
  let lane = 0
  return <figure className="diagram"><figcaption>{d.title}</figcaption><div className="scroll" tabIndex={0} role="group" aria-label={`Diagram: ${d.title}`}><svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={edges.map(([a, b, l]) => `${d.nodes[pos.get(a)!].label} to ${d.nodes[pos.get(b)!].label}${l ? ` (${l})` : ''}`).join('; ')}>
    <defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" className="head" /></marker></defs>
    {edges.map((e, i) => { const a = at.get(e[0])!, b = at.get(e[1])!, l = e[2]
      if (back.has(e) || e[0] === e[1]) { const y = bottom + 2 + lane++ * 16, x1 = a.x + W / 2 + 10, x2 = b.x + W / 2 - 10; return <g key={i}><path className="edge ret" d={`M${x1} ${a.y + H}V${y}H${x2}V${b.y + H + 2}`} markerEnd="url(#arr)" />{l && <text x={(x1 + x2) / 2} y={y - 3} textAnchor="middle">{l}</text>}</g> }
      const x1 = a.x + W, y1 = a.y + H / 2, x2 = b.x - 2, y2 = b.y + H / 2, m = x2 - GX / 2
      return <g key={i}><path className="edge" d={`M${x1} ${y1}H${m - 8}C${m} ${y1} ${m} ${y2} ${m + 8} ${y2}H${x2}`} markerEnd="url(#arr)" />{l && <text x={x2 - GX / 2} y={y2 - 6} textAnchor="middle">{l.length > 9 ? `${l.slice(0, 8)}…` : l}</text>}</g> })}
    {d.nodes.map((n) => { const p = at.get(n.id)!; return <foreignObject key={n.id} x={p.x} y={p.y} width={W} height={H}><div className={`node ${n.kind}`}>{n.label}</div></foreignObject> })}
  </svg></div></figure>
}
