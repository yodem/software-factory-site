import Link from 'next/link'
export default function NotFound() {
  return <main id="main" className="page"><h1>There is no room here</h1><p>The address does not match a room or a decision.</p><p><Link className="btn" href="/">Back to the factory</Link></p></main>
}
