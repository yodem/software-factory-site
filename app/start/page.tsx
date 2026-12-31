import type { Metadata } from 'next'
import Start from '@/components/start'
import { index } from '@/lib/content'
import { Crumbs, meta, titled } from '@/lib/seo'
export const metadata: Metadata = meta('/start/', titled('Start from your project'), 'Your coding agent reads your project and fills in what you do today. An optional way to start.', '/agents/start.md')
export default function Page() { return <><Crumbs way={[['Start from your project', '/start/']]} /><Start index={index} /></> }
