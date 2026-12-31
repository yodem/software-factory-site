// What a search engine, a share card and an answer engine read about each page. One place, so that titles and descriptions are shortened one way.
import type { Metadata } from 'next'
import { createElement } from 'react'

export const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
export const NAME = 'Software factory'
/** Said on home and at the top of the document: two sentences that stand on their own. */
export const WHAT = 'A software factory is how coding agents take a change from an idea to production. It has stations to plan, build, check and ship it, with rules for when a person decides.'

/** 30 to 60 characters, the main words first. The brand, or a few words more, only where they fit. */
export const titled = (main: string, tail = ': options and evidence') =>
  [`${main} · ${NAME}`, `${main}${tail} · ${NAME}`, `${main}${tail}`].find((t) => t.length >= 30 && t.length <= 60) ?? main

/** Questions too long for a title, asked in fewer words. */
export const SHORT_ASK: Record<string, string> = {
  'product.prototype-and-brief': 'What should an approved idea look like before planning?',
  'product.decision-flow': 'How are product decisions made while agents keep working?',
  'review.team-review-book': 'How should review findings become rules for later reviews?',
  'deploy.release-gates-flags-telemetry': 'Must a project have a tested way back before it releases?',
  'learning.retro-context-prs': 'How should your corrections reach the files agents read?',
  'evals.scaffold-rollback': 'When should you remove workarounds a new model can skip?',
  'context.enforcement': 'Which rules should code enforce, and which are only written?',
  'context.factory-plugin-shape': 'What should projects share, and what should each keep?',
  'environment.agent-hosts': 'How to split work between laptop, servers and cloud?',
  'environment.agents-platform-runtime': 'Should the factory run on your machines or a shared one?',
  'security.must-never-hooks': 'How should rules agents must never break be enforced?',
  'baseline.baseline-snapshot': 'How should you record your numbers before you start?',
  'baseline.improvement-scorecard': 'How should you decide whether to keep a factory change?',
}
/** Summaries too long for a description, said shorter. */
export const SHORT_SUMMARY: Record<string, string> = {
  'orchestration_model.workflow-shapes': 'Pick the structure of each workflow, such as a pipeline, routing, fan-out, a bounded loop or adversarial verification.',
  'environment.parallel-harness-hygiene': 'Permissions, exit codes, shared remote state and attribution behave alike on every run, so no green result hides a harness fault.',
}

const bare = (s: string) => s.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*`]/g, '').trim()
export const sentences = (s: string) => bare(s).split(/(?<=[.?!]["”’)]?)\s+/)
/** Whole sentences while they fit in 160 characters; if that leaves less than 70, the first of the extras that fits. */
export function described(parts: string[], ...extras: string[]) {
  let out = ''
  for (const p of parts) { const next = out ? `${out} ${p}` : p; if (next.length > 160) break; out = next }
  if (out.length < 70) { const x = extras.find((e) => out.length + e.length < 160); if (x) out = `${out} ${x}`.trim() }
  return out
}
/** A question page is described by the answers it offers. */
export function choices(names: string[], suggested: string[]) {
  const all = `Your options: ${names.map(bare).join('; ')}.`
  const list = all.length <= 160 ? all : `${names.length} ways to answer, from “${bare(names[0])}” to “${bare(names.at(-1)!)}”.`
  return described([list, ...(suggested.length ? [`Suggested: ${suggested.map(bare).join(' and ')}.`] : [])], 'See what each one is good for, then pick.')
}

const PICTURE = { url: `${SITE}/og.png`, width: 1200, height: 630, alt: 'Build your own software factory, over a picture of the factory at dusk' }
/** `file` is the Markdown copy of the page for agents. A page that has none names none. */
export function meta(path: string, title: string, description: string, file?: string, type: 'website' | 'article' = 'website'): Metadata {
  const url = SITE + path
  return {
    title, description, alternates: { canonical: url, ...(file && { types: { 'text/markdown': SITE + file } }) },
    openGraph: { title, description, url, type, siteName: NAME, images: [PICTURE] },
    twitter: { card: 'summary_large_image', title, description, images: [PICTURE.url] },
  }
}

/** Structured data in the server HTML. `<` is escaped, so no text can close the script. */
export const Ld = ({ data }: { data: object }) => createElement('script', { type: 'application/ld+json', dangerouslySetInnerHTML: { __html: JSON.stringify({ '@context': 'https://schema.org', ...data }).replace(/</g, '\\u003c') } })
/** The way down from home: each name is one the page shows. */
export const Crumbs = ({ way }: { way: [name: string, path: string][] }) => createElement(Ld, { data: { '@type': 'BreadcrumbList', itemListElement: [[NAME, '/'], ...way].map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + path })) } })
