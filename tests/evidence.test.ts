import { expect, test } from 'vitest'
import { decisionById } from '../lib/content.ts'

const CHECKED = 'intake.raw-idea intake.goals intake.ticket-template intake.source-connectors planning.decisions-first-artifact planning.scored-advocates planning.parallel-decomposition planning.recommendation-vs-decision planning.versioned-answers planning.scope-ledger planning.commitment-vs-execution planning.before-after-diagrams planning.plan-lint-and-checks spec.clarifying-questions spec.validation-first spec.ticket-spec-file triage.size-classifier triage.scheduled-triage-loop'.split(' ')

test('every option of the checked decisions has a source of its own or says it is thin', () => {
  for (const id of CHECKED) for (const o of decisionById.get(id)!.options) {
    expect(o.thin || o.sources.length > 0, `${id}: ${o.name}`).toBe(true)
    for (const s of o.sources) expect(s.url, `${id}: ${o.name}`).toMatch(/^https:\/\//)
  }
})
