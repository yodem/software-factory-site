import Link from 'next/link'
import { ROOMS } from '@/lib/rooms'
const first = ROOMS[0]
export default function Home() {
  return <main id="main" className="hero"><h1>Build your own software factory</h1><p>Pick a station, or <Link href={`/${first.id}/${first.first.leaf.split('.')[1]}/`}>start at the first</Link>.</p></main>
}
