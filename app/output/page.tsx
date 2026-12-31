import type { Metadata } from 'next'
import Output from '@/components/output'
import { index } from '@/lib/content'
import { Crumbs, meta, titled } from '@/lib/seo'
export const metadata: Metadata = meta('/output/', titled('Your template'), 'Copy one prompt into your coding agent. It holds every choice you made.')
export default function Page() { return <><Crumbs way={[['Your template', '/output/']]} /><Output index={index} /></> }
