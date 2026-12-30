import fs from 'node:fs'
import path from 'node:path'
import { ROOMS } from './rooms.ts'
import type { Decision, IndexEntry, Option, Source } from './types.ts'

const dir = path.join(process.cwd(), 'content/source')
// "snippet-level" is the researchers' word for a source of which only a summary was read. Say it in plain words.
const plainly = (s: string) => s.replace(/; the working-backwards source is snippet-level here/g, ' (from a summary)').replace(/snippet-level/g, 'from a summary')
const read = (f: string) => JSON.parse(plainly(fs.readFileSync(path.join(dir, f), 'utf8')))
export const data = read('data.json')

export const cleanName = (s: string) => s.replace(/\s*\(recommended\)\s*$/i, '').trim()
const roomOf = Object.fromEntries(ROOMS.flatMap((r) => r.topics.map((t) => [t, r.id])))
const src = (s: any): Source => ({ title: s.title, url: s.url ?? s.url_or_ref ?? s.ref ?? '', type: s.type, grade: s.grade, supports: s.supports })

const choices = Object.values(data.choice_map) as any[]

function load(): Decision[] {
  return ROOMS.flatMap((r) => r.topics).flatMap((topic) => {
    const details = read(`option-details/${topic}.json`)
    return read(`components/${topic}.json`).leaves.map((l: any): Decision => {
      const options: Option[] = l.options.map((o: any) => {
        const d = details[l.id]?.[o.name] ?? details[l.id]?.[cleanName(o.name)] ?? {}
        return {
          name: cleanName(o.name), what: o.what, pros: o.pros ?? [], cons: o.cons ?? [], fits: o.fits_when, suggested: !!o.recommended,
          thin: !!o.thin_evidence, sources: (o.sources ?? []).map(src), against: o.against ?? [], usedBy: o.used_by, failsWhen: o.fails_when,
          diagram: o.diagram, steps: d.do_it ?? [], howSources: (d.sources ?? []).map(src), pitfalls: d.pitfalls ?? [], example: d.example ?? undefined,
        }
      })
      const std = data.leaf_standards[l.id]
      const pairs = (x: any) => (x ?? []).map((p: string[]) => [cleanName(p[0]), cleanName(p[1]), ...p.slice(2)])
      return {
        id: l.id, slug: l.id.split('.')[1], room: roomOf[topic], topic, name: l.name, summary: l.summary, explanation: l.explanation,
        why: l.why, recommendation: l.recommendation, example: l.example, currentState: l.current_state, maturity: l.maturity, phase: l.phase,
        deepDive: l.deep_dive, dependsOn: l.depends_on ?? [], prerequisites: l.prerequisites ?? [], pitfalls: l.pitfalls ?? [],
        specifics: l.specifics ?? [], metrics: l.metrics ?? [], whoDoesIt: l.who_does_it ?? [], compares: l.compares ?? [],
        combines: pairs(l.combines), conflicts: pairs(l.conflicts), sources: (l.sources ?? []).map(src), diagram: l.diagram, options,
        standard: std ? { ...std, sources: std.sources.map(src), done_when: std.done_when.map((x: any) => (typeof x === 'string' ? x : `${x.check} (checked by: ${x.by})`)) } : null,
        openChoices: choices.filter((c) => c.leaf === l.id).map((c) => ({ question: c.question, note: c.note ?? '' })),
      }
    })
  })
}

export const decisions = load()
export const decisionById = new Map(decisions.map((d) => [d.id, d]))
export const byRoom = (room: string) => decisions.filter((d) => d.room === room)
export const topicInfo = (t: string) => data.components.find((c: any) => c.id === t) as { id: string; name: string; blurb: string }
export const topicStandard = (t: string) => data.standards[t]
export const topicChoices = (t: string) => choices.filter((c) => c.comp === t && !c.leaf)
export const index: IndexEntry[] = decisions.map((d) => ({
  id: d.id, slug: d.slug, room: d.room, topic: d.topic, name: d.name, summary: d.summary, deps: d.dependsOn, conflicts: d.conflicts,
  options: d.options.map((o) => ({ name: o.name, suggested: o.suggested, thin: o.thin })),
}))
