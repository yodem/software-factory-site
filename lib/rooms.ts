export type RoomDef = {
  id: string; n?: number; name: string; question: string; about: string; topics: string[]
  first: { leaf: string; ask: string }
}

// The eight stations, in the order work moves through them, then Setup (id `groundwork`). Setup has no number: it is under every station.
// Every first question is the same as the one in plain.ts, and asks about the factory you want.
export const ROOMS: RoomDef[] = [
  { id: 'intake', n: 1, name: 'Intake', question: 'How should work get in?',
    about: 'An idea, a bug, a customer’s request: everything gets in here, also as one raw line. This room first makes it clear, then files it as a ticket of one shape, in one queue, with a size and a priority. Only then does anyone ask whether it is worth building.',
    topics: ['intake', 'triage'], first: { leaf: 'intake.raw-idea', ask: 'How should a raw idea become a clear request?' } },
  { id: 'product', n: 2, name: 'Product', question: 'Is it worth building?',
    about: 'Agents make building cheap, so choosing what to build becomes the hard part. This room settles whether an idea goes on the line, who says yes, and what would make you stop.',
    topics: ['product'], first: { leaf: 'product.should-we-build', ask: 'How should you decide that something is worth building?' } },
  { id: 'plan', n: 3, name: 'Plan', question: 'What exactly, and what proves it?',
    about: 'An agent that gets a vague ticket does not stop to ask. It guesses. This room closes the gaps, says what will count as proof, and puts the decisions in front of a person before any code exists.',
    topics: ['spec', 'planning'], first: { leaf: 'spec.validation-first', ask: 'What should count as proof that the result works?' } },
  { id: 'build', n: 4, name: 'Build', question: 'Who should write it, and how?',
    about: 'Agents write the change here. You decide who hands out the work, how many agents run and on which models, and when an agent that keeps failing must stop.',
    topics: ['orchestration_model', 'topology', 'impl_loop'], first: { leaf: 'impl_loop.build-verify-fix-loop', ask: 'What should happen when an agent’s code fails its checks?' } },
  { id: 'verify', n: 5, name: 'Verify', question: 'Does it really work?',
    about: 'An agent that grades its own work gives itself good grades. This room runs checks the builder cannot argue with: tests, a real click-through, accessibility and how it looks.',
    topics: ['verification', 'product_verify'], first: { leaf: 'verification.verify-entrypoint', ask: 'How should an agent run all the checks of a project?' } },
  { id: 'review', n: 6, name: 'Review', question: 'Would a fresh reader agree?',
    about: 'Passing checks does not make a change right. Here someone who did not write it reads it: how many reviewers, what each one looks for, and what happens to what they find.',
    topics: ['review'], first: { leaf: 'review.lens-library', ask: 'Who should review the code, and what should they look for?' } },
  { id: 'ship', n: 7, name: 'Ship', question: 'What may go out, and who should say so?',
    about: 'This is the gate. It settles which changes merge without a person, how a release goes out, how you take it back, and who watches it afterwards.',
    topics: ['merge_gates', 'deploy', 'monitoring', 'product_ship'], first: { leaf: 'merge_gates.unattended-merge-graduation', ask: 'Which changes should be allowed to merge without you?' } },
  { id: 'learn', n: 8, name: 'Learn', question: 'What did this run teach us?',
    about: 'Every correction you make is a fault in the factory. This room records each run, turns corrections into fixes, and sends what it learned back to the start of the line.',
    topics: ['run_records', 'learning', 'metrics', 'evals', 'product_learn'], first: { leaf: 'learning.intervention-as-bug', ask: 'What should happen each time you have to step in?' } },
  { id: 'groundwork', name: 'Setup', question: 'What should every other room be able to count on?',
    about: 'Every other room depends on this one. It settles what agents know about your code, where they run, what they must never touch, when they need a person, and the numbers you start from.',
    topics: ['context', 'environment', 'security', 'human_roles', 'baseline'], first: { leaf: 'context.map-file', ask: 'What should the file that every agent reads first look like?' } },
]
/** The order of every list of rooms: Setup first, then 1 to 8. */
export const LISTED = [...ROOMS].sort((a, b) => (a.n ?? 0) - (b.n ?? 0))
export const titleOf = (r: RoomDef) => (r.n ? `${r.n}. ${r.name}` : r.name)

export const TOPIC_NAMES: Record<string, string> = {
  product: 'Should we build it', intake: 'Collecting work', triage: 'Sizing and priority', spec: 'Spec and requirements',
  planning: 'Planning and decisions', orchestration_model: 'Orchestration', topology: 'Agents and models', impl_loop: 'The build loop',
  verification: 'Tests and proof', product_verify: 'Accessibility and looks', review: 'Code review', merge_gates: 'Merge gates',
  deploy: 'Release and rollback', monitoring: 'Watching after release', product_ship: 'Analytics and experiments',
  run_records: 'Run records', learning: 'Learning from corrections', metrics: 'Numbers and cost', evals: 'Testing the factory itself',
  product_learn: 'Feedback and errors', context: 'What agents know', environment: 'Where agents run', security: 'Limits and secrets',
  human_roles: 'Where people stand', baseline: 'Where you start from',
}

export const LINKS = {
  notebook: 'https://notebook.google.com/notebook/d100b4c3-5458-48e3-8974-cd21f88d3663',
  trove: 'https://heytrove.ai/marketplace/the-software-factory-for-agents-25-components-summarised-and-w3z03d',
}
