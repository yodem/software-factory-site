import { path } from './levels.ts'
import { LISTED, ROOMS, titleOf } from './rooms.ts'
import { NOW } from './starter.ts'
import { CLOSE, OPEN, isDecided, parseTemplate } from './template.ts'
import type { Answer, IndexEntry, Template } from './types.ts'

const FIRST = 'Look at this project and tell me how we work today.'
const EXAMPLES = [
  { id: 'verification.verify-entrypoint', option: 'Per-repo verify script', today: 'Example: one script runs lint, types and tests, and CI calls it. Seen in scripts/verify.sh.' },
  { id: 'merge_gates.unattended-merge-graduation', today: 'Example: some small changes merge without a review, with no written rule. Seen in the git history.' },
]
const flat = (s?: string) => (s ?? '').replace(/\s+/g, ' ').trim()
const heading = (id: string) => { const r = ROOMS.find((x) => x.id === id)!; return `## ${titleOf(r)}` }

/** The questions the agent is asked about: every one that is a question of its own. Small details follow the question they belong to. */
export const startQuestions = (index: IndexEntry[]) => { const ids = new Set(path(3)); return index.filter((e) => ids.has(e.id)) }

/** The prompt that lets an agent describe a project in the template's own format. */
export function renderStart(index: IndexEntry[], site: string): string {
  const example = EXAMPLES.flatMap((x) => { const e = index.find((y) => y.id === x.id); return e ? [[heading(e.room), `### ${e.name}`, `- id: ${e.id}`, ...(x.option ? [`- choice: ${x.option}`] : []), `- today: ${x.today}`].join('\n')] : [] }).join('\n\n')
  const list = LISTED.flatMap((r) => { const l = index.filter((e) => e.room === r.id); return l.length ? [[heading(r.id), ...l.map((e) => `- \`${e.id}\` ${e.name}\n  Options: ${e.options.map((o) => `"${o.name}"`).join(', ')}`)].join('\n')] : [] }).join('\n\n')
  return `${FIRST} I will paste your answer into ${site}/start/, a guide for setting up a software factory: the way coding agents take a change from an idea to production.

Only read. Do not create, change or delete anything, do not install anything, and do not run anything that could change something.

Where to look:
- the README, the docs and the instructions for agents, such as AGENTS.md or CLAUDE.md
- the CI setup, the scripts, the tests and the release files
- signs of where tickets and team chat live
- the git history: branches, how changes merge, who reviews

How to answer each question below:
- "today" is one or two sentences on what happens now, with the file or place where you saw it.
- "choice" is an option that matches what the project does today. Add it only when it clearly matches, and copy the option's name exactly. Use one line for each option that matches. When it is not clear, or only a part of the option matches, write only "today".
- When you looked and the project clearly has nothing for a question, write "today: Nothing yet." and where you looked. When you cannot tell, leave the whole question out.
- Never guess, and do not give advice. I decide later how I want it.
- Never include passwords, keys or other secrets, names of people or customers, or private data. Do not open files that hold secrets, such as .env.
- To see what every question and option means, one line each, read ${site}/agents/options.md

Give the answer as one code block in exactly this format, with both marker lines. This is an example, not my project:

${OPEN}
${example}
${CLOSE}

After the code block, list up to five questions that only a person can answer, the most important first.

The questions, with their ids and options:

${list}
`
}

export type Merged = { template: Template; filled: number; today: number; kept: number }

/** Adds what is new. Whatever the person already filled in stays; `kept` counts the questions where that happened. */
export function mergeTemplate(mine: Template, theirs: Template): Merged {
  const answers = { ...mine.answers }
  let filled = 0, today = 0, kept = 0
  for (const [id, b] of Object.entries(theirs.answers)) {
    const a = answers[id] ?? { picks: [] }, next = { ...a }, had = isDecided(a), gives = isDecided(b)
    let stayed = had && gives
    if (gives && !had) { next.picks = b.picks; next.own = b.own; next.skipped = b.skipped; filled++ }
    if (b.today?.trim()) { if (a.today?.trim()) stayed = true; else { next.today = b.today; today++ } }
    if (b.standard?.trim()) { if (a.standard?.trim()) stayed = true; else next.standard = b.standard }
    // a note explains a choice, so it only comes along when its choice does
    if (b.note?.trim() && !(had && gives)) { if (a.note?.trim()) stayed = true; else next.note = b.note }
    if (stayed) kept++
    answers[id] = next
  }
  const more = theirs.extra.trim(), extra = !more || mine.extra.includes(more) ? mine.extra : [mine.extra.trim(), more].filter(Boolean).join('\n\n')
  const level = mine.level ?? theirs.level
  return { template: { answers, extra, ...(level ? { level } : {}) }, filled, today, kept }
}

/** What the project does today is not yet what the person wants: an option that matches becomes a remark about today, and the question stays open. */
const asToday = (a: Answer): Answer => { const names = [...a.picks, ...(a.own?.trim() ? [a.own.trim().replace(/\n+/g, ' ')] : [])]; return { picks: [], today: [names.length ? NOW + names.join(' + ') : '', a.today ?? ''].filter(Boolean).join('\n') } }

export type Read = { problem: string } | (Merged & { problem?: undefined; warnings: string[] })

/** Reads what the agent gave back and adds it to what is already there. */
export function readStart(text: string, index: IndexEntry[], mine: Template): Read {
  const r = parseTemplate(text, index), examples = new Set(EXAMPLES.map((x) => flat(x.today)))
  const answers = Object.fromEntries(Object.entries(r.template.answers).filter(([, a]) => !examples.has(flat(a.today))))
  if (!Object.keys(answers).length) {
    return { problem: flat(text).includes(FIRST) ? 'This is the prompt itself. Give it to your agent first, then paste what it gives back.' : 'No answers were found in this text. Paste the whole code block your agent gave you.' }
  }
  const now = Object.fromEntries(Object.entries(answers).filter(([, a]) => !a.skipped).map(([id, a]) => [id, asToday(a)]).filter(([, a]) => (a as Answer).today))
  return { ...mergeTemplate(mine, { ...r.template, answers: now }), warnings: r.warnings }
}
