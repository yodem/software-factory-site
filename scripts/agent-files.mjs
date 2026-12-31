// Writes the guide as plain files for agents: one per decision, one per room, home, start and the full guide, llms.txt, llms-full.txt, sitemap.xml and robots.txt.
import fs from 'node:fs'
import { data, decisions, decisionById, byRoom, index, topicChoices, topicInfo, topicStandard } from '../lib/content.ts'
import { DETAILS, leafLevel, levelId, parentOf } from '../lib/levels.ts'
import { PLAIN } from '../lib/plain.ts'
import { WHAT } from '../lib/seo.ts'
import { standardOf, writtenHere } from '../lib/standards.ts'
import { renderStart, startQuestions } from '../lib/start.ts'
import { FORMAT } from '../lib/template.ts'
import { LINKS, LISTED, ROOMS, TOPIC_NAMES, titleOf } from '../lib/rooms.ts'

const site = (process.env.SITE_URL || 'http://localhost:3000').replace(/\/$/, '')
const stop = (why) => { console.error(why); process.exit(1) }
if (process.env.VERCEL_ENV === 'production' && !process.env.SITE_URL) stop('SITE_URL is not set on Vercel: the pages would name localhost. Set it in the project environment.')
if (!process.env.SITE_URL) console.warn('SITE_URL is not set: the sitemap and llms.txt point at localhost.')
// vercel.json names the public host itself, so the two must agree
if (site.startsWith('https:')) {
  const other = JSON.parse(fs.readFileSync('vercel.json', 'utf8')).headers.flatMap((r) => r.headers).filter((h) => h.key === 'Link').map((h) => /<([^>]+)>/.exec(h.value)[1]).filter((u) => new URL(u).host !== new URL(site).host)
  if (other.length) stop(`SITE_URL is ${site}, but ${other.length} Link headers in vercel.json name another host, such as ${other[0]}. Change them to ${new URL(site).host}.`)
}
fs.rmSync('public/agents', { recursive: true, force: true })
fs.mkdirSync('public/agents', { recursive: true })
const read = (id) => fs.readFileSync(`public/agents/${id}.md`, 'utf8').trim()
const list = (xs) => xs.map((x) => `- ${x}`).join('\n')
const refs = (xs) => list(xs.map((s) => `${s.title}${s.url && s.url !== s.title ? ` ${s.url}` : ''}${s.supports ? ` (${s.supports})` : ''}${s.grade ? ` [${s.grade}]` : ''}`))
const flat = (v) => (v && typeof v === 'object' ? Object.entries(v).map(([k, x]) => (k === 'example' ? x : `${k.replace(/_/g, ' ')}: ${x}`)).join(' ') : v)
const pairs = (o) => list(Object.entries(o).map(([k, v]) => `${k.replace(/_/g, ' ')}: ${flat(v)}`))
const std = (s) => ['Depth:', pairs(s.depth), '', 'Done when:', list(s.done_when), '', 'Made by:', pairs(s.made_by), '', `The agent needs: ${s.agent_needs}`, '', `The person sees: ${s.runner_sees}`].join('\n')

for (const d of decisions) {
  const own = writtenHere(d.id) && standardOf(d)
  const parts = [`# ${d.name}`, `id: ${d.id}\nquestion: ${ROOMS.find((r) => r.first.leaf === d.id)?.first.ask ?? PLAIN[d.id].ask}\nroom: ${ROOMS.find((r) => r.id === d.room).name}\npart: ${TOPIC_NAMES[d.topic]}\nlevel: ${levelId(leafLevel(d.id))}${parentOf(d.id) ? `\ndetail of: ${parentOf(d.id)}` : ''}${DETAILS[d.id] ? `\ndetails: ${DETAILS[d.id].join(', ')}` : ''}\nstage: ${d.phase}\nmaturity: ${d.maturity}\npage: ${site}/guide/${d.room}/${d.slug}/`, d.summary,
    `## What it is\n\n${d.explanation}`, `## Suggestion\n\n${d.recommendation}\n\n${d.why}`, '## Options',
    ...d.options.map((o) => [`### ${o.name}${o.suggested ? ' (suggested)' : ''}`, o.what, `Good when: ${o.fits}`, `For:\n${list(o.pros)}`, `Against:\n${list(o.cons)}`,
      o.steps.length && `How to do it:\n${o.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}`, o.pitfalls.length && `Watch out for:\n${list(o.pitfalls)}`, o.example && `Example: ${o.example.who}: ${o.example.what} ${o.example.url ?? ''}`,
      o.howSources.length && `Sources for the steps:\n${refs(o.howSources)}`, o.failsWhen && `Fails when: ${o.failsWhen}`, `Evidence${o.thin ? ' (thin)' : ''}:\n${o.sources.length ? refs(o.sources) : '- none'}`, o.against.length && `Sources against:\n${list(o.against.map((a) => `${a.claim} ${a.source}`))}`].filter(Boolean).join('\n\n')),
    d.combines.length && `Go together:\n${list(d.combines.map((c) => `${c[0]} + ${c[1]}: ${c[2] ?? ''}`))}`, d.conflicts.length && `Do not go together:\n${list(d.conflicts.map((c) => `${c[0]} / ${c[1]}: ${c[2] ?? ''}`))}`,
    `## Example\n\n${d.example}`, `## Capture what exists first\n\n${d.currentState}`, `## Pitfalls\n\n${list(d.pitfalls)}`, `## By size of team\n\n${list(d.specifics.map((s) => `${s.scope}: ${s.note}`))}`,
    `## Measure it\n\n${list(d.metrics.map((m) => `${m.name}: ${m.how_measured} Baseline: ${m.baseline}. Target: ${m.target}.`))}`,
    d.standard && `## Starting standard: ${d.standard.artifact_name}\n\n${d.standard.artifact}\n\n${list(d.standard.rules.map((r) => `${r.field}: ${r.rule} Why: ${r.why} Apply: ${r.apply}`))}\n\n${std(d.standard)}`,
    own && `## Starting standard: ${own.name}\n\n${own.starter}\n\n${list(own.rules.map(([f, r]) => `${f}: ${r}`))}${own.right ? `\n\nDepth:\n${list([`too shallow: ${own.shallow}`, `right: ${own.right}`, `too deep: ${own.deep}`])}` : ''}`,
    d.openChoices.length && `## Still open\n\n${list(d.openChoices.map((c) => `${c.question} ${c.note}`))}`,
    (d.dependsOn.length || d.prerequisites.length) && `## Settle first\n\n${list([...new Set([...d.dependsOn, ...d.prerequisites])].map((x) => `${x} ${site}/agents/${x}.md`))}`,
    `## Who does it\n\n${list(d.whoDoesIt.map((w) => `${w.who}: ${w.what} ${w.url ?? ''}`))}`, `## Sources\n\n${refs(d.sources)}`].filter(Boolean)
  fs.writeFileSync(`public/agents/${d.id}.md`, parts.join('\n\n') + '\n')
}
fs.writeFileSync('public/agents/options.md', ['# Every question and option, one line each', `page: ${site}/guide/`, ...decisions.map((d) => `## ${d.name}\n\n- id: ${d.id}\n- level: ${levelId(leafLevel(d.id))}\n- question: ${PLAIN[d.id].ask}\n\n${list(d.options.map((o) => `"${o.name}": ${PLAIN[d.id].options[o.name]?.what ?? o.what}`))}`)].join('\n\n') + '\n')
const stillOpen = (s, extra) => { const all = [...s.open_choices.map((c) => `${c.question} ${c.recommendation ?? ''}`), ...extra.filter((c) => !s.open_choices.some((x) => x.question === c.question)).map((c) => `${c.question} ${c.note ?? ''}`)]; return all.length > 0 && `Still open:\n${list(all)}` }
for (const r of ROOMS) fs.writeFileSync(`public/agents/${r.id}.md`, [`# ${titleOf(r)}: ${r.question}`, `page: ${site}/guide/${r.id}/`, r.about, `First question: ${r.first.ask} (${site}/agents/${r.first.leaf}.md)`,
  ...r.topics.map((t) => { const s = topicStandard(t); return [`## ${TOPIC_NAMES[t]}`, topicInfo(t).blurb, list(byRoom(r.id).filter((d) => d.topic === t).map((d) => `[${d.name}](${site}/agents/${d.id}.md): ${d.summary}`)), `### Standard for this part\n\n${s.artifact}\n\nRequired fields:\n${list(s.required_fields)}\n\n${std(s)}`, `Sources:\n${refs(s.sources)}`, stillOpen(s, topicChoices(t))].filter(Boolean).join('\n\n') })].join('\n\n') + '\n')

const first = decisionById.get(ROOMS[0].first.leaf)
const HOW = `## How an agent uses this site

No browser is needed.

1. Read ${site}/agents/options.md: every question, its id, its level and its options. The whole guide is in one file at ${site}/llms-full.txt.
2. Compare the options with the project: its tools, checks, docs and agent instructions.
3. Ask the person. Give your suggestion and why, and let them decide. Start with the beginner questions.
4. Write their answers to factory/template.md in their project, in this shape. "choice" is the option's full name from options.md, one line each; "own" is an answer in their words; status is decided, open or skipped.

\`\`\`
# My software factory

format: ${FORMAT}
level: beginner

### ${first.name}
- id: ${first.id}
- status: decided
- choice: ${first.options.find((o) => o.suggested).name}
- note: why the person chose it
\`\`\`
`
const llms = `# Build your own software factory

> A guide to the ${decisions.length} decisions behind a software factory: how coding agents take a change from idea to production. Eight stations and Setup, one first question in each.

${HOW}
A person makes choices on the site and exports them as factory/template.md. Before you change a decision in that file, read its file here and compare the options with what you know about the person and the project.
Small decisions are folded into a bigger one ("detail of"). They stand at the guide's suggestion unless the person changed them.
"Suggested" marks the guide's default, not the person's choice. Evidence is graded; "thin" means little support.

## Rooms

${list(LISTED.map((r) => `[${r.name}](${site}/agents/${r.id}.md): ${r.question}`))}

## Decisions

- [All questions and options on one page](${site}/agents/options.md)
${list(decisions.map((d) => `[${d.name}](${site}/agents/${d.id}.md): ${d.summary}`))}

## More

- [Research notebook in NotebookLM](${LINKS.notebook}): the sources behind 110 of the ${decisions.length} decisions
- [The book in Trove](${LINKS.trove}): a summary for agents with Trove; it holds 110 of the ${decisions.length} decisions (not intake.raw-idea or intake.goals)
- [Rollout order and starting measures](${site}/guide/): for people
`
fs.writeFileSync('public/llms.txt', llms)
const o = data.overview
const background = [
  `## The idea\n\n${o.thesis}`, ...o.sections.slice(1).map((s) => `## ${s.heading}\n\n${s.body_md}`),
  ...['docs', 'feedback'].map((k) => `## ${data.deep_dives[k].title}\n\n${data.deep_dives[k].intro_md}`),
  `## The big choices, with a default\n\n${list(o.decisions.map((d) => `${d.question} ${d.default} ${d.why}`))}`,
  `## A rollout order\n\n${list(o.phases.map((p) => `${p.name}: ${p.goal} Decisions: ${p.leaves.join(', ')}. Move on when: ${p.exit_criteria}`))}`,
  `## Measure first\n\n${o.stage0.intro_md}\n\n${list(o.stage0.metrics.map((m) => `${m.name}: ${m.how_measured} Baseline: ${m.baseline}. Decision: ${m.leaf}`))}`]
fs.writeFileSync('public/llms-full.txt', [llms.split('\n## Rooms')[0], ...background,
  ...LISTED.flatMap((r) => [read(r.id), ...byRoom(r.id).map((d) => read(d.id))])].join('\n\n') + '\n')
// The pages that are not about one room or decision, each as itself
const copy = (name, title, path, parts) => fs.writeFileSync(`public/agents/${name}.md`, [`# ${title}`, `page: ${site}${path}`, ...parts].join('\n\n') + '\n')
copy('home', 'Build your own software factory', '/', [WHAT, `Pick a station, or start at the first: ${site}/${first.room}/${first.slug}/`, list(LISTED.map((r) => `[${titleOf(r)}](${site}/${r.id}/): ${r.question}`))])
copy('guide', 'Full guide', '/guide/', [`Everything behind the eight stations and Setup: ${decisions.length} decisions, each with its options, sources, how-to steps and measures.`,
  `## By room\n\n${list(LISTED.map((r) => `[${titleOf(r)}](${site}/agents/${r.id}.md): ${byRoom(r.id).length} decisions`))}`, ...background,
  `## Where it comes from\n\nThe [research notebook](${LINKS.notebook}) holds the sources, and the [book in Trove](${LINKS.trove}) holds the summary. Agents can start at ${site}/llms.txt.`])
copy('start', 'Start from your project', '/start/', ['This is optional. Your coding agent looks at your project and fills in what you do today. How you want to work from now on stays your choice.',
  '## 1. Copy this into your coding agent, in your project folder', `\`\`\`\n${renderStart(startQuestions(index), site)}\`\`\``,
  `## 2. Paste what it gives back\n\nPaste it at ${site}/start/. Nothing is decided for you, and ${process.env.NEXT_PUBLIC_GA_ID ? 'what you paste stays in your browser' : 'your answers stay in your browser'}.`])
const pages = ['/', '/start/', '/doc/', '/guide/', '/output/', '/privacy/', ...ROOMS.flatMap((r) => [`/${r.id}/`, `/guide/${r.id}/`]), ...decisions.flatMap((d) => [`/${d.room}/${d.slug}/`, `/guide/${d.room}/${d.slug}/`])]
fs.writeFileSync('public/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map((p) => `<url><loc>${site}${p}</loc></url>`).join('\n')}\n</urlset>\n`)
fs.writeFileSync('public/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${site}/sitemap.xml\n`)
console.log(`${decisions.length} decision files, ${ROOMS.length} room files, ${pages.length} pages in the sitemap (${data.meta.date} content)`)
