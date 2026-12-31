import type { Metadata } from 'next'
import Doc, { type Q } from '@/components/doc'
import { decisionById } from '@/lib/content'
import { DETAILS, path } from '@/lib/levels'
import { PLAIN } from '@/lib/plain'
import { ROOMS } from '@/lib/rooms'
import { Crumbs, meta, titled } from '@/lib/seo'
import { shortName } from '@/lib/short'
import { standardOf } from '@/lib/standards'

export const metadata: Metadata = meta('/doc/', titled('The whole guide as one document'), 'Every station, question and option on one plain page. No pictures, no movement.', '/llms-full.txt')
export default function Page() {
  const qs: Q[] = path(3).map((id) => {
    const d = decisionById.get(id)!, p = PLAIN[id], room = ROOMS.find((r) => r.id === d.room)!, std = standardOf(d)
    return {
      id, slug: d.slug, room: d.room, ask: room.first.leaf === id ? room.first.ask : p?.ask ?? d.name, lead: p?.lead ?? d.summary, std: { name: std.name, starter: std.starter },
      options: d.options.map((o) => ({ name: o.name, short: shortName(id, o.name), suggested: o.suggested, what: p?.options[o.name]?.what ?? o.what, fits: p?.options[o.name]?.fits ?? o.fits, sample: p?.options[o.name]?.sample, pros: o.pros, cons: o.cons, thin: o.thin || !o.sources.length, sources: o.sources.map((s) => ({ title: s.title, url: s.url })), example: o.example })),
      small: (DETAILS[id] ?? []).map((x) => decisionById.get(x)!).map((x) => ({ id: x.id, name: PLAIN[x.id].ask!, options: x.options.map((o) => ({ name: o.name, short: shortName(x.id, o.name), suggested: o.suggested })) })),
    }
  })
  return <><Crumbs way={[['Build your own software factory', '/doc/']]} /><Doc qs={qs} /></>
}
