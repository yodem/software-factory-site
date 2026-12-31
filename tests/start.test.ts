import { isNow } from '../lib/starter'
import { expect, test } from 'vitest'
import { index } from '../lib/content.ts'
import { path } from '../lib/levels.ts'
import { mergeTemplate, readStart, renderStart, startQuestions } from '../lib/start.ts'
import { parseTemplate, renderPrompt, renderTemplate } from '../lib/template.ts'
import type { Template } from '../lib/types.ts'

const site = 'https://example.test', none: Template = { answers: {}, extra: '' }
const spec = 'spec.validation-first', check = 'verification.verify-entrypoint'
const block = `## 3. Plan
### Validation defined first
- id: ${spec}
- today: Tests are written after the code. Seen in tests/.

## 5. Verify
### Single verify entry point
- id: ${check}
- choice: Per-repo verify script
- today: One script runs it all. Seen in scripts/check.sh.`
const want = { [spec]: { picks: [], today: 'Tests are written after the code. Seen in tests/.' }, [check]: { picks: ['Per-repo verify script'], today: 'One script runs it all. Seen in scripts/check.sh.' } }

test('"today" survives the round trip, one line or many, and stands before the standard', () => {
  const t: Template = { level: 3, extra: '', answers: Object.fromEntries(index.map((e, i) => [e.id, { picks: i % 2 ? [e.options[0].name] : [], today: ['one line', 'two\n\n### lines\n- id: x.y\n```\n---', '|', '  indented'][i % 4], ...(i % 3 ? { standard: 'S\n```\nx\n```' } : {}) }])) }
  const md = renderTemplate(t, index, site, 'd'), r = parseTemplate(md, index)
  expect(r.warnings).toEqual([]); expect(r.template).toEqual(t)
  const one = renderTemplate({ ...none, answers: { [spec]: { picks: [], today: 'T', standard: 'S' } } }, index, site, 'd')
  expect(one.indexOf('- today: T')).toBeGreaterThan(0); expect(one.indexOf('- today: T')).toBeLessThan(one.indexOf('- standard: S')); expect(one).toContain('- status: open')
})
test('loose input loads: fences, text around, line ends, spaces, letter case, a terminal', () => {
  const marked = `<<<FACTORY-TEMPLATE\n${block}\nFACTORY-TEMPLATE>>>`
  const forms: Record<string, string> = {
    plain: block, fenced: `Here it is:\n\n\`\`\`markdown\n${block}\n\`\`\`\n\nOnly you can answer:\n1. Who decides?`, marked, 'marked and fenced': `Sure.\n\`\`\`\n${marked}\n\`\`\`\nQuestions:\n1. Who?`,
    windows: `Hi\r\n\`\`\`\r\n${block.replace(/\n/g, '\r\n')}\r\n\`\`\`\r\n`, 'indented by a terminal': `Here:\n\n${`\`\`\`\n${marked}\n\`\`\``.replace(/^/gm, '  ')}\n`,
    'trailing spaces': marked.replace(/$/gm, '  '), 'letter case': block.replace('Per-repo verify script', 'per-repo  VERIFY script '), quoted: block.replace('Per-repo verify script', '"Per-repo verify script" (suggested)').replace('"Per-repo verify script"', 'Per-repo verify script'),
    nested: block.replace(/^- (choice|today)/gm, '  - $1'), bold: block.replace(/^- (\w+):/gm, '- **$1:**'), 'no headings': block.replace(/^### .*\n/gm, ''), rules: block.replace('\n\n', '\n\n---\n\n'), 'two fences': block.split('\n\n').map((x) => `\`\`\`\n${x}\n\`\`\``).join('\nand\n'),
  }
  for (const [name, text] of Object.entries(forms)) { const r = parseTemplate(text, index); expect(r.template, name).toEqual({ answers: want, extra: '' }); expect(r.warnings, name).toEqual([]) }
})
test('text around a template without fences or markers is kept, and a line cut by a terminal is joined', () => {
  const r = parseTemplate(`Here it is.\n\n${block.replace('after the code.', 'after\nthe code.')}\n\nOnly you know who decides.`, index)
  expect(r.template.answers[check]).toEqual(want[check]); expect(r.template.answers[spec].today).toBe('Tests are written after\nthe code. Seen in tests/.')
  expect(r.template.extra).toContain('Here it is.'); expect(r.template.extra).toContain('Only you know who decides.')
})
test('a fence in your own notes is not taken for the template', () => {
  const t: Template = { level: 1, answers: want, extra: 'Our snippet:\n```\n- id: spec.feature-registry\n- own: no\n```\nend' }
  expect(parseTemplate(renderTemplate(t, index, site, 'd'), index).template).toEqual(t)
  expect(parseTemplate(renderTemplate({ ...t, answers: {} }, index, site, 'd'), index).template).toEqual({ ...t, answers: {} })
})
test('old rooms load: another number, another name, the old question lines, the old opening', () => {
  const old = `# My software factory\n\nformat: software-factory-template/1\nlevel: beginner\n\nThis file says what my factory is meant to be. It describes the factory as it is now: change one, change the other.\n\n`
  for (const h of ['## 9. Groundwork', '## 9. Setup', '## 1. Setup', '## Groundwork']) {
    const r = parseTemplate(`${old}## 2. Product\n\nIs it worth building?\n\n${h}\n\nWhat must be in place first?\n\n### Map\n- id: context.map-file\n- note: x\n`, index)
    expect(r.template, h).toEqual({ level: 1, extra: '', answers: { 'context.map-file': { picks: [], note: 'x' } } }); expect(r.warnings, h).toEqual([])
  }
})
test('the start prompt lists every question with its exact options, and only asks to read', () => {
  const qs = startQuestions(index), p = renderStart(qs, site)
  expect(qs.map((e) => e.id).sort()).toEqual([...path(3)].sort())
  for (const e of qs) { expect(p).toContain(`\`${e.id}\` ${e.name}`); for (const o of e.options) expect(p, e.id).toContain(`"${o.name}"`) }
  for (const s of ['Only read.', 'Never guess', 'secrets', 'names of people or customers', 'up to five questions', 'leave the whole question out', 'Nothing yet.', '/agents/options.md']) expect(p).toContain(s)
  expect(p.match(/^## .*/gm)).toContain('## Setup'); expect(p).not.toMatch(/\d\. Setup/)
  expect(p).not.toMatch(/[—–]/); expect(renderStart(qs.slice(0, 1), site)).not.toContain(check)
})
test('the example in the prompt is valid, and is never loaded as an answer', () => {
  const p = renderStart(startQuestions(index), site), r = parseTemplate(p, index)
  expect(r.found).toBe(2); expect(r.warnings).toEqual([]); expect(r.template.answers[check].picks).toEqual(['Per-repo verify script'])
  expect(readStart(p, index, none).problem).toContain('This is the prompt itself')
  const both = readStart(`${p}\n<<<FACTORY-TEMPLATE\n${block}\nFACTORY-TEMPLATE>>>`, index, none)
  // what the project does today is never taken for what the person wants
  expect(both).toMatchObject({ filled: 0, today: 2, kept: 0, template: { answers: { [spec]: want[spec], [check]: { picks: [], today: `Now: Per-repo verify script\n${want[check].today}` } } } })
  expect(isNow('Now: A + B\nmore', 'B')).toBe(true); expect(isNow('Now: A + B', 'C')).toBe(false); expect(isNow('We use B', 'B')).toBe(false)
  expect(readStart('hello', index, none).problem).toContain('No answers were found')
})
test('pasting adds and never overwrites', () => {
  const mine: Template = { level: 2, extra: 'Mine', answers: { [check]: { picks: [], own: 'Ours', note: 'why' }, [spec]: { picks: [], today: 'I wrote this' }, 'context.map-file': { picks: [], skipped: true } } }
  const r = mergeTemplate(mine, { level: 1, extra: 'Theirs', answers: { ...want, 'context.map-file': { picks: ['x'] }, 'review.lens-library': { picks: ['y'], note: 'n' } } })
  expect(r).toMatchObject({ filled: 1, today: 1, kept: 3 }); expect(r.template.level).toBe(2); expect(r.template.extra).toBe('Mine\n\nTheirs')
  expect(r.template.answers[check]).toEqual({ picks: [], own: 'Ours', note: 'why', today: want[check].today })
  expect(r.template.answers[spec].today).toBe('I wrote this'); expect(r.template.answers['context.map-file']).toEqual({ picks: [], skipped: true }); expect(r.template.answers['review.lens-library']).toMatchObject({ picks: ['y'], note: 'n' })
  const again = mergeTemplate(r.template, { answers: want, extra: 'Theirs' }); expect(again).toMatchObject({ filled: 0, today: 0, kept: 2 }); expect(again.template).toEqual(r.template)
})
test('the installing prompt tells today from wanted, and asks for drafts in the same batch', () => {
  const p = renderPrompt(none, index, site, 'd')
  for (const s of ['"today" is how it is now', '"standard" is how I want it', 'Begin it with the word "draft"', 'in this same batch', 'note, today, standard)']) expect(p).toContain(s)
})
