import type { Metadata } from 'next'
import Card from '@/components/card'
import { decisionById, decisions } from '@/lib/content'
import { DETAILS, parentOf } from '@/lib/levels'
import { PLAIN } from '@/lib/plain'
import { standardOf } from '@/lib/standards'

export const dynamicParams = false
export const generateStaticParams = () => decisions.map((d) => ({ room: d.room, decision: d.slug }))
type Props = { params: Promise<{ room: string; decision: string }> }
const get = async (p: Props['params']) => { const { room, decision } = await p; return decisions.find((d) => d.room === room && d.slug === decision)! }
export async function generateMetadata({ params }: Props): Promise<Metadata> { const d = await get(params); return { title: d.name, description: d.summary } }
export default async function Page({ params }: Props) {
  const d = await get(params)
  // "In short": the opening of the explanation, kept to what fits in one glance.
  const paras = d.explanation.split('\n\n')
  const short = [paras[0]]
  if (paras[1] && (paras[0] + paras[1]).split(/\s+/).length < 95 && !/^[-|\d]/.test(paras[1])) short.push(paras[1])
  const { explanation, metrics, whoDoesIt, diagram, specifics, sources, currentState, ...rest } = d, up = parentOf(d.id), p = up && decisionById.get(up)!
  const small = (DETAILS[d.id] ?? []).map((id) => decisionById.get(id)!).map((x) => ({ id: x.id, name: PLAIN[x.id].ask!, suggested: x.options.filter((o) => o.suggested).map((o) => o.name) }))
  const back = d.options.some((o) => !o.thin && !o.sources.length) ? { sources, whoDoesIt } : { sources: [], whoDoesIt: [] } // only sent when an option leans on it
  return <Card key={d.id} d={rest} short={short} plain={PLAIN[d.id]} std={standardOf(d)} back={back} small={small} parent={p ? { href: `/${p.room}/${p.slug}/`, name: p.name } : undefined} />
}
