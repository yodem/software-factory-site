# Direction

Composition and flow: Yotam's design conversation, given 2026-12-29 with "execute it".
Look: **the dusk plant** (Yotam, 2026-12-29: "its a good direction", then "We can start with these" about its rooms). Skyline, open tower and view from above are dropped; `render/sketch.py` can still draw them.
Home: a vercel site, not an artifact; the artifact is only for review rounds. Live since 2026-12-30 at https://software-factory-site.vercel.app (his yes); deploy with `vercel deploy --prod`.

## Round 3 decisions
- Three levels in every room: each level adds machines and people, nothing moves or goes away.
- Small decisions are folded into the question they belong to (`DETAILS` in `lib/levels.ts`): 14, 36, 57 questions instead of 14, 42, 110. All 110 stay; a folded one stands at the guide's suggestion and has a "Change" link. The split is Claude's draft.
- Your team's standard is visible on every question, with a starting point. Code review has its own, with the number of reviewers and one concern for each.

## Thesis
A working model of a factory you can walk into. It starts gently and shows nothing you did not ask for.
The model gets you to the right room; from the first decision on, plain cards take over.

## From the conversation
- No sidebar, no crowded home, no unexplained "Foundation".
- Click a room, zoom in, read two sentences and what the room contains, then choose: options or background.
- Intake is its own room, apart from Plan. Plan holds spec and planning.
- Options are cards like a multiple-choice question: explanation, example, "Why this?" with pros and cons.
- Sources collapse to one line with a score; the rest is one click away. Background sits behind "?".
- Keep all the information, and the standards. Shortest path to something in hand.
- Output: one prompt holding the template. The agent writes the template to disk, installs, and makes its own local skill.
- The template comes back: paste it in and continue. A weak-link check says what is defined worst.
- Links for agents: this site, the NotebookLM notebook, the Trove book.

## Decided while building
- Nine rooms, after the nine-box slide: number, name, one plain question. Review is split from Verify, Foundation becomes
  Groundwork, drawn as the floor under the others.
- Every room opens on one first question, always in the beginner layer.
- Seven of the old stations became nine rooms; every component and decision keeps its id, so old exports stay readable.

## Levels (Yotam, 2026-12-29)
- The model shows blurred and bright behind three cards: Beginner, Intermediate, Advanced. Esc means Beginner.
- Layers: a higher level adds things to a room and removes none. Each thing in a room is one component (`lib/levels.ts`).
- Which decision sits where is Claude's draft. A test enforces that no level shows a decision that depends on a hidden one.

## Round 2 (Yotam, 2026-12-29)
- Realistic models. One after the other like a train, or a factory with rooms. The four earlier directions are gone.
- Every machine has its own outline at all times; hover gives a short text.
- Much less text. A question shows short option names; the rest is behind "More" and "?". A test caps the words.
- Groundwork is never hidden: on a gantry above the train, on an open terrace in front of the floor.

## How the pictures are made
`render/`: `fetch_assets.py` (CC0 models from Poly Haven), `kit.py` (41 machines), `build.py <train|floor> <level>`, `go.sh` (the same on the
dev server's GPU), `trace.py` (web pictures and outlines). Change a machine in `kit.py`, render, trace, build.

## References (Mobbin, 2026-12-29)
- Notion, https://mobbin.com/screens/99396b7b-c21d-4cea-8956-4942c2b9aae6 : one question, options of a few words.
- Gamma, https://mobbin.com/screens/94f92355-3d37-4e0c-b725-35da2cb8ea65 : tick boxes when several answers fit.
- Zillow 3D Home, https://mobbin.com/screens/de351a24-d7b2-47b9-a330-507c90fb177d : names inside the picture, a map of every place beside it.

## The document view (2026-12-30)
From a visitor: "Personally I would prefer a document. It is very heavy on my eyes: the transitions, and having to go into every point to get more details."
- `/doc/`: the whole guide on one page. No pictures, film or movement, and nothing to open. Same levels, same answers, same template.
- Offered on the opening cards and in the header. The last view used is remembered, so a reader never meets the factory again unless they ask.
- Skipped the 3+1 options round: the request already says what it is.

## Second reader round (2026-12-31)
This replaces the nine rooms and the question counts above.
- Eight stations, numbered 1 to 8 in the order of the work. Setup stands apart, has no number and is under every station.
- 112 decisions. Beginner asks 16 questions, Intermediate 39, Advanced 59.
- Search engines and answer engines: each page has its own title, description, canonical address, share picture and structured data (`lib/seo.ts`).
- Agents: a Markdown copy of every page, `llms.txt`, the whole guide in `llms-full.txt`, the sitemap and `robots.txt` (`scripts/agent-files.mjs`).
  `vercel.json` sends each Markdown copy with the address of its page as canonical.

