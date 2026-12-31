import { expect, test } from 'vitest'
import { decisions } from '../lib/content.ts'
import { DETAILS, PARTS, path } from '../lib/levels.ts'
import { PLAIN } from '../lib/plain.ts'
import { ROOMS } from '../lib/rooms.ts'
import short from '../lib/short.json'
import { standardOf, WANTED } from '../lib/standards.ts'

const TODAY = 'baseline.current-state-inventory'
const written = Object.entries(PLAIN).flatMap(([id, p]) => Object.entries(p.options).map(([name, o]) => ({ at: `${id}: ${name}`, ...o })))

test('all 112 have a plain question about the factory you want, of at most 12 words', () => {
  expect(Object.keys(PLAIN).sort()).toEqual(decisions.map((d) => d.id).sort())
  expect(new Set([...path(3), ...Object.values(DETAILS).flat()]).size).toBe(112)
  for (const [id, { ask }] of Object.entries(PLAIN)) {
    expect(ask.split(/\s+/).length, id).toBeLessThanOrEqual(12); expect(ask, id).toMatch(/^[A-Z].*\?$/)
    if (id !== TODAY) expect(ask, id).toMatch(/\b(should|will|must)\b/i)
  }
  expect(new Set(Object.values(PLAIN).map((p) => p.ask)).size).toBe(112)
})
test('one question is about today, and says so', () => {
  expect(PLAIN[TODAY].ask).toBe('How should you write down what you have today?')
  expect(Object.values(PLAIN).filter((p) => /\btoday\b/i.test(p.ask))).toHaveLength(1)
})
test('a room opens with the same words as the question itself', () => { for (const r of ROOMS) expect(r.first.ask, r.id).toBe(PLAIN[r.first.leaf].ask) })
test('every written option has a small example that fits on the card', () => {
  for (const o of written) {
    const lines = (o.sample ?? '').split('\n'); expect(o.sample?.trim(), o.at).toBeTruthy(); expect(lines.length, o.at).toBeLessThanOrEqual(5)
    for (const l of lines) expect(l.length, `${o.at}: ${l}`).toBeLessThanOrEqual(44)
  }
})
test('someone with no way to check yet is told what to do first', () => {
  const d = decisions.find((x) => x.id === 'spec.validation-first')!, o = d.options.find((x) => x.suggested)!
  expect(PLAIN[d.id].options[o.name].what).toMatch(/No way to check anything today\? Start with/)
})
test('a starting text for a standard reads as how you want it from now on', () => { for (const d of decisions) expect(standardOf(d).starter.startsWith(`${WANTED}\n`), d.id).toBe(true) })
test('our own words: no old room name, no em dash', () => {
  const words = JSON.stringify([PLAIN, ROOMS.map(({ name, question, about, first }) => [name, question, about, first.ask]), PARTS.map((p) => [p.name, p.does])])
  expect(words).not.toMatch(/groundwork|foundation|\u2014/i); expect(ROOMS.find((r) => r.id === 'groundwork')!.name).toBe('Setup')
})

test('every option of all 112 decisions has a plain short name of at most 9 words, and no two are the same', () => {
  const all = short as Record<string, Record<string, string>>
  for (const d of decisions) { const names = d.options.map((o) => all[d.id]?.[o.name]); expect(names.filter((n) => !n), d.id).toEqual([]); expect(new Set(names).size, d.id).toBe(names.length); for (const n of names) expect(n!.split(/\s+/).length, n).toBeLessThanOrEqual(9) }
})
