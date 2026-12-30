import type { Metadata } from 'next'
import Start from '@/components/start'
import { index } from '@/lib/content'
export const metadata: Metadata = { title: 'Start from your project', description: 'Optional. Your coding agent reads your project and fills in what you do today.' }
export default function Page() { return <Start index={index} /> }
