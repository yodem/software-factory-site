# Second reader round: Setup off the line, and a place for raw ideas (2026-12-31)

kind: feature
size: standard
repo: /Users/yotamfromm/dev/software-factory-site
worktree: /Users/yotamfromm/dev/software-factory-site/.claude/worktrees/feedback-round-2
branch: feedback-round-2
base sha: 4d587aa

Kill if: three further readers still ask what Setup is, or skip the raw-idea question.
Decider: Yotam, at sign-off and from the next three readers.

## In plain words
A reader said the site now makes a factory feel possible, and named three gaps. Setup carries number 9 although it is not a step, so it leaves the numbered line and stands apart, without a number. Nobody takes a raw idea ("semantic search on the site") and makes it concrete, so Intake gets that as its first question, with its own machine. A goal ("improve SEO") is not a piece of work yet, so Intake gets a question for that too. The hover card that ran into the title is fixed. Intake stays before Product: that is live, and the reader agrees.

## Goal criteria
- G1 Setup has no number and is not in the numbered line: eight stations, 1 to 8, and Setup apart from them, still easy to find.
- G2 Beginner asks how a raw idea becomes a concrete request, before the ticket question, with a machine of its own in the Intake room at all three levels.
- G3 From Intermediate on, Intake asks what happens with a goal that is not yet a piece of work.
- G4 The hover card never covers the title or the line under it, from 1100x600 up.
- G6 [A1] Search engines and AI answers can find, read and cite every page, and an agent can use the whole guide without a browser.
- G5 Saved answers and old templates still load, and no address changes.

## Decisions
- D1 Setup has no number and stands apart from the line, without a sign in the plant. Alternatives: keep it as number 9, or make it number 0; both still read as a step. Consequences: people find it in the strip, not in the picture. Measure: readers who ask what Setup is or why it comes last (0 of the next 3). Review: 2027-01-31.
- D2 A raw idea is made concrete in Intake, before Product weighs it. Alternatives: make it Product's first move, or a tenth room. Consequences: Intake does more than collect, and Product always gets something it can weigh. Measure: readers who ask who handles a raw idea (0 of the next 3). Review: 2027-01-31.
- D3 A goal gets its own question from Intermediate on. Alternatives: fold it into the raw-idea question, or leave goals out. Consequences: Beginner grows by one question and not by two. Measure: readers at Intermediate who leave the goal question open. Review: 2027-01-31.
- D4 The agent drafts its reading and you correct it is the suggested way for a raw idea. Alternatives: suggest the interview (grilling), which is better for a big, vague idea but needs you there for longer. Consequences: marked as thin evidence, because nobody has compared the two. Measure: how often readers pick the interview instead. Review: 2027-01-31.
- Challenge: two questions, one machine and one name off the line. Alternatives: only reword Intake's text, which already promises this and did not convince the reader. Consequences: the plan is wrong if the new question feels like the ticket question again; so its options are about how the idea becomes clear, never about what the ticket says.

## Changes
- A1: search engines, AI answers and agents get full access (cause: new wish)
- Step 3 runs in its own worktree, so that Step 5 can run beside its films (cause: plan fault)

## Insights
- none yet

## Assumptions
- proven: Setup is already left out of the drawn route but has n: 9 (lib/rooms.ts:33, components/stage.tsx:26).
- proven: on the live site at 1100x600 the hover cards of Setup and Plan overlap the title area; at 1280x720, 1440x900, 1728x1000 and 1920x1080 none does (measured on the live site 2026-12-31; the card is placed at components/stage.tsx:85).
- proven: the ticket question refuses a ticket without a stated problem, and nothing says who states it (content/source/components/intake.json:14).
- proven: no study was found that compares drafting with interviewing for raw ideas, so both new questions carry the thin-evidence mark (docs/plans/2026-12-31-second-reader-round/research.md:151).
- proven: the last render of the three Intake rooms took 16, 18 and 26 minutes on this Mac (render/out/mac-intake-1.log in the main checkout, and its two siblings; the job is render/sketch.py:270).
- inferred: a small table fits in the Intake room without hiding a machine or a person; Step 3 settles it with one test frame per level before the films.

## Out of scope
- The film of the whole plant: the new machine is too small to miss there, and each level takes hours.
- The Trove book and the NotebookLM notebook, which keep the 110 decisions they have.
- What the factory does with work that is not code (sales, content): the goal question says so and stops there.
- Moving Intake or Product: the order is already the one the reader asked for.

## Review focus
- Old templates and saved answers, keyboard and phone access to Setup, and whether the new questions stay distinct from the ticket question, the queue question and the plan's clarifying questions.

## Validation
- The whole browser suite passes on the built site, then again on the live site after the deploy.
- A look at the home screen, the Intake room at three levels, the document and the template at 1100x600, 1440x900 and phone size.

## Step 1: Setup leaves the line, and the hover card keeps off the title [G1, G4, G5]
executor: subagent claude-sonnet-5-5
files: lib/rooms.ts, lib/template.ts, lib/start.ts, components/factory.tsx, components/stage.tsx, components/doc.tsx, components/output.tsx, app/page.tsx, app/[room]/page.tsx, app/guide/page.tsx, app/guide/[room]/page.tsx, app/globals.css, app/layout.tsx, scripts/agent-files.mjs, README.md, tests/site.e2e.ts, tests/doc.e2e.ts, tests/content.test.ts, tests/template.test.ts, tests/start.test.ts
Contract:
- Setup has no number anywhere: signs, strip, document, guide, template, start prompt, agent files. The id and address `groundwork` stay.
- The plant shows eight signs and eight outlines. Setup stands apart, before the strip's eight stations, with the words "under every station"; on a phone too.
- The array ROOMS keeps its order, so the home link still opens Intake and the walk from question to question goes 1 to 8 and then Setup. Only lists (strip, document, guide, template, template page, agent files) show Setup first, through one shared helper. Weak links keep the order of ROOMS.
- "Nine rooms" and "nine stations" become eight stations and Setup, wherever a visitor or an agent reads them.
- Tests: no list prints a number for Setup; a template headed `## 9. Setup` still loads.
- The worktree has no node_modules: run `pnpm install --frozen-lockfile` first.
- The hover card moves aside when it would touch the title or the line under it.
- check: pnpm vitest run
- check: pnpm typecheck
- check: test "$(node -e "import('./lib/rooms.ts').then(m => console.log(m.ROOMS.filter(r => r.n).map(r => r.n).join('')))")" = 12345678

## Step 2: Two questions for raw ideas and goals [G2, G3, G5]
executor: subagent claude-sonnet-5-5
after: 1
files: content/source/components/intake.json, content/source/option-details/intake.json, content/source/components/spec.json, content/source/data.json, lib/levels.ts, lib/plain.ts, lib/short.json, lib/starter.ts, lib/rooms.ts, app/guide/page.tsx, components/doc.tsx, scripts/agent-files.mjs, README.md, tests/content.test.ts, tests/words.test.ts, tests/doc.e2e.ts, tests/card.e2e.ts, tests/site.e2e.ts, tests/start.e2e.ts, tests/evidence.test.ts
Contract:
- `intake.raw-idea`, Beginner, the first question of the room (`first.leaf` in lib/rooms.ts too, so a returning visitor sees Intake as not answered yet, which is true): "How should a raw idea become a clear request?" Options: the agent drafts its reading and you correct it (suggested), the agent interviews you, you write it yourself. Its explanation says: save the raw line at once, make it clear when you pick it up, and never ask about design here.
- `intake.goals`, Intermediate: "What should happen with a goal, such as better SEO?" Options: the agent proposes a measure and a few ideas and you pick (suggested), a short list of goals that feeds the queue, send it back with one question. It says that a goal may need work that is not code.
- Both belong to a new machine, `first-talk`, "The first talk", which stands first in Intake.
- Every source is opened again before it goes in; no quote is printed that was not read on the page. Both suggestions are marked as thin evidence.
- The chat option of the queue question only moves requests into the queue; the plan's clarifying questions say they come after the bet.
- Totals become 112 decisions, with 16, 39 and 59 questions. A test holds that `intake.raw-idea` opens the walk and `intake.goals` first appears at Intermediate.
- The agent files say that the Trove book holds 110 of the 112.
- check: pnpm vitest run
- check: pnpm typecheck
- check: test "$(node -e "import('./lib/levels.ts').then(m => console.log([1,2,3].map(l => m.path(l).length).join()))")" = 16,39,59

## Step 3: The new machine in the Intake room [G2]
executor: subagent claude-sonnet-5-5
after: 2
files: render/kit.py, render/sketch.py, render/rooms.json, lib/scenes.json, public/scene/intake-1.webp, public/scene/intake-1-s.webp, public/scene/intake-1.mp4, public/scene/intake-1-s.mp4, public/scene/intake-2.webp, public/scene/intake-2-s.webp, public/scene/intake-2.mp4, public/scene/intake-2-s.mp4, public/scene/intake-3.webp, public/scene/intake-3-s.webp, public/scene/intake-3.mp4, public/scene/intake-3-s.mp4
Contract:
- A small table with a rough sketch on it, before the shelves, with a person at it. One test frame per level is looked at before any film is made; nobody stands in a machine or a wall, and nothing hides another machine.
- The main checkout's render/out is never changed. Clone it into the worktree (`cp -c -R`), link render/.venv and render/assets, and in the clone only: remove the close-b-intake, id-intake and who-intake pictures and the Intake entries of made.json, because the scripts reuse them. Then make all of them again.
- The films run in the background, one level at a time, about an hour in all.
- The other rooms' pictures and outlines stay as they are.
- check: test "$(node -e "const s=require('./lib/scenes.json');console.log([1,2,3].filter(l=>s.rooms['intake-'+l]['first-talk']&&s.roomLoops.includes('intake-'+l)).length)")" = 3
- check: test "$(git diff --name-only main -- public/scene | grep -c intake-)" = 12
- check: test "$(git diff --name-only main -- public/scene | grep -vc intake-)" = 0
- check: node -e "const a=JSON.parse(require('child_process').execSync('git show main:lib/scenes.json',{maxBuffer:1e9})),b=require('./lib/scenes.json');for(const s of [a,b])for(const k of ['rooms','who'])for(const l of [1,2,3])delete s[k]['intake-'+l];require('assert').deepStrictEqual(b,a)"
- check: manual the Intake room at three levels: the table reads as a place where an idea is talked through

## Step 4: The whole site, looked at and tested [G1, G2, G3, G4, G5]
executor: subagent claude-sonnet-5-5
after: 3
files: tests/site.e2e.ts, tests/card.e2e.ts, tests/motion.e2e.ts, docs/lessons.md, docs/direction.md
Contract:
- Install the test browser first (`pnpm exec playwright install chromium`); it is missing on this Mac.
- The sitemap keeps every address it has on main and gains only the four pages of the two new questions.
- New browser tests: "the hover card keeps off the title", for every station at 1100x600, 1280x720 and 1440x900, first shown to fail on the old code; Setup is reached by mouse, by keyboard and on a phone; a saved answer from before this round still loads.
- check: SITE_URL=http://localhost:4173 pnpm build
- check: pnpm exec playwright test -g "keeps off the title"
- check: pnpm test:e2e
- check: manual screenshots of home, Intake, document and template at 1100x600, 1440x900 and phone size

## Publish
- Push the branch and open a pull request in yodem/software-factory-site.
- Merge it into main after the review is clean and the tests pass.
- Deploy to https://software-factory-site.vercel.app with vercel deploy --prod, from the main checkout after the merge (only that folder is linked to the project), then run the browser tests with BASE_URL set to that address.

## Addendum A1
Reason: Yotam asked during the build that the site has SEO, GEO and is accessible to agents (2026-12-31). Measured on the live site that day: every page has a title, a description and its text without a script; robots.txt, sitemap.xml, llms.txt and 120 Markdown files are served. Missing: a canonical address, share pictures, structured data, a link from a page to its Markdown copy, one file with the whole guide, and change dates. The home page never says in its text what a software factory is. Step 4 runs after this step too. Not part of this: a domain of its own, Search Console (needs his login), links from other sites.

## Step 5 [A1]: Found by search, cited by AI, usable by agents [G6]
executor: subagent claude-sonnet-5-5
after: 2
files: app/layout.tsx, app/page.tsx, app/[room]/page.tsx, app/[room]/[decision]/page.tsx, app/doc/page.tsx, app/start/page.tsx, app/output/page.tsx, app/guide/page.tsx, app/guide/[room]/page.tsx, app/guide/[room]/[decision]/page.tsx, lib/seo.ts (new), scripts/agent-files.mjs, components/doc.tsx, app/globals.css, vercel.json, public/og.png (new), .gitignore, tests/seo.e2e.ts (new)
Contract:
- Every page: its own title of at most 60 characters and description of 70 to 160, one absolute canonical address to itself, Open Graph and Twitter data with a picture of 1200x630, and structured data that says only what the page shows: WebSite and Organization on home, BreadcrumbList and Article on the rest where true. No person is named and nothing is claimed that the page does not show.
- A question page is titled by its plain question; its guide page by the decision's name, so the two never compete.
- Home and the document say in their text, without a script, what a software factory is, in two sentences that stand on their own.
- Every page links to its Markdown copy in its head (`rel="alternate" type="text/markdown"`), and llms.txt says how an agent uses the site: read, choose, write factory/template.md. `llms-full.txt` holds the whole guide.
- The sitemap lists only pages that answer, name themselves as canonical and can be reached by links without a script; change dates come from the content, or are left out.
- robots.txt keeps allowing everyone.
- check: SITE_URL=http://localhost:4173 pnpm build
- check: pnpm exec playwright test tests/seo.e2e.ts
- check: pnpm vitest run
- check: test -s out/llms-full.txt
