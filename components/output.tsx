'use client'
import { useView } from '@/lib/view'
import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { GA_ID, track } from '@/lib/analytics'
import { leafLevel, levelId, parentOf } from '@/lib/levels'
import { LINKS, LISTED, ROOMS } from '@/lib/rooms'
import { setTemplate, useTemplate } from '@/lib/store'
import { isDecided, parseTemplate, renderPrompt, renderTemplate, weakLinks } from '@/lib/template'
import { readStart } from '@/lib/start'
import type { IndexEntry } from '@/lib/types'

export default function Output({ index }: { index: IndexEntry[] }) {
  const t = useTemplate()
  const doc = useView() === 'doc'
  const [env, setEnv] = useState({ site: process.env.NEXT_PUBLIC_SITE_URL ?? '', date: '' })
  const [said, setSaid] = useState(''), [paste, setPaste] = useState(''), [result, setResult] = useState<string[]>([])
  useEffect(() => { const d = new Date(); setEnv({ site: process.env.NEXT_PUBLIC_SITE_URL || location.origin, date: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }) }, [])
  const prompt = useMemo(() => renderPrompt(t, index, env.site, env.date), [t, index, env])
  const weak = useMemo(() => weakLinks(t, index), [t, index])
  const level = t.level ?? 1, mine = index.filter((e) => leafLevel(e.id) <= level && !parentOf(e.id)), set = (e: IndexEntry) => isDecided(t.answers[e.id]) && !t.answers[e.id].skipped
  const total = mine.filter(set).length, small = index.filter((e) => parentOf(e.id) && set(e)).length, higher = index.filter((e) => !parentOf(e.id) && leafLevel(e.id) > level && set(e)).length, out = mine.filter((e) => t.answers[e.id]?.skipped).length, busy = Object.keys(t.answers).length > 0 || !!t.extra, w = weak[0], room = w && ROOMS.find((r) => r.id === w.room)!

  const copy = async () => {
    try { await navigator.clipboard.writeText(prompt); track('template_copied', { level: levelId(level) }); setSaid('Copied. Paste it into your coding agent, in your project folder.') }
    catch { const el = document.getElementById('prompt') as HTMLTextAreaElement; (el.closest('details') as HTMLDetailsElement).open = true; el.focus(); el.select(); setSaid('The browser blocked copying. The text is selected below: copy it by hand.') }
  }
  const download = () => {
    const url = URL.createObjectURL(new Blob([renderTemplate(t, index, env.site, env.date)], { type: 'text/markdown' }))
    const a = Object.assign(document.createElement('a'), { href: url, download: 'template.md' }); a.click(); track('template_downloaded', { level: levelId(level) }); setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const bring = () => {
    if (!/^\s*format:/m.test(paste)) { const s = readStart(paste, index, t); if (s.problem === undefined) { setTemplate(s.template); setPaste(''); setResult([`Noted what you do today for ${s.today} questions. Nothing of yours was replaced.`, ...s.warnings]); return } }
    const r = parseTemplate(paste, index)
    if (!r.found && !r.template.extra) { setResult(['No decisions were found in this text. Paste the whole factory/template.md file.']); return }
    if (busy && !confirm(`Replace what you have here with the ${r.found} decisions from this template?`)) return
    setTemplate({ ...r.template, level: r.template.level ?? t.level }); setPaste(''); setResult([`Loaded ${r.found} decisions.`, ...r.warnings])
  }
  return <main id="main" className="page out">
    <h1>Your template</h1>
    <p className="lead">{total + out + small + higher === 0 ? 'Nothing is decided yet. You can still take the template: it carries the guide’s suggestions, marked as undecided.' : `${total} ${total === 1 ? 'decision' : 'decisions'} made${out ? `, ${out} left out` : ''}${small ? `, ${small} small one${small > 1 ? 's' : ''} changed` : ''}${higher ? `, ${higher} from a higher level` : ''}. Your level has ${mine.length}. Open ones go along as suggestions, marked as undecided.`}</p>
    <ol className="nine">{LISTED.map((r) => { const ds = mine.filter((e) => e.room === r.id), n = ds.filter((e) => isDecided(t.answers[e.id])).length, f = isDecided(t.answers[r.first.leaf]); return <li key={r.id} data-on={f || undefined}>
      <Link href={doc ? `/doc/#${r.id}` : f ? `/${r.id}/` : `/${r.id}/${r.first.leaf.split('.')[1]}/`}><b>{r.n && <span className="n">{r.n}</span>} {r.name}</b><span className="small">{f ? `${n} of ${ds.length} settled` : 'Not answered yet'}</span></Link></li> })}</ol>

    <section className="take"><h2>Give it to your agent</h2>
      <p>One prompt holds everything. Your agent saves the template to <code>factory/template.md</code>, compares it with your project, asks what is missing, and makes a skill that keeps the template true.</p>
      <p className="row"><button className="btn" onClick={copy}>Copy the prompt</button><button className="btn2" onClick={download}>Download only the template</button></p>
      <p role="status" className="said">{said}</p>
      <details><summary><b>See the prompt</b></summary><label className="sr" htmlFor="prompt">The prompt</label><textarea id="prompt" className="code" readOnly rows={22} value={prompt} /></details>
    </section>

    <section><h2>Weakest link</h2>
      {total + small + higher === 0 ? <p>Answer a few questions, and this will name the room that is defined worst.</p>
        : !w ? <p>No room stands out. Ask your agent again after the first real run.</p>
        : <><p><b>{room.name}</b> is defined worst right now.</p><ul>{w.reasons.slice(0, 4).map((x) => <li key={x}>{x}</li>)}</ul><p><Link className="btn2" href={doc ? `/doc/#${room.id}` : `/${room.id}/`}>Go to {room.name}</Link></p>
          <p className="small">This looks at the definition only, not at how your factory runs.{weak.length > 1 ? ` After it: ${weak.slice(1, 3).map((x) => ROOMS.find((r) => r.id === x.room)!.name).join(', ')}.` : ''}</p></>}
    </section>

    <section><h2>Bring a template back</h2><p>Used your factory for a while? Paste your <code>factory/template.md</code> here. Your choices fill in again, with the changes you and your agent made since.</p>
      <label htmlFor="paste">Your template</label><textarea id="paste" className="code" rows={6} value={paste} onChange={(e) => setPaste(e.target.value)} />
      <p><button className="btn2" onClick={bring} disabled={!paste.trim()}>Load this template</button></p>
      <p className="small">No template yet? <Link href="/start/">Let your agent fill in what you do today</Link></p>
      <div role="status">{result.map((x) => <p key={x}>{x}</p>)}</div>
    </section>

    <section><h2>For agents</h2><p>Your agent can read more on its own: the <a href="/llms.txt">guide as plain files</a>, the <a href={LINKS.notebook}>research notebook</a> in NotebookLM, and the <a href={LINKS.trove}>book in Trove</a>.</p>
      <p className="small">{GA_ID ? 'Your answers are saved in this browser. What you type is not sent anywhere. If you say yes to counting visits, Google Analytics is told which of the guide’s options you pick.' : 'Your answers stay in this browser. This site does not send them anywhere.'} <Link href="/privacy/">Privacy</Link></p></section>
  </main>
}
