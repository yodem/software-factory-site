export type Plain = { ask: string; lead?: string; options: Record<string, { what: string; fits: string; sample?: string }> }

/** Where a team that has nothing yet can begin. Often a smaller step than what the guide suggests in the end. */
export const STARTER: Record<string, string> = {
  'product.should-we-build': 'Written bet with a named decider and kill criteria',
  'intake.raw-idea': 'The agent drafts, you correct',
  'intake.ticket-template': 'Problem / Idea / Direction',
  'intake.source-connectors': 'Single backlog plus weekly proposal pass',
  'spec.validation-first': 'Validation table in the spec',
  'planning.decisions-first-artifact': 'Plan mode (terminal markdown)',
  'impl_loop.build-verify-fix-loop': 'Fixed three rounds then human',
  'verification.verify-entrypoint': 'List commands in CLAUDE.md only',
  'review.lens-library': 'One precision-tuned reviewer',
  'merge_gates.unattended-merge-graduation': 'Always human go-ahead',
  'learning.intervention-as-bug': 'Manual note at close',
  'context.map-file': 'Short index map pointing to docs',
  'context.repo-docs-and-adrs': 'docs/ tree with index and architecture page',
  'security.must-never-hooks': 'Hooks plus permissions in code',
  'baseline.current-state-inventory': 'Hand-written inventory page',
}

/** How a remark about today begins when it names options of the guide. */
export const NOW = 'Now: '
/** Whether an option is the one the project uses today. */
export const isNow = (today: string | undefined, name: string) => !!today?.startsWith(NOW) && today.split('\n')[0].slice(NOW.length).split(' + ').includes(name)
