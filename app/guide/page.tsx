import type { Metadata } from 'next'
import Link from 'next/link'
import { Md } from '@/components/md'
import Search from '@/components/search'
import { Inline } from '@/components/text'
import { byRoom, data, decisionById, index } from '@/lib/content'
import { LINKS, LISTED, ROOMS } from '@/lib/rooms'
import { Crumbs, meta, titled } from '@/lib/seo'
export const metadata: Metadata = meta('/guide/', titled('Full guide: every decision'), 'All 112 decisions behind a software factory, with their options, evidence, examples and standards.', '/agents/guide.md')
export default function Guide() {
  const o = data.overview
  return <main id="main" className="page">
    <Crumbs way={[['Full guide', '/guide/']]} />
    <h1>Full guide</h1><p className="lead">Everything behind the eight stations and Setup: 112 decisions, each with its options, sources, how-to steps and measures.</p>
    <Search items={index.map((e) => ({ id: e.id, name: e.name, summary: e.summary, href: `/guide/${e.room}/${e.slug}/`, room: ROOMS.find((r) => r.id === e.room)!.name }))} />
    <h2>By room</h2>
    <ol className="nine">{LISTED.map((r) => <li key={r.id}><Link href={`/guide/${r.id}/`}><b>{r.n && <span className="n">{r.n}</span>} {r.name}</b><span className="small">{byRoom(r.id).length} decisions</span></Link></li>)}</ol>
    <h2>The idea</h2><Md>{o.thesis}</Md>
    {o.sections.slice(1).map((s: any) => <details key={s.heading}><summary><b>{s.heading}</b></summary><Md>{s.body_md}</Md></details>)}
    {(['docs', 'feedback'] as const).map((k) => <details key={k} id={`deep-${k}`}><summary><b>{data.deep_dives[k].title}</b></summary><Md>{data.deep_dives[k].intro_md}</Md></details>)}
    <h2>The big choices, with a default</h2>
    <dl className="rules">{o.decisions.map((d: any) => <div key={d.question}><dt>{d.question}</dt><dd><Inline>{d.default}</Inline> <span className="small"><Inline>{d.why}</Inline></span></dd></div>)}</dl>
    <h2>A rollout order</h2><p>The rooms show how work moves. This is an order for putting the factory in place, stage by stage.</p>
    {o.phases.map((p: any, i: number) => <details key={p.name}><summary><b>{p.name}</b><span className="small">{p.leaves.length} decisions</span></summary><p><Inline>{p.goal}</Inline></p><ul className="links">{p.leaves.map((l: string) => { const d = decisionById.get(l)!; return <li key={l}><Link href={`/guide/${d.room}/${d.slug}/`}>{d.name}</Link></li> })}</ul><p><b>Move on when:</b> <Inline>{p.exit_criteria}</Inline></p></details>)}
    <h2>Measure first</h2><Md>{o.stage0.intro_md}</Md>
    <details><summary><b>All {o.stage0.metrics.length} starting measures</b></summary><div className="scroll" tabIndex={0} role="group" aria-label="Starting measures"><table><thead><tr><th>Measure</th><th>How</th><th>Baseline</th><th>Decision</th></tr></thead><tbody>{o.stage0.metrics.map((m: any, i: number) => { const d = decisionById.get(m.leaf); return <tr key={i}><td>{m.name}</td><td><Inline>{m.how_measured}</Inline></td><td>{m.baseline}</td><td>{d && <Link href={`/guide/${d.room}/${d.slug}/`}>{d.name}</Link>}</td></tr> })}</tbody></table></div></details>
    <h2>Where it comes from</h2><p>The <a href={LINKS.notebook}>research notebook</a> holds the sources, and the <a href={LINKS.trove}>book in Trove</a> holds the summary. Agents can start at <a href="/llms.txt">llms.txt</a>.</p>
  </main>
}
