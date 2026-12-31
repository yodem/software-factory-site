import type { Metadata } from 'next'
import { Overpass, Overpass_Mono } from 'next/font/google'
import type { ReactNode } from 'react'
import Consent, { Foot } from '@/components/analytics'
import Factory from '@/components/factory'
import Header from '@/components/header'
import { SITE } from '@/lib/seo'
import './globals.css'

const sans = Overpass({ subsets: ['latin'], variable: '--sans' })
const mono = Overpass_Mono({ subsets: ['latin'], variable: '--mono' })
// Each page brings its own; these are left for the address that is not there.
export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: 'Page not found · Software factory',
  description: 'The address does not match a room or a decision. Go back to the factory and pick a station.',
  // Search Console: every page carries it, since no page names its own
  ...(process.env.GOOGLE_SITE_VERIFICATION && { verification: { google: process.env.GOOGLE_SITE_VERIFICATION } }),
}
const theme = `try{var t=localStorage.getItem('theme');if(t)document.documentElement.dataset.theme=t;if(location.pathname==='/'&&localStorage.getItem('view')==='doc')location.replace('/doc/'+location.search)}catch(e){}`

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en" className={`${sans.variable} ${mono.variable}`} suppressHydrationWarning>
    <head><script dangerouslySetInnerHTML={{ __html: theme }} /></head>
    <body><a className="skip" href="#main">Skip to content</a><Header /><Consent /><Factory />{children}<Foot /></body>
  </html>
}
