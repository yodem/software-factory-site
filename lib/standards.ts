import type { Std } from '../components/card'
import { topicStandard } from './content.ts'
import type { Decision } from './types.ts'
/** Every starting text opens with this, so nobody reads it as a description of today. */
export const WANTED = 'How we want it from now on.'
const text = (v: any): string | undefined => (v && typeof v === 'object' ? (Object.values(v) as string[]).join(' ') : v || undefined)

// The guide has no standard of its own for the reviewers, and it is the one a team most needs to fill in itself. Written for this site.
const REVIEWERS: Std = {
  name: 'Code review: who looks, at what, and what blocks',
  starter: `${WANTED}
Reviewers per change: 3 for normal work, 1 for a small one, 5 when money, logins or private data are touched
Concerns, one reviewer each:
- Correctness: does it do what the ticket asked, also at the edges
- Security: input, permissions, secrets
- Product: is this what the user needed
- Design: only when a screen changed
- Frontend: only when frontend files changed
- Backend: only when backend files changed
Every finding must say: file and line, what goes wrong, how serious
Blocks a merge: wrong result, lost data, a security hole
Does not block: naming and style
Rounds: 2, then a person decides
Our own rules:
- `,
  rules: [['Reviewers', 'Say how many, and when it is more or fewer. One number for every change is either slow or careless.'], ['Concerns', 'One concern for each reviewer. A reviewer with six jobs does none of them well.'], ['Findings', 'File, line, what goes wrong and how serious. Without a line it is an opinion.'], ['What blocks', 'Decide it beforehand, so that nobody argues about it on the change.'], ['Our own rules', 'What a newcomer to your team gets wrong in the first month.']],
}
// The two questions of the first talk have no standard of their own either, and the one for tickets does not fit them. Written for this site.
const OWN: Record<string, Std> = {
  'intake.raw-idea': {
    name: 'Raw ideas: when one is saved, and how it becomes a request',
    starter: `${WANTED}
When we save it: the moment it is said, as one line marked raw, in the same queue
Who drafts it: the agent, as Problem, Idea and Direction, with every guess marked
Questions: at most 3, only what the agent cannot find in the project
Who confirms the problem: the person who said it
Never ask: how to build it
If nobody picks it up: drop it after 6 weeks
Our own rules:
- `,
    rules: [['Save first', 'Saving a line must never wait for thinking about it.'], ['Questions', 'Three at most. More than that is an interview: choose it on purpose.'], ['Confirm', 'A person says the problem is right before anything is weighed.'], ['No design', 'How to build it belongs to the plan.'], ['Dropping', 'Six weeks is a start. Change it to suit you, but set a time.']],
  },
  'intake.goals': {
    name: 'Goals: what each one is measured by, and who picks the work',
    starter: `${WANTED}
Goals at a time: at most 3
Each goal has: a measure and today's value
Who picks the work: a person, from the ideas the agent proposes
Work that is not code: say so, and keep it out of the queue
If today's value is unknown: the first piece of work is to measure it
Our own rules:
- `,
    rules: [['Few goals', 'Three at most. A longer list steers nothing.'], ['Measure', 'A goal without a number for today cannot be seen to move.'], ['Who picks', "The agent's ideas are guesses until a person picks one."], ['Not code', 'Writing, pricing and outreach are work too. Do not invent a feature for them.']],
  },
}
/** The decisions whose standard is written above: the agent files must take these from here too. */
export const writtenHere = (id: string) => id in OWN || id === 'review.lens-library'
export function standardOf(d: Decision): Std {
  if (OWN[d.id]) return OWN[d.id]
  if (d.id === 'review.lens-library') { const s = topicStandard(d.topic); return { ...REVIEWERS, shallow: text(s.depth.too_shallow), right: text(s.depth.right), deep: text(s.depth.too_deep) } }
  if (d.standard) { const s = d.standard, h = s.depth as any; return { name: s.artifact_name, starter: `${WANTED}\n${s.artifact_name}: ${s.artifact}\n${s.rules.map((r) => `- ${r.field}: ${r.rule}`).join('\n')}`, rules: s.rules.map((r) => [r.field, r.rule]), shallow: text(h.too_shallow), right: text(h.right), deep: text(h.too_deep) } }
  const s = topicStandard(d.topic) // a decision without its own standard shares the one of its part
  return { name: d.name, starter: `${WANTED}\n${s.artifact}\nIt must hold:\n${s.required_fields.map((f: string) => `- ${f}`).join('\n')}`, rules: [['What it is', s.artifact], ['It holds', s.required_fields.join('. ')], ['The person sees', s.runner_sees]], shallow: text(s.depth.too_shallow), right: text(s.depth.right), deep: text(s.depth.too_deep) }
}
