'use client'
import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { GA_ID, track } from '@/lib/analytics'
import { levelId } from '@/lib/levels'
import { readStart, renderStart, startQuestions, type Read } from '@/lib/start'
import { setTemplate, useSaved, useTemplate } from '@/lib/store'
import type { IndexEntry } from '@/lib/types'
import { useView } from '@/lib/view'

const some = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/** An optional way in: your agent describes the project, and its answer fills in the template. */
export default function Start({ index }: { index: IndexEntry[] }) {
  const t = useTemplate(), saved = useSaved(), doc = useView() === 'doc'
  const [site, setSite] = useState(process.env.NEXT_PUBLIC_SITE_URL ?? ''), [said, setSaid] = useState(''), [paste, setPaste] = useState(''), [got, setGot] = useState<Read | null>(null)
  useEffect(() => { setSite(process.env.NEXT_PUBLIC_SITE_URL || location.origin) }, [])
  const prompt = useMemo(() => renderStart(startQuestions(index), site), [index, site])
  const copy = async () => {
    try { await navigator.clipboard.writeText(prompt); track('start_prompt_copied', { level: levelId(t.level ?? 1) }); setSaid('Copied. Your agent only reads. It changes nothing.') }
    catch { const el = document.getElementById('ask') as HTMLTextAreaElement; (el.closest('details') as HTMLDetailsElement).open = true; el.focus(); el.select(); setSaid('The browser blocked copying. The text is selected below: copy it by hand.') }
  }
  const load = () => {
    const r = readStart(paste, index, t); setGot(r)
    if (r.problem === undefined) { setTemplate(r.template); setPaste('') }
  }
  return <main id="main" className="page start">
    <h1>Start from your project</h1>
    <p className="lead">This is optional. Your coding agent looks at your project and fills in what you do today. How you want to work from now on stays your choice.</p>
    <section><h2>1. Copy this into your coding agent, in your project folder</h2>
      <p><button className="btn" onClick={copy}>Copy the prompt</button></p>
      <p role="status" className="said">{said}</p>
      <details><summary><b>See the prompt</b></summary><label className="sr" htmlFor="ask">The prompt</label><textarea id="ask" className="code" readOnly rows={18} value={prompt} /></details>
    </section>
    <section><h2><label htmlFor="back">2. Paste what it gives back</label></h2>
      <textarea id="back" className="code" rows={6} value={paste} onChange={(e) => setPaste(e.target.value)} />
      <p><button className="btn2" onClick={load} disabled={!paste.trim()}>Fill in what I do today</button></p>
      <div role="status">{got && (got.problem !== undefined ? <p>{got.problem}</p> : <>
        <p className="said">Noted what you do today for {some(got.today, 'question', 'questions')}.{got.kept > 0 && ` You had already written that down for ${some(got.kept, 'question', 'questions')}, and your words were kept.`}</p>
        <p>Nothing is decided for you. Each question now marks what you do today, and asks how you want to work from now on.</p>
        {!saved && <p>This browser does not store your answers. Copy your template before you leave.</p>}</>)}</div>
      {got && got.problem === undefined && <>
        {got.warnings.length > 0 && <details><summary><b>{some(got.warnings.length, 'line', 'lines')} to check</b></summary><ul>{got.warnings.map((w, i) => <li key={i}>{w}</li>)}</ul></details>}
        <p className="row"><Link className="btn2" href={doc ? '/doc/' : '/'}>{doc ? 'Go to the document' : 'Go to the factory'}</Link><Link className="btn2" href="/output/">See your template</Link></p></>}
      <p className="small">{GA_ID ? <>What you paste is read in this browser and not sent anywhere. <Link href="/privacy/">Privacy</Link></> : 'Your answers stay in this browser. This site does not send them anywhere.'}</p>
    </section>
  </main>
}
