import type { IndexEntry } from './types.ts'

export type Level = 1 | 2 | 3
export const LEVELS: { n: Level; id: string; name: string; line: string }[] = [
  { n: 1, id: 'beginner', name: 'Beginner', line: 'The first layer. What every factory needs before anything else.' },
  { n: 2, id: 'intermediate', name: 'Intermediate', line: 'Everything from Beginner stays, and every room gets more to work with.' },
  { n: 3, id: 'advanced', name: 'Advanced', line: 'Everything in the guide, down to the last decision.' },
]
export const levelId = (n: Level) => LEVELS[n - 1].id
export const levelFrom = (id?: string | null): Level | undefined => LEVELS.find((l) => l.id === id)?.n

/** A component is one thing standing in a room. Its decisions come in three layers; a higher level adds a layer and removes nothing. */
export type Part = { id: string; room: string; name: string; does: string; layers: [string[], string[], string[]] }
const p = (room: string, id: string, name: string, does: string, b: string, i = '', a = ''): Part => {
  const split = (s: string) => s.split(' ').filter(Boolean)
  return { id, room, name, does, layers: [split(b), split(i), split(a)] }
}
export const PARTS: Part[] = [
  p('intake', 'first-talk', 'The first talk', 'Talks a raw idea or a goal through until it is a clear request.', 'intake.raw-idea', 'intake.goals'),
  p('intake', 'queue', 'The queue', 'Turns every request into a ticket of one shape, in one place.', 'intake.ticket-template intake.source-connectors'),
  p('intake', 'sizing', 'Sizing', 'Sorts work by size, so that small things stay small.', '', 'triage.size-classifier'),
  p('intake', 'triage', 'The daily sort', 'Goes over the queue on a schedule and proposes what is next.', '', '', 'triage.scheduled-triage-loop'),

  p('product', 'bet', 'The bet', 'Weighs an idea before anyone builds it.', 'product.should-we-build'),
  p('product', 'prototype', 'The prototype', 'Lets you see the idea before you pay for it.', '', 'product.prototype-and-brief'),
  p('product', 'decider', 'The decider', 'Says who may say yes, and how.', '', '', 'product.decision-flow'),
  p('product', 'design-system', 'The design rules', 'Keeps agents inside your look.', '', 'product.design-system'),

  p('plan', 'spec', 'The spec', 'Says what is wanted and what will prove it.', 'spec.validation-first', 'spec.clarifying-questions spec.ticket-spec-file'),
  p('plan', 'board', 'The plan', 'Puts the choices in front of a person before any code exists.', 'planning.decisions-first-artifact', '', 'planning.recommendation-vs-decision planning.versioned-answers planning.commitment-vs-execution planning.before-after-diagrams planning.plan-change-control'),
  p('plan', 'critics', 'The plan check', 'Looks for holes in the plan while they are cheap.', '', '', 'planning.plan-lint-and-checks planning.scored-advocates'),
  p('plan', 'split', 'Splitting the work', 'Cuts a plan into pieces, and writes down what stays out.', '', 'planning.parallel-decomposition', 'planning.scope-ledger'),
  p('plan', 'features', 'The feature list', 'Remembers what the product does and what is proven.', '', '', 'spec.feature-registry'),

  p('build', 'fix-loop', 'The build loop', 'Builds, checks, fixes, and knows when to stop.', 'impl_loop.build-verify-fix-loop impl_loop.context-loading', 'impl_loop.tests-first'),
  p('build', 'foreman', 'The foreman', 'Hands out the work.', '', 'orchestration_model.who-orchestrates orchestration_model.subagents-vs-workflows', 'orchestration_model.orchestrator-writes-code orchestration_model.workflow-shapes'),
  p('build', 'models', 'The model switch', 'Picks a strong or a cheap model for each task.', '', 'topology.model-router', 'topology.cross-family-reviewer'),
  p('build', 'lanes', 'More lanes', 'Lets several agents work side by side.', '', 'topology.subagent-lanes'),
  p('build', 'stops', 'Stops and caps', 'Halts the line for a person, a limit or a budget.', '', '', 'orchestration_model.human-gates orchestration_model.caps'),

  p('verify', 'press', 'The check', 'One command that says pass or fail.', 'verification.verify-entrypoint', 'verification.mechanical-checks-outside-llm'),
  p('verify', 'tryout', 'The try-out', 'Uses the result the way a person would.', '', 'verification.e2e-proof'),
  p('verify', 'looks', 'Looks and access', 'Checks how it looks and whether everyone can use it.', '', 'product_verify.visual-check product_verify.accessibility'),
  p('verify', 'hidden', 'Hidden tests', 'Tests the builder never gets to see.', '', '', 'verification.holdout-scenarios verification.challenger-tests'),

  p('review', 'lenses', 'The reviewers', 'Read the change, each with one concern.', 'review.lens-library'),
  p('review', 'second', 'The second opinion', 'A different model reads what the first one missed.', '', 'review.cross-family-review'),
  p('review', 'against-plan', 'The plan, again', 'Checks that what was built is what was agreed.', '', 'review.plan-conformance'),
  p('review', 'findings', 'The findings shelf', 'Keeps what reviews found, so that rules can grow from it.', '', '', 'review.findings-as-data review.team-review-book'),

  p('ship', 'gate', 'The gate', 'Lets a change through, or holds it for you.', 'merge_gates.unattended-merge-graduation', 'merge_gates.agent-written-pr', 'merge_gates.doc-freshness-gate'),
  p('ship', 'release', 'The release', 'Takes a merged change to your users.', '', 'deploy.release-pipeline', 'deploy.release-gates-flags-telemetry'),
  p('ship', 'rollback', 'The way back', 'Undoes a bad release fast.', '', 'deploy.rollback-path'),
  p('ship', 'watch', 'The watch', 'Looks at the numbers after a release.', '', '', 'monitoring.post-merge-watch-loop monitoring.push-to-spike-linker'),
  p('ship', 'usage', 'Use and experiments', 'Shows whether people use it, and tries things on a few.', '', '', 'product_ship.product-analytics product_ship.experiments-and-flags'),

  p('learn', 'corrections', 'Your corrections', 'Turns each time you step in into a fix.', 'learning.intervention-as-bug', '', 'learning.rules-from-findings learning.retro-agent learning.factory-backlog learning.retro-context-prs'),
  p('learn', 'records', 'The run records', 'Keeps what happened in every run.', '', 'run_records.run-folder run_records.journal', 'run_records.branch-commit-policy run_records.prompt-experiment-log run_records.session-archive-mining'),
  p('learn', 'numbers', 'The numbers', 'A few figures that show if it gets better.', '', 'metrics.north-star-numbers', 'metrics.token-cost-per-feature metrics.regression-watch'),
  p('learn', 'feedback', 'The mailbox', 'Brings back what users say and what breaks for them.', '', '', 'product_learn.in-product-feedback product_learn.error-telemetry'),
  p('learn', 'self-test', 'The factory’s own test', 'Tries the factory again when a model or a skill changes.', '', '', 'evals.golden-cases evals.model-upgrade-rerun evals.scaffold-rollback evals.model-matrix-and-skill-lifecycle'),

  p('groundwork', 'map', 'The map', 'What every agent knows about your code.', 'context.map-file context.repo-docs-and-adrs', 'context.external-store', 'context.retrieval context.memory context.enforcement context.design-skills-placement context.factory-plugin-shape'),
  p('groundwork', 'safe', 'The safe', 'What agents can never touch, and where secrets live.', 'security.must-never-hooks', 'environment.agent-secrets', 'security.path-risk-router security.credential-isolation security.sensitive-check-output'),
  p('groundwork', 'workshop', 'The workspace', 'Where an agent runs without breaking anything.', '', 'environment.sandbox environment.worktree-per-task', 'environment.bootable-preview-env environment.parallel-harness-hygiene'),
  p('groundwork', 'people', 'The people', 'Where a person looks, answers and approves.', '', 'human_roles.three-checkpoints', 'human_roles.async-interrupt-inbox human_roles.try-before-merge environment.slack-channel'),
  p('groundwork', 'gauges', 'The starting numbers', 'What you have today, so that you can tell if it got better.', 'baseline.current-state-inventory', '', 'baseline.metrics-catalog baseline.instrumentation baseline.baseline-snapshot baseline.improvement-scorecard baseline.repo-coverage'),
  p('groundwork', 'fleet', 'The fleet', 'Keeps many agents running, on the right machines, inside a budget.', '', '', 'environment.always-on-server environment.agent-hosts environment.agent-runtime-panes environment.cloud-agent-runners environment.concurrency-and-queues environment.cost-and-rate-caps environment.agent-observability environment.agents-platform-runtime'),
]

/** Small decisions, folded into the bigger question they belong to. They start at the guide's suggestion; you can still change each one. */
const fold = (s: string) => s.split(' ')
export const DETAILS: Record<string, string[]> = {
  'spec.ticket-spec-file': fold('spec.clarifying-questions'),
  'planning.decisions-first-artifact': fold('planning.recommendation-vs-decision planning.versioned-answers planning.commitment-vs-execution planning.before-after-diagrams planning.plan-change-control'),
  'planning.plan-lint-and-checks': fold('planning.scored-advocates'),
  'planning.parallel-decomposition': fold('planning.scope-ledger'),
  'impl_loop.build-verify-fix-loop': fold('impl_loop.tests-first'),
  'orchestration_model.who-orchestrates': fold('orchestration_model.subagents-vs-workflows orchestration_model.orchestrator-writes-code orchestration_model.workflow-shapes'),
  'topology.model-router': fold('topology.cross-family-reviewer'),
  'orchestration_model.caps': fold('orchestration_model.human-gates'),
  'verification.verify-entrypoint': fold('verification.mechanical-checks-outside-llm'),
  'verification.holdout-scenarios': fold('verification.challenger-tests'),
  'review.findings-as-data': fold('review.team-review-book'),
  'merge_gates.unattended-merge-graduation': fold('merge_gates.agent-written-pr merge_gates.doc-freshness-gate'),
  'deploy.release-pipeline': fold('deploy.release-gates-flags-telemetry'),
  'monitoring.post-merge-watch-loop': fold('monitoring.push-to-spike-linker'),
  'learning.intervention-as-bug': fold('learning.rules-from-findings learning.retro-agent learning.factory-backlog learning.retro-context-prs'),
  'run_records.run-folder': fold('run_records.journal run_records.branch-commit-policy run_records.prompt-experiment-log run_records.session-archive-mining'),
  'metrics.north-star-numbers': fold('metrics.token-cost-per-feature metrics.regression-watch'),
  'evals.golden-cases': fold('evals.model-upgrade-rerun evals.scaffold-rollback evals.model-matrix-and-skill-lifecycle'),
  'context.map-file': fold('context.enforcement context.design-skills-placement context.factory-plugin-shape'),
  'context.external-store': fold('context.retrieval'),
  'environment.agent-secrets': fold('security.credential-isolation security.sensitive-check-output'),
  'environment.worktree-per-task': fold('environment.parallel-harness-hygiene'),
  'human_roles.three-checkpoints': fold('human_roles.try-before-merge'),
  'human_roles.async-interrupt-inbox': fold('environment.slack-channel'),
  'baseline.current-state-inventory': fold('baseline.repo-coverage'),
  'baseline.metrics-catalog': fold('baseline.instrumentation baseline.baseline-snapshot baseline.improvement-scorecard'),
  'environment.agent-hosts': fold('environment.always-on-server environment.cloud-agent-runners environment.agents-platform-runtime environment.agent-runtime-panes environment.agent-observability'),
  'environment.concurrency-and-queues': fold('environment.cost-and-rate-caps'),
}
const parentByLeaf = new Map(Object.entries(DETAILS).flatMap(([p, l]) => l.map((id) => [id, p] as const)))
/** The question a small decision is folded into, or nothing when it is a question of its own. */
export const parentOf = (id: string) => parentByLeaf.get(id)
export const detailsOf = (id: string, level: Level) => (DETAILS[id] ?? []).filter((x) => leafLevel(x) <= level)

/** The questions of a machine at a level. Folded details are not in it. */
export const leavesOf = (x: Part, level: Level) => x.layers.slice(0, level).flat().filter((id) => !parentByLeaf.has(id))
export const partLevel = (x: Part) => (x.layers.findIndex((l) => l.length) + 1) as Level
export const partsOf = (room: string, level: Level) => PARTS.filter((x) => x.room === room && partLevel(x) <= level)
/** All decisions of a level, in the order the rooms ask them: lower layers first inside a room. */
export const path = (level: Level) => [...new Set(PARTS.map((x) => x.room))].flatMap((r) => [0, 1, 2].slice(0, level).flatMap((k) => PARTS.filter((x) => x.room === r).flatMap((x) => x.layers[k].filter((id) => !parentByLeaf.has(id)))))
const levelByLeaf = new Map(PARTS.flatMap((x) => x.layers.flatMap((l, k) => l.map((id) => [id, (k + 1) as Level] as const))))
export const leafLevel = (id: string): Level => levelByLeaf.get(id) ?? 3
export const partByLeaf = new Map(PARTS.flatMap((x) => x.layers.flat().map((id) => [id, x] as const)))
export const inLevel = (index: IndexEntry[], level: Level) => index.filter((e) => leafLevel(e.id) <= level)
