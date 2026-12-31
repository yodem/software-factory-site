import fs from 'node:fs'
import { expect, test } from 'vitest'
import { data, decisions, decisionById, index } from '../lib/content.ts'
import { PLAIN } from '../lib/plain.ts'
import short from '../lib/short.json'
import { shortName } from '../lib/short.ts'
import { DETAILS, PARTS, detailsOf, leafLevel, leavesOf, parentOf, partByLeaf, partsOf, path } from '../lib/levels.ts'
import { LISTED, ROOMS, TOPIC_NAMES, titleOf } from '../lib/rooms.ts'
import { standardOf, WANTED } from '../lib/standards.ts'

test('nothing from the old guide is lost', () => {
  const raw = data.component_files.flatMap((f: string) => JSON.parse(fs.readFileSync(`content/source/${f}`, 'utf8')).leaves)
  expect(raw).toHaveLength(112)
  expect(new Set(decisions.map((d) => d.id))).toEqual(new Set(raw.map((l: any) => l.id)))
  expect(decisions.flatMap((d) => d.options)).toHaveLength(raw.flatMap((l: any) => l.options).length)
  expect(decisions.filter((d) => d.standard)).toHaveLength(34)
})
test('every component sits in exactly one room, with a name', () => {
  const topics = ROOMS.flatMap((r) => r.topics)
  expect([...topics].sort()).toEqual(data.components.map((c: any) => c.id).sort())
  expect(topics.every((t) => TOPIC_NAMES[t])).toBe(true)
})
test('eight stations and Setup, each with a first question of its own', () => {
  expect(ROOMS).toHaveLength(9)
  expect(ROOMS.filter((r) => r.n).map((r) => r.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
  expect(LISTED.map(titleOf)).toEqual(['Setup', '1. Intake', '2. Product', '3. Plan', '4. Build', '5. Verify', '6. Review', '7. Ship', '8. Learn'])
  expect(ROOMS.at(-1)!.id).toBe('groundwork') // the walk still ends there
  for (const r of ROOMS) expect(decisionById.get(r.first.leaf)?.room).toBe(r.id)
})
test('addresses and option names are unique, and links between decisions resolve', () => {
  expect(new Set(index.map((e) => `${e.room}/${e.slug}`)).size).toBe(112)
  for (const d of decisions) {
    const names = d.options.map((o) => o.name.toLowerCase())
    expect(new Set(names).size, d.id).toBe(names.length)
    expect(d.options.some((o) => o.suggested), d.id).toBe(true)
    for (const x of [...d.dependsOn, ...d.prerequisites]) expect(decisionById.has(x), `${d.id} -> ${x}`).toBe(true)
  }
})
test('how-to details reach their options', () => {
  const missing = decisions.flatMap((d) => d.options.filter((o) => !o.steps.length).map((o) => `${d.id}: ${o.name}`))
  expect(missing.length, missing.join('\n')).toBeLessThanOrEqual(15) // 426 options, 411 have details in the source
})
test('the plain wording covers every option of every beginner question, and of the plan', () => {
  const full = Object.entries(PLAIN).filter(([, p]) => Object.keys(p.options).length)
  expect(full.map(([id]) => id).sort()).toEqual([...new Set([...path(1), 'planning.decisions-first-artifact'])].sort())
  for (const [id, p] of full) expect(Object.keys(p.options).sort(), id).toEqual(decisionById.get(id)!.options.map((o) => o.name).sort())
})
test('levels are layers: every decision once, nothing removed on the way up, something new in every room', () => {
  const all = PARTS.flatMap((x) => x.layers.flat())
  expect([...all].sort()).toEqual(index.map((e) => e.id).sort())
  for (const x of PARTS) for (const id of x.layers.flat()) expect(decisionById.get(id)!.room, id).toBe(x.room)
  for (const r of ROOMS) {
    const [b, i, a] = ([1, 2, 3] as const).map((l) => partsOf(r.id, l).map((x) => x.id))
    expect(b.length).toBeGreaterThanOrEqual(1); expect(b.length).toBeLessThanOrEqual(3)
    expect(i).toEqual(expect.arrayContaining(b)); expect(a).toEqual(expect.arrayContaining(i))
    expect(i.length).toBeGreaterThan(b.length); expect(a.length).toBeGreaterThan(i.length)
    expect(path(1)).toContain(r.first.leaf)
  }
  expect([path(1).length, path(2).length, path(3).length]).toEqual([16, 39, 59])
})
test('a level never shows a decision that rests on something it hides', () => {
  const hidden = decisions.flatMap((d) => d.dependsOn.filter((x) => leafLevel(x) > leafLevel(d.id)).map((x) => `${d.id} needs ${x}`))
  expect(hidden).toEqual([])
})
test('every beginner option has a short name, and all short names belong to real options', () => {
  for (const id of path(1)) for (const o of decisionById.get(id)!.options) expect(shortName(id, o.name).length, `${id}: ${o.name}`).toBeLessThanOrEqual(34)
  for (const [id, m] of Object.entries(short)) expect(Object.keys(m).sort()).toEqual(decisionById.get(id)!.options.map((o) => o.name).sort())
})
test('small decisions are folded, never lost: one parent each, in the same machine, at the same level or lower', () => {
  const small = Object.values(DETAILS).flat()
  expect(new Set(small).size).toBe(small.length)
  expect(new Set([...path(3), ...small]).size).toBe(112)
  for (const id of small) { const p = parentOf(id)!; expect(parentOf(p), p).toBeUndefined(); expect(partByLeaf.get(p), id).toBe(partByLeaf.get(id)); expect(leafLevel(p), id).toBeLessThanOrEqual(leafLevel(id)) }
  for (const x of PARTS) expect(leavesOf(x, 3).length, x.id).toBeGreaterThan(0)
  for (const l of [1, 2, 3] as const) for (const x of PARTS.filter((y) => y.layers.slice(0, l).flat().length)) expect(leavesOf(x, l).length, `${x.id} ${l}`).toBeGreaterThan(0)
  expect(detailsOf('merge_gates.unattended-merge-graduation', 1)).toEqual([])
})
test('a raw idea opens the walk, a goal comes in at Intermediate, and both suggestions are marked as thin', () => {
  expect(path(1)[0]).toBe('intake.raw-idea'); expect(path(1)).not.toContain('intake.goals'); expect(leafLevel('intake.goals')).toBe(2); expect(path(2)).toContain('intake.goals')
  for (const id of ['intake.raw-idea', 'intake.goals']) expect(decisionById.get(id)!.options.find((o) => o.suggested)!.thin, id).toBe(true)
})
test('the two questions of the first talk have a standard of their own, not the one for tickets', () => {
  for (const id of ['intake.raw-idea', 'intake.goals']) { const s = standardOf(decisionById.get(id)!); expect(s.starter.startsWith(WANTED), id).toBe(true); expect(s.starter, id).toContain('Our own rules:'); expect(s.starter, id).not.toContain('One-line problem') }
})
