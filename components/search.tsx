'use client'
import Link from 'next/link'
import { useMemo, useState } from 'react'
type Item = { id: string; name: string; summary: string; href: string; room: string }
export default function Search({ items }: { items: Item[] }) {
  const [q, setQ] = useState('')
  const hits = useMemo(() => { const w = q.toLowerCase().split(/\s+/).filter(Boolean); return w.length ? items.filter((i) => { const t = `${i.name} ${i.summary} ${i.room} ${i.id}`.toLowerCase(); return w.every((x) => t.includes(x)) }) : [] }, [q, items])
  return <div className="search"><label htmlFor="q">Find a decision</label><input id="q" type="search" value={q} onChange={(e) => setQ(e.target.value)} />
    <p role="status" className="small">{q.trim() ? `${hits.length} found` : ''}</p>
    {hits.length > 0 && <ul className="leaves">{hits.slice(0, 20).map((h) => <li key={h.id}><Link href={h.href}>{h.name}</Link><span className="small">{h.room}. {h.summary}</span></li>)}</ul>}</div>
}
