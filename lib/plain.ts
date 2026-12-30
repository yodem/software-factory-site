// The nine first questions in plain words. The guide's own wording stays in the full guide and in the agent files.
// Samples are illustrations written for this site, not quotes from a source.
export type Plain = { ask?: string; lead: string; options: Record<string, { what: string; fits: string; sample?: string }> }
export const PLAIN: Record<string, Plain> = {
  'product.should-we-build': {
    lead: 'Before any agent starts: is the idea worth it, who says yes, and what would make you stop?',
    options: {
      'Written bet with a named decider and kill criteria': { what: 'Five short lines on the ticket: the problem, who has it, the result that makes it worth doing, the result that makes you stop, and the one person who decides.', fits: 'the work takes more than about a day of agent time, or customers will see it.',
        sample: 'Problem   Teachers retype grades by hand (12 asked)\nFor       About 40 teachers\nSuccess   Export used weekly by 15 of them\nStop if   Not usable after 3 hours of agent time\nDecides   Maya' },
      'Explore then converge (prototype several, pick one)': { what: 'Agents build two or three throwaway versions at the same time. You compare them and go on with one.', fits: 'you know the problem but not the solution, or do not know if it can be done.' },
      'Demo first (demo, do not memo)': { what: 'No document. Someone shows a working demo to the person who decides, and the demo is the argument.', fits: 'you have to see the idea to judge it, as with a screen or an interaction.' },
      'Skip the gate for internal tools': { what: 'No approval at all. Build it, use it, and drop it if nobody uses it.', fits: 'only the builder will use the tool, and it costs less than an hour of agent time.' },
    } },
  'intake.source-connectors': {
    ask: 'Where does work come in from?',
    lead: 'Slack, Jira, GitHub issues, alerts, your own head. How does all of it reach one queue?',
    options: {
      'Single backlog plus weekly proposal pass': { what: 'There is one list of tickets. Once a week a job reads the alerts and failed runs and proposes new tickets. A person says yes or no.', fits: 'work comes from several places and you want one list.',
        sample: 'Proposed this week (3)\n1. Nightly import failed twice      yes / no\n2. Search is slow since Tuesday     yes / no\n3. Same as ticket 88, add a comment yes / no' },
      'Chat-first gateway': { what: 'People write in a chat channel. An agent asks them what is missing and opens the ticket.', fits: 'your team already lives in a shared channel, for example in Slack.' },
      'Signal-driven auto-tickets': { what: 'Errors and alerts are scored, and the ones that matter become tickets without a person.', fits: 'you run a live service that sends real error signals.' },
      'Issue-to-PR trigger': { what: 'Someone mentions the agent or adds a label on an issue, and a run starts at once in a sandbox.', fits: 'your factory already works safely without someone watching.' },
    } },
  'spec.validation-first': {
    lead: 'Write down what will count as proof before anyone plans the work.',
    options: {
      'Validation table in the spec': { what: 'A small table in the spec. For each promise: what you will see, who or what checks it, and what happens if it fails. A script checks that no row is missing.', fits: 'the change is bigger than a one-line fix.',
        sample: 'Promise           Proof                    Checked by\nExport has names  Row 1 of the file        test\nUnder 5 seconds   Timing on 10,000 rows    script\nEasy to find      One teacher, no help     person' },
      'Unit tests as gate': { what: 'The agent writes tests along with the code. If they pass, the work counts as done.', fits: 'you are only laying out a skeleton. The same agent wrote both, so this is weak proof.' },
      'Holdout scenarios outside the repo': { what: 'You keep test scenarios where the agent cannot see them, so it cannot build just to pass them.', fits: 'a mistake is expensive, or nobody will read the code.' },
      'Evaluation contract': { what: 'One agent builds and another judges. They agree on testable criteria before the first line of code.', fits: 'the build is long, with several agents side by side.' },
    } },
  'impl_loop.build-verify-fix-loop': {
    lead: 'An agent builds, checks and fixes. Decide how often it may try, and who it calls when it is stuck.',
    options: {
      'Capped loop with tier-up': { what: 'First fix on a mid-size model, second fix on a stronger one. Then it stops and tells you.', fits: 'agents work while you do something else.',
        sample: 'try 1   mid model      2 tests fail\ntry 2   strong model   1 test fails\nstop    you get: what failed, what was tried' },
      'Fixed three rounds then human': { what: 'Three tries on the same model, then a person takes over.', fits: 'tasks are small.' },
      'Goal-evaluator loop': { what: 'A second model reads along and decides whether the goal is reached.', fits: 'the work is exploratory. Add a real check and a limit on turns.' },
      'Unbounded until green': { what: 'The agent keeps trying until every check passes.', fits: 'never. It can run up costs and still not finish.' },
    } },
  'verification.verify-entrypoint': {
    lead: 'Give every project one command that runs all the checks and answers pass or fail.',
    options: {
      'Per-repo verify script': { what: 'A plain script in each project. It runs the linter, the types and the tests, and fails if any of them fails.', fits: 'you have several projects, each with its own tools.',
        sample: '#!/usr/bin/env bash\nset -euo pipefail\nnpm run lint\nnpm run typecheck\nnpm test\necho "verify: ok"' },
      'Verify skill or MCP tool': { what: 'The agent calls one tool named "verify". The tool looks at what changed and picks the right checks.', fits: 'you have many projects, or one big repo where the checks depend on the files.' },
      'List commands in CLAUDE.md only': { what: 'You write the commands at the top of the agent’s instruction file and trust it to run them.', fits: 'it is your first week and there is no script yet.' },
    } },
  'review.lens-library': {
    lead: 'How many reviewers, which angle each one takes, and whose rules they follow.',
    options: {
      'Five own lenses from your standards': { what: 'About five reviewers with one concern each, for example security, data, standards, plan and tests. You write their rules from how your team works.', fits: 'your team already has written engineering practices.',
        sample: 'Lens     Security\nWhen     The change touches login, tokens or payments\nDo       Check that secrets never reach a log\nDon’t    Comment on style\nProof    File and line for every finding' },
      'One precision-tuned reviewer': { what: 'A single reviewer that checks its own findings, removes doubles and may leave only a few comments. It runs silently first, until you trust it.', fits: 'changes are small, risk is low and the budget is tight.' },
      'Generic review packs': { what: 'You install a ready-made set of reviewers.', fits: 'you want a first experiment. They do not know your standards.' },
    } },
  'merge_gates.unattended-merge-graduation': {
    lead: 'Decide which changes need your yes, and how a kind of change earns the right to go alone.',
    options: {
      'Per-class graduation with a classes file': { what: 'You sort changes into classes, such as docs or dependency updates. A class that stays clean long enough may merge alone. One incident takes that away.', fits: 'you keep a record of runs and want to let go slowly.',
        sample: 'docs:          { paths: "docs/**",  clean: 20/20, merge: alone }\ndependencies:  { paths: "*.lock",   clean: 7/20,  merge: ask }\nlogin:         { paths: "src/auth/**",            merge: ask }' },
      'Always human go-ahead': { what: 'Nothing merges until a person says yes.', fits: 'you are just starting, or have few runs behind you.' },
      'Global auto-merge when checks pass': { what: 'Every change merges by itself once the tests and the agent review pass.', fits: 'you also have hidden test scenarios outside the repo, and stand-ins for the outside services it talks to.' },
      'Shadow mode for AI reviewers first': { what: 'The AI reviewer gives its verdict, but it does not count yet. You compare a sample with your own judgment.', fits: 'real users depend on the project and nothing merges alone so far.' },
    } },
  'learning.intervention-as-bug': {
    lead: 'When you correct an agent, the factory missed something. Decide where that goes.',
    options: {
      'Auto-ticket per intervention': { what: 'At the end of a task, a step collects every correction you made and opens a ticket for each, with a cause.', fits: 'you already record runs and have a ticket queue.',
        sample: 'Factory bug   You had to say "use the shared date helper"\nCause         Missing rule\nProposed fix  One line in AGENTS.md, one lint check' },
      'Manual note at close': { what: 'When you finish, you write the correction into the agent’s instructions yourself.', fits: 'you make a handful of corrections a week.' },
      'Weekly batch from the weekly review': { what: 'Once a week a job goes through the sessions and lists what you had to correct.', fits: 'you want a safety net next to another option.' },
    } },
  'context.map-file': {
    lead: 'Agents read one file before every task. Decide what goes in it.',
    options: {
      'Short index map pointing to docs': { what: 'About 100 lines: what the project is, how to build and check it, where things are, the few rules that matter, and links to the rest.', fits: 'the project is larger than one script.',
        sample: '# AGENTS.md\nA grade book for schools. Next.js, Postgres.\nCheck your work:  scripts/verify.sh\nsrc/grades   the rules for grades, see docs/grades.md\nsrc/export   files for teachers\nNever change db/migrations without asking.' },
      'Long instruction file': { what: 'Everything in one file: rules, history, examples and lessons, longer every month.', fits: 'the project is tiny and the file stays under about 60 lines.' },
      'Generated map (LLM or script)': { what: 'A script or a model writes the file from the project’s folders and rewrites it when they change.', fits: 'a large project changes shape every week. Write the rules by hand all the same.' },
      'No map file': { what: 'The agent finds its own way with the README, the docs and search.', fits: 'the docs are excellent and there is one obvious test command.' },
    } },
  'intake.ticket-template': {
    lead: 'A request can come from anywhere. Decide what it must say before an agent picks it up.',
    options: {
      'Problem / Idea / Direction': { what: 'Three short parts and nothing about how to build it. A script refuses a ticket that misses one.', fits: 'your agents read the project themselves before they plan.',
        sample: 'Problem    Teachers retype every grade by hand\nIdea       Let them download a file\nDirection  Next to the grade table, for one class' },
      'Full spec in the ticket': { what: 'The ticket holds everything: requirements, acceptance criteria and design.', fits: 'the work is regulated, or a contract is signed before coding.' },
      'Free-form prompt': { what: 'Whatever the person types.', fits: 'never for a factory. Agents fill the gaps with guesses.' },
    } },
  'impl_loop.context-loading': {
    ask: 'What does an agent read before it builds?',
    lead: 'Too little and it guesses. Too much and it misses the point. Decide what it opens for each task.',
    options: {
      'Map file plus docs folder plus knowledge store': { what: 'The agent starts at a short map, opens the spec and only the docs it points to, and looks up shared knowledge when it needs it.', fits: 'you have several projects that share conventions.',
        sample: 'reads  AGENTS.md            the map\nreads  docs/plans/214.md    this task\nreads  docs/grades.md       the map points here\nskips  the other 40 docs' },
      'One large CLAUDE.md': { what: 'Everything is in one file that is always loaded.', fits: 'the project is tiny.' },
      'Vendor-neutral .ai folder': { what: 'A folder with fixed files, such as product, architecture and implementation, that any agent tool can read.', fits: 'your team uses several agent tools.' },
      'Retrieval service': { what: 'The agent searches all projects and docs by meaning, for every task.', fits: 'you have dozens of projects.' },
    } },
  'context.repo-docs-and-adrs': {
    ask: 'Where do you write down how things work?',
    lead: 'What is only in your head, an agent cannot know. Decide where it lives and how it stays true.',
    options: {
      'docs/ tree with index and architecture page': { what: 'A docs folder next to the code, with a short index and one page on how data moves. Extra pages only where agents got lost.', fits: 'the project is more than one script.',
        sample: 'docs/\n  index.md          what is where\n  architecture.md   how data moves\n  grades.md         agents got this wrong twice\n  adr/0007-export-as-csv.md' },
      'ADR files beside the code': { what: 'One short record for each big technical decision: what, why, and what else was considered. Old ones are replaced, not edited.', fits: 'a decision will outlive its ticket.' },
      'Generated docs from code (wiki-style)': { what: 'A tool reads the code and writes an overview, again and again as the code changes.', fits: 'the project is large or new to you. Use it next to docs written by hand.' },
      'Decisions only in plan files and memory notes': { what: 'No standing docs. What you decided stays in the plan of each ticket.', fits: 'the project is very small, or you will throw it away.' },
      'Doc-on-change rule plus post-merge question': { what: 'After every merge one question is asked: did a decision or the structure change, and which doc says so?', fits: 'always. It keeps the other options alive.' },
      'Freshness check (mtime script, guard tests)': { what: 'A script lists the docs whose code changed since anyone last touched them.', fits: 'you already have a docs folder.' },
      'Merge gate on stale docs': { what: 'A change cannot merge while the docs about it are out of date.', fits: 'the freshness check has run without false alarms for a few weeks.' },
    } },
  'security.must-never-hooks': {
    ask: 'What must agents never be able to do?',
    lead: 'A rule in a prompt is a request. Decide how the rules without exceptions are enforced.',
    options: {
      'Hooks plus permissions in code': { what: 'A small program checks each action before it runs and blocks what is forbidden. Your code host protects the main branch.', fits: 'a rule has no exceptions.',
        sample: 'agent    git push --force origin main\nblocked  Never force-push main. Open a pull request.' },
      'Prose rules file': { what: 'You write the rule in the agent’s instruction file.', fits: 'it is about style or preference only.' },
      'Sandbox boundary': { what: 'The place where the agent runs makes it impossible, for example a database account that can only read.', fits: 'databases, networks and production are involved.' },
      'Human approves each call': { what: 'A person confirms every sensitive action.', fits: 'the action is rare and has big effects.' },
    } },
  'baseline.current-state-inventory': {
    ask: 'What do you have today?',
    lead: 'Write it down before you change anything. Later you cannot measure what it was like before.',
    options: {
      'Hand-written inventory page': { what: 'You write one page about each project: tools, tests, docs, and how work flows now.', fits: 'you have two or three projects and only you read it.' },
      'Generated inventory file': { what: 'A script goes over your projects and settings and writes a dated file you can compare with later.', fits: 'you have more than a handful of projects, or agents run without you.',
        sample: '{ "date": "2026-12-29", "repo": "grades",\n  "tests": "one command, 4 minutes",\n  "agent_file": null,\n  "merges_last_8_weeks": 41 }' },
      'Survey by an agent each time': { what: 'You ask a model to look around and describe what it finds.', fits: 'you take one look at a project you have never seen.' },
    } },
}
