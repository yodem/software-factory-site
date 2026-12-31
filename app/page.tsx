import Link from 'next/link'
import { ROOMS } from '@/lib/rooms'
import { Ld, meta, NAME, SITE, WHAT } from '@/lib/seo'
export const metadata = meta('/', 'Build your own software factory', 'A software factory is how coding agents ship your ideas. Leave with a template your agent installs. Eight stations and Setup, one first question in each.', '/agents/home.md')
const first = ROOMS[0]
export default function Home() {
  return <main id="main" className="hero"><h1>Build your own software factory</h1><p className="what">{WHAT}</p><p>Pick a station, or <Link href={`/${first.id}/${first.first.leaf.split('.')[1]}/`}>start at the first</Link>.</p>
    <Ld data={{ '@type': 'WebSite', name: NAME, url: `${SITE}/` }} /><Ld data={{ '@type': 'Organization', name: NAME, url: `${SITE}/`, logo: `${SITE}/logo.png` }} /></main>
}
