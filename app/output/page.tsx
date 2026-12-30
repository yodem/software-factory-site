import type { Metadata } from 'next'
import Output from '@/components/output'
import { index } from '@/lib/content'
export const metadata: Metadata = { title: 'Your template', description: 'Copy one prompt into your coding agent. It holds every choice you made.' }
export default function Page() { return <Output index={index} /> }
