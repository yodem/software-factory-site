import type { Metadata } from 'next'
import Link from 'next/link'
import { Refs, StandardBody } from '@/components/standard'
import { Inline, Items } from '@/components/text'
import { byRoom, topicChoices, topicInfo, topicStandard } from '@/lib/content'
import { ROOMS, TOPIC_NAMES } from '@/lib/rooms'
import { Crumbs, described, meta, titled } from '@/lib/seo'
export const dynamicParams = false
export const generateStaticParams = () => ROOMS.map((r) => ({ room: r.id }))
type Props = { params: Promise<{ room: string }> }
export async function generateMetadata({ params }: Props): Promise<Metadata> { const { room } = await params, r = ROOMS.find((x) => x.id === room)!; return meta(`/guide/${room}/`, titled(`${r.name}: full guide`), described([`${byRoom(room).length} decisions on ${r.name}, each with options, sources and steps.`, r.question], 'With examples and measures.'), `/agents/${room}.md`) }
export default async function Page({ params }: Props) {
  const { room } = await params, r = ROOMS.find((x) => x.id === room)!
  return <main id="main" className="page"><Crumbs way={[['Full guide', '/guide/'], [r.name, `/guide/${room}/`]]} /><p className="trail"><Link href="/guide/">← Full guide</Link><Link href={`/${room}/`}>See this room in the factory</Link></p>
    <h1>{r.n && <><span className="n">{r.n}</span> </>}{r.name}</h1><p className="lead">{r.about}</p>
    {r.topics.map((t) => { const s = topicStandard(t), extra = topicChoices(t); return <section key={t}><h2 id={t}>{TOPIC_NAMES[t]}</h2><p>{topicInfo(t).blurb}</p>
      <ul className="leaves">{byRoom(room).filter((d) => d.topic === t).map((d) => <li key={d.id}><Link href={`/guide/${room}/${d.slug}/`}>{d.name}</Link><span className="small"><Inline>{d.summary}</Inline></span></li>)}</ul>
      <details><summary><b>The standard for this part</b><span className="small">A starting point for your team</span></summary><p><Inline>{s.artifact}</Inline></p><h3>Required fields</h3><Items items={s.required_fields} /><StandardBody s={s} /><h3>Sources</h3><Refs list={s.sources} /></details>
      {(s.open_choices.length > 0 || extra.length > 0) && <details><summary><b>Still open</b><span className="small">Proposals from the research, not picks</span></summary><dl className="rules">{[...s.open_choices.map((c: any) => [c.question, c.recommendation]), ...extra.filter((c) => !s.open_choices.some((x: any) => x.question === c.question)).map((c) => [c.question, c.note])].map(([q, a], i) => <div key={i}><dt>{q}</dt><dd><Inline>{a ?? ''}</Inline></dd></div>)}</dl></details>}
    </section> })}
  </main>
}
