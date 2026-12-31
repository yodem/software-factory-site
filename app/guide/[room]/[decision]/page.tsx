import type { Metadata } from 'next'
import Link from 'next/link'
import Diagram from '@/components/diagram'
import { Md } from '@/components/md'
import { Refs, StandardBody } from '@/components/standard'
import { Inline, Items } from '@/components/text'
import { decisionById, decisions } from '@/lib/content'
import { LEVELS, leafLevel } from '@/lib/levels'
import { ROOMS, TOPIC_NAMES } from '@/lib/rooms'
import { Crumbs, described, Ld, meta, sentences, SHORT_SUMMARY, SITE, titled } from '@/lib/seo'
export const dynamicParams = false
export const generateStaticParams = () => decisions.map((d) => ({ room: d.room, decision: d.slug }))
type Props = { params: Promise<{ room: string; decision: string }> }
const get = async (p: Props['params']) => { const { room, decision } = await p; return decisions.find((d) => d.room === room && d.slug === decision)! }
const about = (d: (typeof decisions)[number]) => described(sentences(SHORT_SUMMARY[d.id] ?? d.summary), 'Options, evidence and steps.')
export async function generateMetadata({ params }: Props): Promise<Metadata> { const d = await get(params); return meta(`/guide/${d.room}/${d.slug}/`, titled(d.name), about(d), `/agents/${d.id}.md`, 'article') }
const To = ({ id }: { id: string }) => { const d = decisionById.get(id)!; return <li><Link href={`/guide/${d.room}/${d.slug}/`}>{d.name}</Link></li> }
export default async function Page({ params }: Props) {
  const d = await get(params), s = d.standard, r = ROOMS.find((x) => x.id === d.room)!
  const path = `/guide/${d.room}/${d.slug}/`
  return <main id="main" className="page"><Crumbs way={[[r.name, `/guide/${d.room}/`], [d.name, path]]} />
    <Ld data={{ '@type': 'Article', headline: d.name, description: d.summary, url: SITE + path, mainEntityOfPage: SITE + path, inLanguage: 'en' }} /><p className="trail"><Link href={`/guide/${d.room}/`}>← {r.name}</Link><span>{TOPIC_NAMES[d.topic]}</span><span>Level: {LEVELS[leafLevel(d.id) - 1].name}</span></p>
    <h1>{d.name}</h1><p className="lead"><Inline>{d.summary}</Inline></p>
    <p className="row"><Link className="btn" href={`/${d.room}/${d.slug}/`}>Choose an option</Link><a className="btn2" href={`/agents/${d.id}.md`}>Plain file for agents</a></p>
    <h2>What it is</h2><Md>{d.explanation}</Md><Diagram d={d.diagram} />
    <h2>What the guide suggests</h2><Md>{d.recommendation}</Md><p><Inline>{d.why}</Inline></p>
    <h2>An example</h2><Md>{d.example}</Md>
    <h2>The options</h2>{d.options.map((o) => <details key={o.name}><summary><b>{o.name}</b>{o.suggested && <span className="tag">Suggested</span>}</summary>
      <p><Inline>{o.what}</Inline></p><p><b>Good when</b> <Inline>{o.fits}</Inline></p>
      <div className="pc"><div><b>For</b><Items items={o.pros} /></div><div><b>Against</b><Items items={o.cons} /></div></div>
      {o.diagram && <Diagram d={o.diagram} />}
      {o.steps.length > 0 && <><h3>How to do it</h3><ol>{o.steps.map((x, i) => <li key={i}><Inline>{x}</Inline></li>)}</ol></>}
      {o.pitfalls.length > 0 && <><h3>Watch out for</h3><Items items={o.pitfalls} /></>}
      {o.example && <p><b>Example</b> {/^https?:/.test(o.example.url ?? '') ? <a href={o.example.url}>{o.example.who}</a> : o.example.who}: <Inline>{o.example.what}</Inline></p>}
      {o.usedBy && <p><b>Who uses it</b> <Inline>{o.usedBy}</Inline></p>}{o.failsWhen && <p><b>When it fails</b> <Inline>{o.failsWhen}</Inline></p>}
      {o.howSources.length > 0 && <><h3>Sources for the steps</h3><Refs list={o.howSources} /></>}
      <h3>Sources</h3>{o.thin && <p className="small">The research marks this option as thinly supported.</p>}{o.sources.length ? <Refs list={o.sources} /> : <p>None.</p>}
      {o.against.length > 0 && <><h3>Sources against</h3><Refs list={o.against.map((a) => ({ title: a.claim, url: a.source }))} /></>}
    </details>)}
    {(d.combines.length > 0 || d.conflicts.length > 0) && <><h3>Options that go together, and that do not</h3><ul>{d.combines.map((c, i) => <li key={`c${i}`}><b>{c[0]}</b> with <b>{c[1]}</b>: <Inline>{c[2] ?? ''}</Inline></li>)}{d.conflicts.map((c, i) => <li key={`x${i}`}><b>{c[0]}</b> against <b>{c[1]}</b>: <Inline>{c[2] ?? ''}</Inline></li>)}</ul></>}
    <h2>Before you start</h2><p className="small">Rollout stage: {d.phase}. {d.maturity === 'partial' ? 'Many teams already have part of this.' : ''}</p><p>{d.currentState && <Inline>{d.currentState}</Inline>}</p>
    <h2>What goes wrong</h2><Items items={d.pitfalls} />
    <h2>By size of team</h2><dl className="rules">{d.specifics.map((x) => <div key={x.scope}><dt>{x.scope}</dt><dd><Inline>{x.note}</Inline></dd></div>)}</dl>
    <h2>How to measure it</h2><div className="scroll" tabIndex={0} role="group" aria-label="Measures"><table><thead><tr><th>Measure</th><th>What it tells you</th><th>How</th><th>Baseline</th><th>Target</th></tr></thead><tbody>{d.metrics.map((m) => <tr key={m.name}><td>{m.name}</td><td><Inline>{m.what_it_tells}</Inline></td><td><Inline>{m.how_measured}</Inline></td><td><Inline>{m.baseline}</Inline></td><td><Inline>{m.target}</Inline></td></tr>)}</tbody></table></div>
    {s && <><h2 id="standard">Starting standard: {s.artifact_name}</h2><p><Inline>{s.artifact}</Inline></p><p className="small">A starting point for your team, not a finding.</p>
      <div className="scroll" tabIndex={0} role="group" aria-label="Standard"><table><thead><tr><th>Field</th><th>Rule</th><th>Why</th><th>How to apply it</th></tr></thead><tbody>{s.rules.map((x) => <tr key={x.field}><td>{x.field}</td><td><Inline>{x.rule}</Inline></td><td><Inline>{x.why}</Inline></td><td><Inline>{x.apply}</Inline></td></tr>)}</tbody></table></div>
      <details><summary><b>The rest of the standard</b></summary><StandardBody s={s} /><h3>Sources</h3><Refs list={s.sources} /></details></>}
    {d.openChoices.length > 0 && <><h2>Still open</h2><dl className="rules">{d.openChoices.map((c, i) => <div key={i}><dt>{c.question}</dt><dd><Inline>{c.note}</Inline></dd></div>)}</dl></>}
    {(d.prerequisites.length > 0 || d.dependsOn.length > 0) && <><h2>Settle these first</h2><ul className="links">{[...new Set([...d.dependsOn, ...d.prerequisites])].map((x) => <To key={x} id={x} />)}</ul></>}
    <h2>Who does it</h2><Refs list={d.whoDoesIt.map((w) => ({ title: w.who, url: w.url ?? '', supports: w.what }))} />
    {d.compares.length > 0 && <><h3>Sources that disagree with each other</h3><Refs list={d.compares.map((u) => ({ title: u, url: u }))} /></>}
    <h2>All sources</h2><Refs list={d.sources} />{d.deepDive && <p><Link href={`/guide/#deep-${d.deepDive}`}>Background: {d.deepDive === 'docs' ? 'documentation management' : 'the feedback loop'}</Link></p>}
  </main>
}
