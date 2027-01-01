'use client'
import Link from 'next/link'
import { useRef, useState } from 'react'
import { track } from '@/lib/analytics'
import { detailsOf, leafLevel, leavesOf, levelId, parentOf, partByLeaf, path, type Level } from '@/lib/levels'
import { isNow, STARTER, type Plain } from '@/lib/starter'
import { ROOMS } from '@/lib/rooms'
import { shortName } from '@/lib/short'
import { clearAnswer, setAnswer, useSaved, useTemplate } from '@/lib/store'
import { isDecided } from '@/lib/template'
import type { Decision, Option } from '@/lib/types'
import Panel from './panel'
import { Inline, Items } from './text'

type D = Omit<Decision, 'explanation' | 'metrics' | 'whoDoesIt' | 'diagram' | 'specifics' | 'sources' | 'currentState'>
const KIND: Record<string, string> = { 'company-eng-blog': 'Company engineering blog', 'personal-blog': 'Personal blog', paper: 'Paper', podcast: 'Podcast', 'vendor-docs': 'Vendor docs', book: 'Book', talk: 'Talk' }
/** Only the guide says that evidence is thin. An option without a source of its own rests on the sources of its question, and says that. */
const support = (o: Option) => (o.thin ? { n: 1, word: 'Thin evidence' } : !o.sources.length ? { n: 0, word: 'Sources for the question' } : o.sources.length === 1 || o.sources.every((x) => x.type === 'personal-blog') ? { n: 2, word: 'Some support' } : { n: 3, word: 'Good support' })
const isUrl = (u?: string) => !!u && /^https?:/.test(u)
const Ref = ({ url, children }: { url?: string; children: string }) => (isUrl(url) ? <a href={url} target="_blank" rel="noreferrer">{children}</a> : <span>{children}</span>)

/** What a team writes down for itself: a name, a start to edit, and what good and bad look like. */
export type Std = { name: string; starter: string; rules: [string, string][]; right?: string; shallow?: string; deep?: string }
/** What backs the question as a whole. */
export type Backing = Pick<Decision, 'sources' | 'whoDoesIt'>
export type Small = { id: string; name: string; suggested: string[] }

/** A sample keeps its columns: a line that is too long goes on under its own column, never off to the side. */
function Sample({ text }: { text: string }) {
  const lines = text.split('\n')
  return <pre data-wide={lines.some((l) => l.length > 40) || undefined}>{lines.map((l, i) => { const n = Math.min(/^\s*\S.*?\s{2,}(?=\S)/.exec(l)?.[0].length ?? /^\s*/.exec(l)![0].length + 2, 18); return <span key={i} style={{ paddingLeft: `${n}ch`, textIndent: `-${n}ch` }}>{l || ' '}</span> })}</pre>
}

function Sources({ o, back }: { o: Option; back: Backing }) {
  const ref = useRef<HTMLDialogElement>(null), s = support(o), refs = s.n ? o.sources : back.sources
  return <>
    <button className="evidence" onClick={() => ref.current?.showModal()} aria-label={`${s.word}: ${refs.length} source${refs.length === 1 ? '' : 's'}`}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4 1.5 9 12 14l10.5-5zM5.5 12.5V17c1.8 1.6 4 2.4 6.5 2.4s4.7-.8 6.5-2.4v-4.5L12 15.7z" fill="currentColor" /></svg>{s.n > 0 && <span className={`dots s${s.n}`} aria-hidden="true"><i /><i /><i /></span>}{s.word}</button>
    <dialog ref={ref} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close() }} aria-label={`Sources for ${o.name}`}><div>
      <button className="x" onClick={() => ref.current?.close()} aria-label="Close">×</button><h2>{o.name}</h2>
      {!s.n && <p>These back the question as a whole, not this option alone.</p>}
      {refs.length > 0 ? <ul className="refs">{refs.map((x, i) => <li key={i}><Ref url={x.url}>{x.title}</Ref><span className="small">{KIND[x.type ?? ''] ?? x.type}</span></li>)}</ul> : <p>No outside source.</p>}
      {!s.n && back.whoDoesIt.length > 0 && <><h3>Who does it</h3><ul className="refs">{back.whoDoesIt.map((x, i) => <li key={i}><Ref url={x.url}>{x.who}</Ref><span className="small"><Inline>{x.what}</Inline></span></li>)}</ul></>}
      {o.usedBy && <><h3>Who uses it</h3><p><Inline>{o.usedBy}</Inline></p></>}
      {o.against.length > 0 && <><h3>Against</h3><ul className="refs">{o.against.map((x, i) => <li key={i}><Inline>{x.claim}</Inline>{isUrl(x.source) ? <Ref url={x.source}>{new URL(x.source).hostname.replace('www.', '')}</Ref> : <span className="small">{x.source}</span>}</li>)}</ul></>}
      {o.failsWhen && <><h3>When it fails</h3><p><Inline>{o.failsWhen}</Inline></p></>}
    </div></dialog></>
}

/** One question beside its machine. At rest: the question and the names of the options. The rest is behind "More". */
export default function Card({ d, short, plain, std, back, small, parent }: { d: D; short: string[]; plain?: Plain; std: Std; back: Backing; small: Small[]; parent?: { href: string; name: string } }) {
  const { answers, level = 1 } = useTemplate(), saved = useSaved(), a = answers[d.id] ?? { picks: [] }
  const [open, setOpen] = useState<string | null>(null), [own, setOwn] = useState(false), help = useRef<HTMLDialogElement>(null), mine = useRef<HTMLDialogElement>(null), own2 = useRef<HTMLDialogElement>(null)
  const room = ROOMS.find((r) => r.id === d.room)!, part = partByLeaf.get(d.id)!, seen = Math.max(level, leafLevel(d.id)) as Level, sibs = leavesOf(part, seen)
  const ask = room.first.leaf === d.id ? room.first.ask : plain?.ask ?? d.name
  const pick = (name: string) => { if (!a.picks.includes(name)) track('option_picked', { question_id: d.id, option_name: name, level: levelId(level) }); setAnswer(d.id, { skipped: false, picks: a.picks.includes(name) ? a.picks.filter((p) => p !== name) : [...a.picks, name] }) }
  const both = (pairs: string[][]) => pairs.find(([x, y]) => a.picks.includes(x) && a.picks.includes(y)), clash = both(d.conflicts)
  const decided = isDecided(a), todo = path(seen), here = todo.indexOf(parentOf(d.id) ?? d.id), mini = small.filter((x) => detailsOf(d.id, seen).includes(x.id))
  const next = [...todo.slice(parent ? here : here + 1), ...todo.slice(0, here)].find((id) => leafLevel(id) <= level && !isDecided(answers[id])), to = next && ROOMS.find((r) => r.id === partByLeaf.get(next)!.room)!
  const go = next && to ? { href: `/${to.id}/${next.split('.')[1]}/`, text: to.id === room.id ? 'Next question' : `Next: ${to.name}` } : { href: '/output/', text: 'Get your template' }
  const hint = decided ? undefined : STARTER[d.id] // only until there is an answer
  const close = (e: React.MouseEvent<HTMLDialogElement>) => { if (e.target === e.currentTarget) e.currentTarget.close() }

  return <Panel className="card"><div className="scrolls">
    <p className="trail"><Link href={`/${room.id}/`}>← {room.name}</Link>{parent ? <Link href={parent.href}>Detail of: {parent.name}</Link> : <span>{part.name}</span>}{!parent && sibs.length > 1 && <span className="steps" role="group" aria-label={`Questions about ${part.name}`}>{sibs.map((id, i) => <Link key={id} href={`/${room.id}/${id.split('.')[1]}/`} aria-current={id === d.id ? 'page' : undefined} data-done={isDecided(answers[id]) || undefined} aria-label={`Question ${i + 1}`}>{i + 1}</Link>)}</span>}</p>
    <h1>{ask} <button className="help" onClick={() => help.current?.showModal()} aria-label="What is this, and why does it matter?">?</button></h1>
    <ul className="options">{d.options.map((o) => { const on = a.picks.includes(o.name), pl = plain?.options[o.name], more = open === o.name, who = o.example && <><Ref url={o.example.url}>{o.example.who}</Ref>: <Inline>{o.example.what}</Inline></>; return <li key={o.name} data-on={on || undefined}>
      <div className="opt"><button className="pick" aria-pressed={on} onClick={() => pick(o.name)}><span className="tick" aria-hidden="true">{on ? '✓' : ''}</span><span className="name">{shortName(d.id, o.name)}</span>{isNow(a.today, o.name) ? <span className="tag">You do this today</span> : o.name === hint ? <span className="tag start">Nothing yet? Start here</span> : o.suggested && <span className="tag">Suggested</span>}</button>
        <button className="moreb" aria-expanded={more} onClick={() => setOpen(more ? null : o.name)} aria-label={more ? 'All options' : `More about: ${shortName(d.id, o.name)}`}>{more ? 'All options' : 'More'}</button></div>
      {more && <div className="detail">{pl?.sample ? <div className="eg"><b>In practice</b><Sample text={pl.sample} /></div> : who && <p className="eg"><b>In practice</b> {who}</p>}
        <p><Inline>{pl?.what ?? o.what}</Inline></p><p><b>Good when</b> <Inline>{pl?.fits ?? o.fits}</Inline></p>
        <div className="pc"><div><b>For</b><Items items={o.pros} /></div><div><b>Against</b><Items items={o.cons} /></div></div>
        {pl?.sample && who && <p><b>Who does it</b> {who}</p>}<Sources o={o} back={back} /></div>}
    </li> })}
      <li data-on={!!a.own?.trim() || undefined}>{own || a.own ? <div className="ownbox"><label htmlFor="own">Your own answer</label><textarea id="own" rows={2} autoFocus={own} onFocus={() => setOwn(true)} value={a.own ?? ''} onChange={(e) => setAnswer(d.id, { own: e.target.value, skipped: false })} /></div>
        : <div className="opt"><button className="pick" onClick={() => setOwn(true)}><span className="tick" aria-hidden="true">+</span><span className="name">Something else</span></button></div>}</li>
    </ul>
    {clash && <p className="hint warn" role="status"><b>These two pull against each other.</b> <Inline>{clash[2] ?? ''}</Inline></p>}
    <div className="extras">{mini.length > 0 && !a.skipped && <details className="mini"><summary><b>{mini.length} small decision{mini.length > 1 ? 's' : ''}, set for you</b></summary><ul>{mini.map((x) => { const m = answers[x.id], mineNow = isDecided(m); return <li key={x.id}><span><b>{x.name}</b><span className="small">{m?.skipped ? 'Left out' : mineNow ? `Yours: ${[...m.picks.map((p) => shortName(x.id, p)), m.own].filter(Boolean).join(', ')}` : x.suggested.map((o) => shortName(x.id, o)).join(' + ')}</span></span><Link href={`/${room.id}/${x.id.split('.')[1]}/`} aria-label={`Change: ${x.name}`}>Change</Link></li> })}</ul></details>}
    <button className="yours" onClick={() => own2.current?.showModal()} data-on={!!a.standard?.trim() || undefined}><b>Your team’s standard</b><span className="small">{a.standard?.trim() ? 'Written' : a.today?.trim() ? 'Today is noted' : 'Your agent will draft it'}</span></button>
    <p className="links2"><button className="quiet" onClick={() => mine.current?.showModal()}>{a.note ? 'Your note ✓' : 'Add a note'}</button>{decided ? <button className="quiet" onClick={() => clearAnswer(d.id)}>Clear</button> : <button className="quiet" onClick={() => { track('question_left_out', { question_id: d.id, level: levelId(level) }); setAnswer(d.id, { skipped: true, picks: [], own: '' }) }}>Leave this out</button>}</p></div>
    {(!saved || a.skipped) && <p className="small" role="status">{!saved ? 'This browser does not store your answers. Copy your template before you leave.' : 'You left this out.'}</p>}
  </div>
    <div className="bar"><Link className={decided ? 'btn' : 'btn2'} href={go.href}>{go.text}</Link></div>
    <dialog ref={help} onClick={close} aria-label="In short"><div><button className="x" onClick={() => help.current?.close()} aria-label="Close">×</button>
      <h2>{d.name}</h2>{plain?.lead && <p className="lead">{plain.lead}</p>}{short.map((p, k) => <p key={k}><Inline>{p}</Inline></p>)}<h3>What goes wrong without care</h3><Items items={d.pitfalls.slice(0, 3)} />
      <h3>In practice</h3><p><Inline>{d.example}</Inline></p><p><Link href={`/guide/${d.room}/${d.slug}/`}>Read everything</Link></p></div></dialog>
    <dialog ref={mine} onClick={close} aria-label="Your note"><div><button className="x" onClick={() => mine.current?.close()} aria-label="Close">×</button><h2>Your note</h2>
      <label htmlFor="note">Note</label><textarea id="note" rows={3} value={a.note ?? ''} onChange={(e) => setAnswer(d.id, { note: e.target.value })} />
    </div></dialog>
    <dialog ref={own2} onClick={close} aria-label="Your team’s standard"><div><button className="x" onClick={() => own2.current?.close()} aria-label="Close">×</button><h2>Your team’s standard</h2>
      <p className="small">{std.name}</p>
      <label htmlFor="today">What you do today <span className="small">(optional)</span></label><p className="small" id="today-help"><Link href="/start/">Let your agent fill this in</Link></p>
      <textarea id="today" aria-describedby="today-help" rows={2} value={a.today ?? ''} onChange={(e) => setAnswer(d.id, { today: e.target.value })} />
      <label htmlFor="std">How you want this done from now on.</label><p className="small" id="std-help">Leave it empty and your agent drafts it for your yes.</p>
      <textarea id="std" aria-describedby="std-help" rows={a.standard ? 11 : 3} value={a.standard ?? ''} onChange={(e) => setAnswer(d.id, { standard: e.target.value })} />
      {!a.standard?.trim() && <button className="btn2" onClick={() => setAnswer(d.id, { standard: std.starter })}>Fill in a starting point</button>}
      {(std.shallow || std.right || std.deep) && <dl className="rules">{([['Too little', std.shallow], ['About right', std.right], ['Too much', std.deep]] as const).map(([k, v]) => v && <div key={k}><dt>{k}</dt><dd><Inline>{v}</Inline></dd></div>)}</dl>}
      <details><summary><b>What the guide suggests</b></summary><dl className="rules">{std.rules.map(([k, v], i) => <div key={i}><dt>{k}</dt><dd><Inline>{v}</Inline></dd></div>)}</dl></details>
    </div></dialog>
  </Panel>
}
