import type { Metadata } from 'next'
import Card from '@/components/card'
import { decisionById, decisions } from '@/lib/content'
import { DETAILS, parentOf } from '@/lib/levels'
import { PLAIN } from '@/lib/plain'
import { ROOMS } from '@/lib/rooms'
import { choices, Crumbs, meta, SHORT_ASK, titled } from '@/lib/seo'
import { shortName } from '@/lib/short'
import { standardOf } from '@/lib/standards'

export const dynamicParams = false
export const generateStaticParams = () => decisions.map((d) => ({ room: d.room, decision: d.slug }))
type Props = { params: Promise<{ room: string; decision: string }> }
const get = async (p: Props['params']) => { const { room, decision } = await p; return decisions.find((d) => d.room === room && d.slug === decision)! }
/** The question as the card asks it. */
const askOf = (d: (typeof decisions)[number]) => { const r = ROOMS.find((x) => x.id === d.room)!; return r.first.leaf === d.id ? r.first.ask : PLAIN[d.id]?.ask ?? d.name }
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = await get(params), short = (all: typeof d.options) => all.map((o) => shortName(d.id, o.name))
  return meta(`/${d.room}/${d.slug}/`, titled(SHORT_ASK[d.id] ?? askOf(d), ''), choices(short(d.options), short(d.options.filter((o) => o.suggested))), `/agents/${d.id}.md`)
}
export default async function Page({ params }: Props) {
  const d = await get(params)
  // "In short": the opening of the explanation, kept to what fits in one glance.
  const paras = d.explanation.split('\n\n')
  const short = [paras[0]]
  if (paras[1] && (paras[0] + paras[1]).split(/\s+/).length < 95 && !/^[-|\d]/.test(paras[1])) short.push(paras[1])
  const { explanation, metrics, whoDoesIt, diagram, specifics, sources, currentState, ...rest } = d, up = parentOf(d.id), p = up && decisionById.get(up)!
  const small = (DETAILS[d.id] ?? []).map((id) => decisionById.get(id)!).map((x) => ({ id: x.id, name: PLAIN[x.id].ask!, suggested: x.options.filter((o) => o.suggested).map((o) => o.name) }))
  const back = d.options.some((o) => !o.thin && !o.sources.length) ? { sources, whoDoesIt } : { sources: [], whoDoesIt: [] } // only sent when an option leans on it
  return <><Crumbs way={[[ROOMS.find((r) => r.id === d.room)!.name, `/${d.room}/`], [askOf(d), `/${d.room}/${d.slug}/`]]} /><Card key={d.id} d={rest} short={short} plain={PLAIN[d.id]} std={standardOf(d)} back={back} small={small} parent={p ? { href: `/${p.room}/${p.slug}/`, name: p.name } : undefined} /></>
}
