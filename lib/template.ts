import { leafLevel, parentOf, levelFrom, levelId, LEVELS } from './levels.ts'
import { LINKS, ROOMS } from './rooms.ts'
import type { Answer, IndexEntry, Template } from './types.ts'

export const FORMAT = 'software-factory-template/1'
const OPEN = '<<<FACTORY-TEMPLATE'
const CLOSE = 'FACTORY-TEMPLATE>>>'
const KEYS = new Set(['id', 'status', 'suggested', 'choice', 'own', 'note', 'standard', 'more'])
const EXTRA = '## Also in my factory'

export const isDecided = (a?: Answer) => !!a && (a.picks.length > 0 || !!a.own?.trim() || !!a.skipped)
const isEmpty = (a: Answer) => !isDecided(a) && !a.note?.trim() && !a.standard?.trim()
const suggestion = (e: IndexEntry) => e.options.filter((o) => o.suggested).map((o) => o.name).join(' + ')

/** Drops empty lines around a text, never its indentation. */
const tidy = (s: string) => s.replace(/\r\n?/g, '\n').replace(/^(?:[ \t]*\n)+/, '').trimEnd()
const INTRO = [
  'This file says what my factory is meant to be. It describes the factory as it is now: change one, change the other.',
  'Undecided lines carry the guide\'s suggestion in square brackets. A suggestion is not my decision.',
]
const NOW = 'Not decided yet:', SMALL = 'Details, set to the guide\'s suggestion:', LATER = 'For a higher level:'

/** A small decision counts as set once the question it belongs to has an answer. */
const folded = (id: string, t: Template) => { const p = parentOf(id); return !!p && isDecided(t.answers[p]) }
/** The details of a question that was left out are left out with it. */
const moot = (id: string, t: Template) => { const p = parentOf(id); return !!p && !!t.answers[p]?.skipped }

function field(key: string, value?: string): string[] {
  const v = tidy(value ?? '')
  if (!v) return []
  if (!v.includes('\n') && v !== '|' && !/^\s/.test(v)) return [`- ${key}: ${v}`]
  return [`- ${key}: |`, ...v.split('\n').map((l) => `    ${l}`)]
}

export function renderTemplate(t: Template, index: IndexEntry[], site: string, date: string): string {
  const out = [
    '# My software factory', '', `format: ${FORMAT}`, `updated: ${date}`, `level: ${levelId(t.level ?? 1)}`, `guide: ${site}`, '',
    ...INTRO, '',
  ]
  for (const r of ROOMS) {
    out.push(`## ${r.n}. ${r.name}`, '', r.question, '')
    const entries = index.filter((e) => e.room === r.id)
    const open: IndexEntry[] = []
    for (const e of entries) {
      const a = t.answers[e.id]
      if (!a || isEmpty(a)) { if (!moot(e.id, t)) open.push(e); continue }
      out.push(`### ${e.name}`, `- id: ${e.id}`, `- status: ${a.skipped ? 'skipped' : isDecided(a) ? 'decided' : 'open'}`)
      if (!isDecided(a)) out.push(...field('suggested', suggestion(e)))
      for (const p of a.picks) out.push(`- choice: ${p}`)
      out.push(...field('own', a.own), ...field('note', a.note), ...field('standard', a.standard), `- more: ${site}/agents/${e.id}.md`, '')
    }
    for (const [head, list] of [[NOW, open.filter((e) => leafLevel(e.id) <= (t.level ?? 1) && !folded(e.id, t))], [SMALL, open.filter((e) => leafLevel(e.id) <= (t.level ?? 1) && folded(e.id, t))], [LATER, open.filter((e) => leafLevel(e.id) > (t.level ?? 1))]] as const) {
      if (list.length) out.push(head, '', ...list.map((e) => `- \`${e.id}\` ${e.name} [${suggestion(e)}]`), '')
    }
  }
  if (t.extra.trim()) out.push(EXTRA, '', t.extra.trim(), '')
  return out.join('\n')
}

/** Reads a template back, also after an agent edited it, and also when the whole prompt was pasted. What it cannot place, it keeps and says so. */
export function parseTemplate(text: string, index: IndexEntry[]): { template: Template; found: number; warnings: string[] } {
  let src = text.replace(/\r\n?/g, '\n')
  const o = src.lastIndexOf(`\n${OPEN}\n`), c = src.lastIndexOf(`\n${CLOSE}`)
  if (o >= 0 && c > o) src = src.slice(o + OPEN.length + 2, c)
  const byId = new Map(index.map((e) => [e.id, e]))
  const answers: Record<string, Answer> = {}
  const warnings: string[] = [], kept: string[] = []
  let extra = ''
  const x = src.search(new RegExp(`^${EXTRA}\\s*$`, 'm'))
  if (x >= 0) { extra = tidy(src.slice(x + EXTRA.length)); src = src.slice(0, x) }
  const level = levelFrom(/^level:\s*(\w+)/m.exec(src)?.[1]?.toLowerCase())
  const keep = (title: string, lines: string[], why: string) => {
    const body = tidy(lines.join('\n'))
    if (!body && !why) return
    kept.push(`**${title}**${body ? `\n${body}` : ''}`)
    warnings.push(`${why || `Some lines under "${title}" have no place in this format.`} They were kept under "${EXTRA.slice(3)}".`)
  }

  const readBlock = (title: string, lines: string[]) => {
    const fields: { key: string; lines: string[]; multi: boolean }[] = [], loose: string[] = []
    for (const line of lines) {
      const cur = fields.at(-1)
      const m = /^[-*] ([a-z]+):\s?(.*)$/i.exec(line)
      if (m && KEYS.has(m[1].toLowerCase())) { fields.push({ key: m[1].toLowerCase(), lines: m[2].trim() === '|' ? [] : [m[2].trim()], multi: m[2].trim() === '|' }); continue }
      if (cur?.multi && (/^ {4}/.test(line) || !line.trim())) { cur.lines.push(line.replace(/^ {4}/, '')); continue }
      if (cur && !loose.length && /^\s{2,}\S/.test(line)) { cur.lines.push(line.trim()); continue }
      if (line.trim() || loose.length) loose.push(line)
    }
    const get = (k: string) => { const f = fields.find((y) => y.key === k); return f && (tidy(f.lines.join('\n')) || undefined) }
    const id = get('id')?.replace(/`/g, ''), e = id ? byId.get(id) : undefined
    if (!e) { keep(title, lines, id ? `"${id}" is not a decision in this guide.` : `"${title}" has no id.`); return }
    const a: Answer = { picks: [] }
    const own = [get('own')].filter(Boolean) as string[]
    for (const f of fields.filter((y) => y.key === 'choice')) {
      const v = tidy(f.lines.join('\n')), hit = e.options.find((op) => op.name.toLowerCase() === v.toLowerCase())
      if (hit) { if (!a.picks.includes(hit.name)) a.picks.push(hit.name) }
      else if (v) { own.push(v); warnings.push(`${e.name}: "${v}" is not one of the options, so it was read as your own answer.`) }
    }
    if (own.length) a.own = own.join('\n')
    if (get('note')) a.note = get('note')
    if (get('standard')) a.standard = get('standard')
    if (get('status') === 'skipped') { if (a.picks.length || a.own) warnings.push(`${e.name}: marked as left out, but it has a choice. The choice was kept.`); else a.skipped = true }
    if (!isEmpty(a)) answers[e.id] = a
    if (loose.length) keep(e.name, loose, '')
  }

  let section = 'Top of the file', question = '', block: { title: string; lines: string[] } | null = null, loose: string[] = []
  const endBlock = () => { if (block) readBlock(block.title, block.lines); block = null }
  const endSection = () => { endBlock(); if (loose.some((l) => l.trim())) keep(section, loose, ''); loose = [] }
  for (const line of src.split('\n')) {
    const h2 = /^## (.*)$/.exec(line), h3 = /^### (.*)$/.exec(line)
    if (h2) { endSection(); section = h2[1].trim(); question = ROOMS.find((r) => `${r.n}. ${r.name}` === section)?.question ?? '' }
    else if (h3) { endBlock(); block = { title: h3[1].trim(), lines: [] } }
    else if (line.trim() === NOW || line.trim() === SMALL || line.trim() === LATER) endBlock()
    else if (block) (block as { lines: string[] }).lines.push(line)
    else if (!(line.trim() === question || INTRO.includes(line.trim()) || /^# My software factory|^(format|updated|level|guide):|^- `[\w.-]+` .*\]$/.test(line))) loose.push(line)
  }
  endSection()
  const found = Object.keys(answers).length
  // text that holds no template at all is not worth keeping
  if (!found && !level && !extra) return { template: { answers: {}, extra: '' }, found: 0, warnings: [] }
  return { template: { answers, extra: [extra, ...kept].filter(Boolean).join('\n\n'), ...(level ? { level } : {}) }, found, warnings }
}

export type Weak = { room: string; score: number; reasons: string[] }

/** Which room is defined worst. It judges the definition only, never how the factory runs. */
export function weakLinks(t: Template, all: IndexEntry[]): Weak[] {
  const index = all.filter((e) => (leafLevel(e.id) <= (t.level ?? 1) && !parentOf(e.id)) || isDecided(t.answers[e.id])) // only what your level shows
  const byId = new Map(index.map((e) => [e.id, e]))
  const decided = index.filter((e) => isDecided(t.answers[e.id]) && !t.answers[e.id].skipped)
  if (!decided.length) return []
  return ROOMS.map((r) => {
    const reasons: string[] = []
    let score = 0
    if (!isDecided(t.answers[r.first.leaf])) { score += 3; reasons.push('Its first question has no answer.') }
    const waiting = decided.filter((e) => e.deps.some((d) => byId.get(d)?.room === r.id && !isDecided(t.answers[d])))
    if (waiting.length) {
      score += Math.min(3, waiting.length)
      const names = waiting.slice(0, 2).map((e) => `"${e.name}"`).join(' and ')
      reasons.push(`You decided ${names}${waiting.length > 2 ? ` and ${waiting.length - 2} more` : ''}, which rest${waiting.length === 1 ? 's' : ''} on something still open here.`)
    }
    for (const e of decided.filter((d) => d.room === r.id)) {
      const a = t.answers[e.id]
      const clash = e.conflicts.find(([x, y]) => a.picks.includes(x) && a.picks.includes(y))
      if (clash) { score += 2; reasons.push(`${e.name}: "${clash[0]}" and "${clash[1]}" pull against each other.`) }
      const thin = e.options.find((o) => o.thin && a.picks.includes(o.name))
      if (thin && !a.note?.trim()) { score += 1; reasons.push(`${e.name}: little evidence for "${thin.name}", and no note on why you chose it.`) }
    }
    return { room: r.id, score, reasons }
  }).filter((w) => w.score > 0).sort((a, b) => b.score - a.score)
}

export function renderPrompt(t: Template, index: IndexEntry[], site: string, date: string): string {
  const weak = weakLinks(t, index)[0]
  const room = weak && ROOMS.find((r) => r.id === weak.room)
  return `Help me set up my software factory: the way coding agents take a change from an idea to production in my project.
I made my choices on ${site}, at the ${LEVELS[(t.level ?? 1) - 1].name.toLowerCase()} level. They are in the template at the end of this message.

Work in this order.

1. Save the template first.
Write everything between the two FACTORY-TEMPLATE markers, without the markers, to factory/template.md in this project. If this is not a project folder, ask me where it goes. If the file already exists, show me what would change before you replace it.

2. Read it, then look around.
Compare the template with this project: its tools, checks, docs and agent instructions. List what already exists, what is missing and what contradicts a choice. "Not decided yet" lines are suggestions from the guide, not my decisions. "Details" are small follow-ups I left at the guide's suggestion: use them, and tell me when one does not fit this project. Leave "For a higher level" lines alone for now.

3. Ask me what you need, in one batch.
Ask only what you cannot find out yourself. Give each question up to three answers, most likely first. Cover the connections my choices need, for example where tickets live, whether chat should be connected, and whether checks run in GitHub Actions or somewhere else. I type any login or secret myself.

4. Make a skill for this template.
Create it locally in this project, in the format your tool uses (for Claude Code: .claude/skills/factory-template/SKILL.md). It belongs to me, so write in what you know about me and this project. It must say:
- factory/template.md describes the factory as it is now. Any change to the factory changes the template in the same commit.
- Before changing a decision, read its "more" link and check it against what you know about this project. Then propose the change and wait for my yes.
- Keep the file's format (id, status, choice, own, note, standard), so that it can be pasted back into ${site}/output/ and edited there.
- Things the guide does not cover go under "${EXTRA.slice(3)}".

5. Propose the installation.
Show me a short plan: what you will add, in which files, and how each part is checked. Begin with the rooms I decided. Do not build anything before I agree, and ask again before anything that leaves this machine.

6. Name the weakest link.
When the installation is done, and again after the first real run, tell me which part of the template is defined worst and which one question would fix it. Judge the definition, not how well the run went.${room ? `\nThe site's own check points at ${room.name}: ${weak.reasons[0]}` : ''}

To read more:
- Guide for agents, with one file per decision: ${site}/llms.txt
- Research notebook (NotebookLM): ${LINKS.notebook}
- The book, if you have Trove: ${LINKS.trove}

${OPEN}
${renderTemplate(t, index, site, date)}
${CLOSE}
`
}
