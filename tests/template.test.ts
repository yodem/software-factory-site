import { expect, test } from 'vitest'
import { index } from '../lib/content.ts'
import { parseTemplate, renderPrompt, renderTemplate, weakLinks } from '../lib/template.ts'
import { leafLevel } from '../lib/levels.ts'
import type { Template } from '../lib/types.ts'

const site = 'https://example.test'
const empty: Template = { level: 3, answers: {}, extra: '' }
const full: Template = {
  level: 2,
  extra: 'We also have a nightly job.\n\n## Its own heading\n- id: not.real',
  answers: Object.fromEntries(index.map((e, i) => [e.id, i % 7 === 0 ? { picks: [], skipped: true }
    : { picks: e.options.slice(0, 1 + (i % 2)).map((o) => o.name), own: i % 3 ? undefined : 'Our way: first\nsecond\n\n### looks like a heading\n- id: x.y',
      note: i % 4 ? 'Because: it - fits | us'  : undefined, standard: i % 5 ? undefined : i % 2 ? '|' : '    code\n  x' }])),
}
const tidy = (t: Template) => JSON.parse(JSON.stringify(t))

test('a full template survives the round trip', () => {
  const r = parseTemplate(renderTemplate(full, index, site, '2026-12-29'), index)
  expect(r.warnings).toEqual([])
  expect(r.template).toEqual(tidy(full))
})
test('the whole prompt can be pasted back too', () => {
  expect(parseTemplate(renderPrompt(full, index, site, '2026-12-29'), index).template).toEqual(tidy(full))
})
test('an empty template lists every decision as open and invents no answer', () => {
  const md = renderTemplate(empty, index, site, '2026-12-29')
  for (const e of index) expect(md).toContain(`\`${e.id}\``)
  expect(md).not.toContain('- choice:')
  expect(parseTemplate(md, index).found).toBe(0)
})
test('edits by an agent are kept: a new choice, an unknown entry', () => {
  const md = `## 3. Plan\n### Validation defined first\n- id: \`spec.validation-first\`\n- status: decided\n- choice: Our own checklist\n### Nightly job\n- id: custom.job\n- note: runs at 2\n`
  const r = parseTemplate(md, index)
  expect(r.template.answers['spec.validation-first']).toEqual({ picks: [], own: 'Our own checklist' })
  expect(r.template.extra).toContain('runs at 2')
  expect(r.warnings).toHaveLength(2)
})
test('the template lists Setup first, without a number', () => {
  const md = renderTemplate(empty, index, site, 'd')
  expect(md.match(/^## .*/gm)!.slice(0, 2)).toEqual(['## Setup', '## 1. Intake']); expect(md).not.toMatch(/\d\. Setup/)
})
test('a template saved before the two new questions still loads, and leaves them open', () => {
  // written out as the live version writes it: the old room numbers, and no word of the new questions
  const old = `# My software factory

format: software-factory-template/1
updated: 2026-12-01
level: beginner
guide: https://software-factory-site.vercel.app

This file says what my factory is meant to be. When the factory changes, this file changes too.
A "today" line says how we work now. A "standard" line says how we want it from now on.
Undecided lines carry the guide's suggestion in square brackets. A suggestion is not my decision.

## 1. Intake

How should work get in?

### Ticket template
- id: intake.ticket-template
- status: decided
- choice: Problem / Idea / Direction
- more: https://software-factory-site.vercel.app/agents/intake.ticket-template.md

Not decided yet:

- \`intake.source-connectors\` Source connectors [Chat-first gateway]

## 9. Setup

What should every other room be able to count on?

### Map file
- id: context.map-file
- status: decided
- choice: Short index map pointing to docs
- more: https://software-factory-site.vercel.app/agents/context.map-file.md
`
  const r = parseTemplate(old, index)
  expect(r.warnings).toEqual([])
  expect(r.template).toEqual({ level: 1, extra: '', answers: { 'intake.ticket-template': { picks: ['Problem / Idea / Direction'] }, 'context.map-file': { picks: ['Short index map pointing to docs'] } } })
})
test('text that is not a template gives nothing', () => expect(parseTemplate('hello', index).found).toBe(0))
test('a note without a choice stays open', () => {
  const t = { level: 3 as const, answers: { 'spec.validation-first': { picks: [], note: 'ask Dana' } }, extra: '' }
  const md = renderTemplate(t, index, site, 'd')
  expect(md).toContain('- status: open')
  expect(parseTemplate(md, index).template).toEqual(t)
})
test('weak link: silent with no answers, names an unanswered room, clears when all is set', () => {
  expect(weakLinks(empty, index)).toEqual([])
  const one = { level: 3 as const, answers: { 'spec.validation-first': { picks: [index.find((e) => e.id === 'spec.validation-first')!.options[0].name] } }, extra: '' }
  expect(weakLinks(one, index).map((w) => w.room)).not.toContain('plan')
  expect(weakLinks(one, index)).toHaveLength(8)
  const all = { level: 3 as const, extra: '', answers: Object.fromEntries(index.map((e) => [e.id, { picks: [e.options.find((o) => o.suggested)!.name], note: 'why' }])) }
  expect(weakLinks(all, index)).toEqual([])
})
test('nothing an agent writes is lost', () => {
  const md = renderTemplate(full, index, site, 'd').replace('## 4. Build\n', '## 4. Build\n\nWe build on Tuesdays.\n')
    .replace('- id: spec.validation-first\n', '- id: spec.validation-first\n- owner: Dana\n') + ''
  const r = parseTemplate(`${md.split('## Also')[0]}### Release train\nLeaves at noon.\n`, index)
  for (const x of ['We build on Tuesdays.', 'owner: Dana', 'Release train', 'Leaves at noon.']) expect(r.template.extra).toContain(x)
  expect(r.warnings).toHaveLength(3)
  expect(r.template.answers).toEqual(tidy(full).answers)
})
test('an indented second line belongs to the field above it', () => {
  expect(parseTemplate('### A\n- id: spec.validation-first\n- note: one\n  two\n', index).template.answers['spec.validation-first'].note).toBe('one\ntwo')
})
test('the weak link looks only at your level', () => {
  const t: Template = { level: 1, extra: '', answers: Object.fromEntries(index.filter((e) => leafLevel(e.id) === 1).map((e) => [e.id, { picks: [e.options.find((o) => o.suggested)!.name], note: 'why' }])) }
  expect(weakLinks(t, index)).toEqual([])
  expect(weakLinks({ level: 1, extra: '', answers: { 'spec.validation-first': { picks: [], skipped: true } } }, index)).toEqual([])
})
test('a folded detail follows its question, and stays out of the open list', () => {
  const id = 'verification.verify-entrypoint', small = 'verification.mechanical-checks-outside-llm'
  const md = renderTemplate({ level: 2, extra: '', answers: { [id]: { picks: [index.find((e) => e.id === id)!.options[0].name] } } }, index, site, 'd')
  const verify = md.split('## 5. ')[1].split('## 6. ')[0]
  expect(verify.split("Details, set to the guide's suggestion:")[1]).toContain(small)
  const r = parseTemplate(md, index); expect(r.warnings).toEqual([]); expect(r.found).toBe(1)
})
test('leaving a question out leaves its details out too', () => {
  const md = renderTemplate({ level: 2, extra: '', answers: { 'verification.verify-entrypoint': { picks: [], skipped: true } } }, index, site, 'd')
  expect(md).not.toContain('verification.mechanical-checks-outside-llm')
})
test('a choice an agent adds to a left-out entry counts, and is reported', () => {
  const o = index.find((e) => e.id === 'spec.validation-first')!.options[0].name
  const r = parseTemplate(`### A\n- id: spec.validation-first\n- status: skipped\n- choice: ${o}\n`, index)
  expect(r.template.answers['spec.validation-first']).toEqual({ picks: [o] }); expect(r.warnings).toHaveLength(1)
})
