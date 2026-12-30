import type { Source } from '@/lib/types'
import { Inline, Items } from './text'
const label = (k: string) => k.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase())
export const Pairs = ({ o }: { o: Record<string, string> }) => <dl className="rules">{Object.entries(o).map(([k, v]) => <div key={k}><dt>{label(k)}</dt><dd><Inline>{String(v)}</Inline></dd></div>)}</dl>
export const Refs = ({ list }: { list: Source[] }) => <ul className="refs">{list.map((s, i) => <li key={i}>{/^https?:/.test(s.url) ? <a href={s.url}>{s.title}</a> : <span>{s.title}{s.url && s.url !== s.title ? ` (${s.url})` : ''}</span>}{(s.supports || s.grade) && <span className="small">{s.supports && <Inline>{s.supports}</Inline>}{s.grade && ` Grade: ${s.grade}.`}</span>}</li>)}</ul>
/** The parts that a decision's standard and a topic's standard have in common. */
export function StandardBody({ s }: { s: any }) {
  return <>
    {s.depth && <><h3>How deep</h3><Pairs o={s.depth} /></>}
    {s.done_when && <><h3>Done when</h3><Items items={s.done_when} /></>}
    {s.made_by && <><h3>Who makes it</h3><Pairs o={s.made_by} /></>}
    {s.agent_needs && <><h3>What the agent needs</h3><p><Inline>{s.agent_needs}</Inline></p></>}
    {s.runner_sees && <><h3>What you see</h3><p><Inline>{s.runner_sees}</Inline></p></>}
    {s.metrics?.length > 0 && <><h3>What to measure</h3><Items items={s.metrics} /></>}
    {s.gaps && <><h3>What no source settles</h3><p><Inline>{s.gaps}</Inline></p></>}
    {s.challenges?.length > 0 && <><h3>Challenged by a source</h3><ul className="refs">{s.challenges.map((c: any, i: number) => <li key={i}>{typeof c === 'string' ? <Inline>{c}</Inline> : <><Inline>{c.note ?? c.claim ?? c.challenge ?? c.text ?? ''}</Inline>{(c.quote || c.quotes) && <q>{c.quote ?? c.quotes.join(' … ')}</q>}{c.url && <a href={c.url}>{c.title ?? c.source ?? c.url}</a>}</>}</li>)}</ul></>}
  </>
}
