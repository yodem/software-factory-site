# Raw ideas and goals in the Intake room: research

Read on 2026-12-31. Web pages were opened through a fetch tool that summarises pages, so quoted phrases should be re-checked against the page before they are printed on the site. Search snippets are not cited.

## 0. Bottom line

- The gap is real. `intake.ticket-template` says: if the problem cannot be stated honestly, no ticket is created. Nothing says who turns "I want semantic search" into a stated problem. `product.should-we-build` then asks for problem, audience, success result, kill result and decider, and has no step that produces them.
- Correction 1: "separate inbox until a shaping session" is not a way to concretise. It answers WHEN, not HOW, and combines with any of the others. Make it a rule or a note, not a rival option.
- Correction 2: "one question at a time" is not the only interview format. Spec Kit asks one at a time; the current `grilling` skill asks in rounds.
- Correction 3: "refuse goals at intake" is too blunt. Send the goal back or park it, with one question; do not silently drop it.
- Order: capture (never blocks) -> concretise (A) -> product bet -> size -> spec questions.

## 1. What is already covered, and where A would overlap

### spec.clarifying-questions
Covers: after a ticket exists (`depends_on: intake.ticket-template`), the agent reads the repos, does a gap analysis, asks only questions whose answer changes outcome, architecture or authority, with three ranked answers plus free text. Solo note: "Ask the agent to interview you for five minutes before planning."

Overlap with A: same mechanic (agent asks, person picks), and its sources ("let Claude interview you", Spec Kit clarify) are the obvious sources for A too. Its "Auto-answer prototype" option also overlaps with "draft and correct".

Keep distinct:

| | A (concretise, Intake) | spec.clarifying-questions (Spec) |
|---|---|---|
| Question it answers | What do you want, for whom, what hurts, is it one thing or several? | How should it behave; edge cases, limits, access? |
| Input | A sentence in passing | A ticket with a stated problem |
| Output | Problem / Idea / Direction, or "parked" / "dropped" | Answers and assumptions in the spec file |
| Reads code | A glance ("does search already exist?") | Full gap analysis |
| Before the bet? | Yes; may end in "not now" | No; the work is already approved |
| Forbidden | Asking about implementation | Re-asking what the ticket already says |

A hard line worth writing on the page: intake never asks a question whose answer is a design choice.

### intake.source-connectors
Covers transport: getting requests from chat, notes and alerts into one queue, dedupe, a person's yes. Overlap: its "Chat-first gateway" option is literally "A Slack-like agent interviews the requester and opens the ticket". That is A inside a connector.

Keep distinct: connectors decide WHERE a request arrives and that it reaches the queue; A decides WHAT it says once there. Reword the gateway option to "a chat front end that captures into the queue; concretising follows (see A)", or cross-link it. The Solo note ("one chat or capture shortcut that appends a ticket") also needs a change: it appends a raw note, not yet a ticket.

### Neighbours to check
- `product.should-we-build`: its success and kill results are a measure. B must not ask for a second, different one. B's measure belongs to the goal; the bet's success result belongs to one idea and should point at it.
- `product.prototype-and-brief`: "show me something" is also a way to concretise, but it comes after the bet. Mention, do not duplicate. The Field Guide already allows a prototype first when the solution is unknown (Trove, p. 6).
- `triage.size-classifier`: should not accept an unconcretised item.

## 2. Decision A: how does a raw idea become a concrete request?

### A1. The agent drafts its reading; you correct it  (suggested default, solo)
One line: the agent writes Problem / Idea / Direction from your sentence, marks its guesses, asks at most three questions; you edit or approve.
- Pros: one round; you react to text instead of composing it; output is already the ticket shape; works asynchronously, so capture stays instant.
- Cons: you may approve a fluent wrong reading; invented problem statements look real.
- Fits: most small ideas; a solo owner who knows the product.
- Guard: guesses are labelled; the Problem line must be confirmed by you, not defaulted.

Sources
- GitHub Spec Kit, specify command (vendor). https://raw.githubusercontent.com/github/spec-kit/main/templates/commands/specify.md . Supports: draft from a short description with "informed guesses", record assumptions, at most 3 `[NEEDS CLARIFICATION]` markers. It drafts a feature spec, not an intake ticket.
- Kiro specs docs (vendor). https://kiro.dev/docs/specs/ . Supports: a described feature becomes `requirements.md`, which you review and comment on. The page does not state explicitly that the agent drafts first; weaker support.

Counter-evidence
- LLM suggestions anchor the people who review them: EMNLP 2024 (independent, peer reviewed), https://aclanthology.org/2024.emnlp-main.1230/ . The task was annotation, not requirements.
- LLM support lowered novices' accuracy at spotting requirement smells, 34 participants: https://arxiv.org/abs/2608.21298 (independent, preprint). Indirect.
- Generated requirement documents become review load and inflate small work (one bug became 4 user stories, 16 criteria): Böckeler, https://martinfowler.com/articles/exploring-gen-ai/sdd-3-tools.html (independent practitioner). Argues for a few lines, not a document.

### A2. The agent interviews you until it is clear
One line: the agent asks, you answer, until both can state the same request; then it writes the ticket.
- Pros: finds what you had not thought about; little anchoring if questions are about your situation ("what happened the last time you wanted this?").
- Cons: needs you present; can be long; long chats can drift.
- Fits: big or fuzzy ideas ("improve onboarding"), or when you cannot say what hurts.

Sources
- Claude Code best practices (vendor). https://code.claude.com/docs/en/best-practices . "Brainstorm with Claude first": when you do not know what you want, ask Claude to interview you with multiple-choice questions until it can write `SPEC.md`. It targets a spec, so it sits between A and the Spec room.
- `grilling` skill, M. Pocock (independent). https://raw.githubusercontent.com/mattpocock/skills/main/skills/productivity/grilling/SKILL.md . Relentless interview in rounds, a recommended answer per question, the agent looks up facts itself, no action until you confirm. The README (https://raw.githubusercontent.com/mattpocock/skills/main/README.md) lists its use inside `triage`.
- `triage` skill, same repo. https://raw.githubusercontent.com/mattpocock/skills/main/skills/engineering/triage/SKILL.md . Closest working precedent: vague issues go to `needs-info` or are grilled before `ready-for-agent`.
- Ambig-SWE (independent research). https://arxiv.org/abs/2502.13069 . Models often miss that an instruction is underspecified; when they interact, performance improves by up to 74% over not interacting. Coding benchmark, "up to", not idea intake.
- Trove, Combined Curated Library, p. 729 (The Mom Test digest): requests should be understood, not obeyed; dig for motivation. Written about customer interviews, applies to interviewing yourself only by analogy.

Counter-evidence
- Models do worse in multi-turn than single-turn settings (39% average drop, simulated): Laban et al., https://arxiv.org/abs/2505.06120 . Mitigation: end the interview by writing one clean ticket and start work from that.
- Coding agents are often poor at asking efficiently: ClarEval, https://arxiv.org/abs/2603.00187 (benchmark; abstract only read).

### A3. You shape it by hand
One line: you write the problem, how much time it is worth, a rough solution and what is out of scope.
- Pros: the thinking stays yours; taste and priority are decided by a person.
- Cons: the slowest; the step a busy solo person skips.
- Fits: bets larger than a few days, strategy, anything where the framing is the hard part.

Sources
- Basecamp, Shape Up (vendor's own method, a book). https://basecamp.com/shapeup/1.1-chapter-02 : shaping is a separate track from building, done before commitment; raw ideas are "expressed in words and haven't been shaped" (glossary). https://basecamp.com/shapeup/1.2-chapter-03 : too early to say yes or no on first contact; set an appetite; ask "What's really going wrong?"; vague "redesign X" is a grab-bag, not a project.

Counter-evidence
- Shape Up assumes a small senior group of humans (https://basecamp.com/shapeup/0.3-chapter-01). It says nothing about agents doing this.

### When to do it (a note or sub-rule, not a fourth rival): capture now, concretise when you pull it
- A raw line is saved instantly and labelled raw. Concretising happens when you choose it, or in a short weekly pass. Nothing raw gets sized or planned.
- For: Linear Triage (vendor), https://linear.app/docs/triage : an intake inbox where items are accepted, declined, merged or snoozed, or held while you ask for more information.
- Against: Shape Up keeps no central backlog; the default reply to an idea is "Interesting. Maybe some day.", and what matters comes back (https://basecamp.com/shapeup/2.1-chapter-07 , https://basecamp.com/shapeup/1.2-chapter-03). It also says shaping is hard to schedule (chapter 02), which weakens a fixed "shaping session". An inbox needs an expiry, for example 30 days untouched and it is dropped (the number is my proposal, no source).

### Suggestion for a solo person
A1 by default, switching to A2 when the agent cannot write the Problem line or you reject the draft; A3 for the rare large bet. Capture never blocks. Why: a solo person's scarce resource is attention, one round of correction costs least, and the fallback covers the fuzzy cases. Honest limit: I found no study comparing draft-and-correct with interviewing for turning ideas into requests. This ranking is reasoning, not evidence.

## 3. Decision B: what happens to a goal that is not yet a piece of work?

Examples: "improve SEO", "drive more sales". First check: a goal may need work that is not code (pricing, outreach, content). The factory should say so instead of inventing features.

### B1. The agent breaks the goal down; you pick  (suggested)
One line: the agent proposes a measure, reads or asks for today's value, lists a few problems that could move it with one or two ideas each; you pick, and each pick enters A.
- Pros: a goal turns into choosable work in one sitting; several options compared; forces a measure.
- Cons: candidates are plausible guesses with no user evidence; a narrow measure can be gamed or be vanity.
- Fits: solo, small product, you know the users.
- Guard: each candidate says what evidence supports it ("none" is allowed); measuring the baseline may be the first ticket.

Sources
- Teresa Torres, opportunity solution trees (independent author who sells training). https://www.producttalk.org/opportunity-solution-trees/ . Outcome at the root, then customer needs (opportunities), then solutions; consider more than one solution.
- Torres, defining product outcomes. https://www.producttalk.org/defining-product-outcomes/ . "Grow revenue" is a business outcome few teams move directly; translate to behaviour in the product; watch for too-narrow traction metrics.
- https://www.producttalk.org/connecting-product-outcomes-to-revenue-and-costs/ . Split a revenue goal into its drivers, then pick the earlier behaviour.
- Impact Mapping (Gojko Adzic's method site). https://www.impactmapping.org/drawing.html . Goal -> actors -> changes in behaviour -> what to build.
- Trove, Combined Curated Library, p. 792 (Norman digest): keep asking why until the underlying goal appears.

Counter-evidence
- Torres says opportunities come from customer stories, not guesses, and the tree is designed as a team activity. An agent's brainstormed tree is NOT the method; the site must not present it as such.
- No source found shows an agent choosing or generating these well for a solo builder. Thin.

### B2. A short goals list that feeds intake
One line: keep one to three goals with a measure and current value in a file or the tracker; ideas point at a goal; a recurring pass proposes work from them.
- Pros: the goal does not die inside one ticket; gives triage a reason to rank; easy to see when an idea serves nothing.
- Cons: another list to keep true; goal files go stale.
- Fits: goals that last months (SEO, activation, sales). Combines with B1: B1 is how you work a goal, B2 is where it lives.

Sources
- Linear initiatives (vendor). https://linear.app/docs/initiatives . Objectives held as their own layer above projects, with owner, status and target date. Built for organisations.
- Impact Mapping page above (goal kept at the centre of the work).

Counter-evidence
- Shape Up argues against maintaining central lists that must be tended (chapter 07, about backlogs; applying it to goals is my inference). No source found on goal lists for solo builders. Thin.

### B3. Send it back: intake takes only problems and ideas
One line: a goal is answered with "which problem, for whom?" and is not queued until there is one.
- Pros: nothing to build or maintain; keeps the queue clean; matches the template's fail-closed rule.
- Cons: the goal is lost or lives in your head; puts the hardest step on the person, which is what the reader complained about.
- Fits: teams where a product person already owns goals outside the factory.

Source: the site's own ticket template rule; Linear Triage's decline and request-information actions (https://linear.app/docs/triage). No source argues for refusing goals specifically.

Not offered: "agent turns the goal into work and starts". It skips the person's choice, and `product.should-we-build` says an agent must not choose between projects.

### Suggestion for a solo person
B1, with the smallest form of B2: one `goals` file, at most three lines, each a measure and today's value. Why: without B1 a solo person has nobody to do the product role; without the file the goal vanishes after the first ticket. If you cannot measure it yet, the first ticket is to measure it.

"Improve SEO" walk-through: measure = non-brand search clicks per month; today = unknown, so ticket 1 reads it from search console; then candidates (pages not indexed, missing titles, no content for the questions people ask); you pick one; it goes through A and the bet.

## 4. Evidence quality and gaps

- Strongest: the method sources (Shape Up, Torres, impact mapping) and the vendor docs, for what the practices ARE, not that they work for agents.
- Research on clarifying questions is about coding tasks with simulated users, not about turning ideas into requests.
- Nothing found comparing A1 with A2, on agents breaking goals down, or on solo builders specifically.
- Trove: no book on shaping or product discovery found (title search and table-of-contents grep of the likely books; not every book was opened). The Field Guide's intake and product chapters (pp. 6-7, 183, 187) have no concretising step. It was not searched page by page.
- Not verified: the body of Shape Up's "Responding to raw ideas" and "Who shapes" sections did not come through the fetch; ClarEval beyond the abstract; exact quote wording (fetch summaries).
- Suggested site label for both new decisions: `thin_evidence` on the recommendation.
