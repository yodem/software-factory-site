export type Source = { title: string; url: string; type?: string; grade?: string; supports?: string }
export type Diagram = { title: string; nodes: { id: string; label: string; kind: string }[]; edges: string[][] }
export type Option = {
  name: string; what: string; pros: string[]; cons: string[]; fits: string; suggested: boolean; thin: boolean
  sources: Source[]; against: { claim: string; source: string }[]; usedBy?: string; failsWhen?: string; diagram?: Diagram
  steps: string[]; pitfalls: string[]; howSources: Source[]; example?: { who: string; what: string; url: string }
}
export type Standard = {
  artifact: string; artifact_name: string; rules: { field: string; rule: string; why: string; apply: string }[]
  depth: Record<string, string>; done_when: string[]; made_by: Record<string, string>; agent_needs: string; runner_sees: string
  metrics: string[]; sources: Source[]; gaps?: string; challenges?: unknown[]
}
export type Decision = {
  id: string; slug: string; room: string; topic: string; name: string; summary: string; explanation: string; why: string
  recommendation: string; example: string; currentState: string; maturity: string; phase: string; deepDive: string | null
  dependsOn: string[]; prerequisites: string[]; pitfalls: string[]
  specifics: { scope: string; note: string }[]
  metrics: { name: string; what_it_tells: string; how_measured: string; baseline: string; target: string }[]
  whoDoesIt: { who: string; what: string; url?: string }[]; compares: string[]
  combines: string[][]; conflicts: string[][]; sources: Source[]; diagram: Diagram; options: Option[]
  standard: Standard | null; openChoices: { question: string; note: string }[]
}
// The small version every page carries, so the template works without loading the whole guide.
export type IndexEntry = {
  id: string; slug: string; room: string; topic: string; name: string; summary: string; deps: string[]
  options: { name: string; suggested: boolean; thin: boolean }[]; conflicts: string[][]
}
/** `today` is what the team does now, `standard` is how it wants it from now on. */
export type Answer = { picks: string[]; own?: string; note?: string; today?: string; standard?: string; skipped?: boolean }
export type Template = { answers: Record<string, Answer>; extra: string; level?: 1 | 2 | 3 }
