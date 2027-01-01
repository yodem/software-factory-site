'use client'
import Link from 'next/link'
import { useEffect } from 'react'
import { levelChosen, track } from '@/lib/analytics'
import { detailsOf, levelId, LEVELS, path } from '@/lib/levels'
import { LISTED, titleOf } from '@/lib/rooms'
import { clearAnswer, setAnswer, setLevel, useSaved, useTemplate } from '@/lib/store'
import { isNow, NOW } from '@/lib/starter'
import { WHAT } from '@/lib/seo'
import { isDecided } from '@/lib/template'
import { setView } from '@/lib/view'
import { Inline } from './text'

type Opt = { name: string; short: string; suggested: boolean; what: string; fits: string; sample?: string; pros: string[]; cons: string[]; thin: boolean; sources: { title: string; url: string }[]; example?: { who: string; what: string; url: string } }
export type Q = { id: string; slug: string; room: string; ask: string; lead: string; std: { name: string; starter: string }; options: Opt[]; small: { id: string; name: string; options: { name: string; short: string; suggested: boolean }[] }[] }
const web = (u?: string) => !!u && /^https?:/.test(u)
const list = (x: string[]) => x.map((s) => s.replace(/[.;]\s*$/, '')).join('; ') + '.'

/** The note about today, with the plain names of the options it mentions. */
const todayText = (t: string, options: Opt[]) => { const [first, ...rest] = t.split('\n'), names = first.startsWith(NOW) ? first.slice(NOW.length).split(' + ').map((n) => options.find((o) => o.name === n)?.short ?? n).join(' + ') + '.' : first; return [names, ...rest].join(' ') }
/** The same guide as one page to read from top to bottom. Everything is written out; nothing has to be opened. Answers are shared with the factory. */
export default function Doc({ qs }: { qs: Q[] }) {
  const { answers, level = 1 } = useTemplate(), saved = useSaved(), ids = path(level), all = qs.filter((q) => ids.includes(q.id))
  useEffect(() => { setView('doc') }, [])
  return <main id="main" className="doc">
    <nav className="toc" aria-label="Contents"><b>Contents</b><ol>{LISTED.map((r) => { const l = all.filter((q) => q.room === r.id), n = l.filter((q) => isDecided(answers[q.id])).length; return <li key={r.id}><a href={`#${r.id}`}>{r.name}</a> <span className="small" aria-label={`${n} of ${l.length} decided`}>{n}/{l.length}</span></li> })}</ol></nav>
    <article>
      <h1>Build your own software factory</h1>
      <p className="what">{WHAT}</p>
      <p className="lead">The whole guide on one page. Read it from top to bottom, tick what fits your team, and copy your template at the end.</p>
      <p>Have a project already? <Link href="/start/">Let your agent fill in what you do today</Link></p>
      <div className="depth" role="group" aria-label="Level">{LEVELS.map((l) => <button key={l.id} aria-pressed={l.n === level} onClick={() => { levelChosen(l.n, level); setLevel(l.n) }}>{l.name}: {path(l.n).length} questions</button>)}</div>
      {!saved && <p role="status">This browser does not store your answers. Copy your template before you leave.</p>}
      {LISTED.map((r) => <section key={r.id} id={r.id} aria-labelledby={`${r.id}-h`}>
        <h2 id={`${r.id}-h`}>{titleOf(r)}: {r.question}</h2><p>{r.about}</p>
        {all.filter((q) => q.room === r.id).map((q) => { const a = answers[q.id] ?? { picks: [] }, small = q.small.filter((x) => detailsOf(q.id, level).includes(x.id))
          const pick = (name: string) => { if (!a.picks.includes(name)) track('option_picked', { question_id: q.id, option_name: name, level: levelId(level) }); setAnswer(q.id, { skipped: false, picks: a.picks.includes(name) ? a.picks.filter((p) => p !== name) : [...a.picks, name] }) }
          return <div className="q" key={q.id} id={q.slug} role="group" aria-labelledby={`${q.slug}-h`}>
            <h3 id={`${q.slug}-h`}>{q.ask}</h3><p><Inline>{q.lead}</Inline></p>{a.today?.trim() && <p className="now"><b>What you do today:</b> {todayText(a.today, q.options)}</p>}
            {q.options.map((o, i) => <div className="o" key={o.name}>
              <label><input type="checkbox" checked={a.picks.includes(o.name)} onChange={() => pick(o.name)} aria-describedby={`${q.slug}-${i}`} /> <b>{o.short}</b>{o.suggested && ' (suggested)'}{isNow(a.today, o.name) && ' (you do this today)'}</label>
              <div id={`${q.slug}-${i}`}><p><Inline>{o.what}</Inline> <b>Good when:</b> <Inline>{o.fits}</Inline></p></div>
              {o.sample && <pre tabIndex={0}>{o.sample}</pre>}
              {o.pros.length > 0 && <p><b>For:</b> <Inline>{list(o.pros)}</Inline></p>}{o.cons.length > 0 && <p><b>Against:</b> <Inline>{list(o.cons)}</Inline></p>}
              {o.example && <p><b>Who does it:</b> {web(o.example.url) ? <a href={o.example.url}>{o.example.who}</a> : o.example.who}. <Inline>{o.example.what}</Inline></p>}
              <p className="small">{o.sources.length > 0 ? <>Sources: {o.sources.map((s, k) => <span key={k}>{k > 0 && '; '}{web(s.url) ? <a href={s.url}>{s.title}</a> : s.title}</span>)}.{o.thin && ' Thin evidence.'}</> : 'Thin evidence.'}</p>
            </div>)}
            <p className="own"><label htmlFor={`${q.slug}-own`}>Something else</label><input id={`${q.slug}-own`} type="text" value={a.own ?? ''} onChange={(e) => setAnswer(q.id, { own: e.target.value, skipped: false })} /></p>
            {small.length > 0 && <div className="set"><p><b>Set for you.</b> Change only what you disagree with.</p>{small.map((x) => { const m = answers[x.id], sug = x.options.filter((o) => o.suggested), many = (m?.picks.length ?? 0) > 1 || !!m?.own?.trim(), v = many ? '*' : m?.skipped ? '-' : m?.picks[0] ?? ''
              return <p key={x.id}><label htmlFor={x.id}>{x.name}</label><select id={x.id} value={v} onChange={(e) => { const t = e.target.value; if (t === '') clearAnswer(x.id); else if (t === '-') { track('question_left_out', { question_id: x.id, level: levelId(level) }); setAnswer(x.id, { skipped: true, picks: [], own: '' }) } else if (t !== '*') { track('option_picked', { question_id: x.id, option_name: t, level: levelId(level) }); setAnswer(x.id, { skipped: false, picks: [t], own: '' }) } }}>
                <option value="">{sug.map((o) => o.short).join(' + ') || 'No suggestion'} (suggested)</option>{many && <option value="*">{[...m!.picks.map((p) => x.options.find((o) => o.name === p)?.short ?? p), m!.own].filter(Boolean).join(' + ')}</option>}{x.options.map((o) => <option key={o.name} value={o.name}>{o.short}</option>)}<option value="-">Leave this out</option></select></p> })}</div>}
            <p className="own"><label htmlFor={`${q.slug}-std`}>Your team’s standard: {q.std.name}</label><textarea id={`${q.slug}-std`} rows={a.standard ? 8 : 2} value={a.standard ?? ''} onChange={(e) => setAnswer(q.id, { standard: e.target.value })} />{!a.standard?.trim() && <button className="plain" onClick={() => setAnswer(q.id, { standard: q.std.starter })} aria-label={`Fill in a starting point: ${q.std.name}`}>Fill in a starting point</button>}</p>
            <p className="small"><Link href={`/guide/${q.room}/${q.slug}/`} aria-label={`Background and steps: ${q.ask}`}>Background and steps</Link></p>
          </div> })}
      </section>)}
      <section><h2>Take it with you</h2><p>{ids.filter((id) => isDecided(answers[id])).length} of {ids.length} questions answered. The template works with open questions too: your agent asks about them.</p><p><Link className="btn" href="/output/">Get your template</Link></p>
        <p>For more depth, the <Link href="/guide/">full guide</Link> has all 112 decisions, and agents can read <a href="/llms.txt">plain files</a>.</p></section>
    </article>
  </main>
}
