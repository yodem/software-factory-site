import Panel from '@/components/panel'
import type { Metadata } from 'next'
import Link from 'next/link'
import RoomList from '@/components/room-list'
import { ROOMS } from '@/lib/rooms'

export const dynamicParams = false
export const generateStaticParams = () => ROOMS.map((r) => ({ room: r.id }))
type Props = { params: Promise<{ room: string }> }
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { room } = await params, r = ROOMS.find((x) => x.id === room)!
  return { title: `${r.name}: ${r.question}`, description: r.about }
}
export default async function Room({ params }: Props) {
  const { room: id } = await params
  const i = ROOMS.findIndex((r) => r.id === id), r = ROOMS[i]
  const prev = ROOMS[(i + 8) % 9], next = ROOMS[(i + 1) % 9]
  return <Panel key={id}><div className="scrolls">
    <p className="trail"><Link href="/">← The factory</Link></p>
    <h1><span className="n">{r.n}</span> {r.name}</h1><p className="ask">{r.question}</p>
    <RoomList room={id} />
    <details><summary><b>What happens here</b></summary><p>{r.about}</p><p><Link href={`/guide/${id}/`}>Read everything</Link></p></details>
  </div><nav className="bar near" aria-label="Next rooms"><Link href={`/${prev.id}/`}>← {prev.name}</Link><Link href={`/${next.id}/`}>{next.name} →</Link></nav></Panel>
}
