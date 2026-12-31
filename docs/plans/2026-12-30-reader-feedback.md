# Plan: what the first readers said (2026-12-30)

Sources: one reader's written notes, a voice message, a screenshot of the open card, and chat questions. Quotes are in the Website Guidebook ledger.
What must stay, because they praised it: levels first, the strip under the plant that lights up a building, "What happens here", the card's structure, people that move, and moving fast through all the rooms.

| # | They said | What we found | What we do | Lane |
|---|---|---|---|---|
| 1 | No place at the start to run something in Claude and give back a summary, as the artifact had | True. The site only reads its own template | `/start/`: copy a prompt, the agent looks at the project, paste the answer, everything it found is filled in. Optional, never a wall | start |
| 2 | "What happens here" is perfect, and should be at the top | It is folded, under the machines | Open, first thing in every room | card |
| 3 | In Plan every option says "thin evidence" | Bug: an option without its own source gets that label. 16 decisions are affected | Only what the guide marks as thin says so. Others show the sources of the question. Find and check real sources for them | card, evidence |
| 4 | With no way to check yet, nothing to lean on | No word for a team that starts from zero | A "Nothing yet? Start here" line on the suggested option | card, words |
| 5 | Standard: today or wanted? By hand or by Claude? | The text does not say | "How you want it from now on. Leave it empty and your agent drafts it for your yes." Today has its own field, filled by step 1 | card, start |
| 6 | Options clearer but still busy; not always clear what they mean in practice | "More" opens a definition first | "In practice" with an example comes first; fewer things at rest | card, words |
| 7 | Screenshot: the card scrolls down and sideways | Small laptop windows were not tested | No scroll from 1100x600 up; examples wrap | card |
| 8 | Groundwork: unclear, and confusing on hover | A coined name; its outline lies behind every building | Name: Setup. Only its own deck reacts | words, scene |
| 9 | The order is unclear without the buttons below | Learn stands before Ship, nothing links the buildings | Buildings stand in order, with a numbered route drawn between them | scene |
| 10 | Does a raw idea come before Product? Intake first makes more sense | He is right for his case, and for ours: a request is made concrete, then weighed | Intake is 1, Product is 2. Intake says it takes a raw idea and makes it concrete | scene (with 9) |
| 11 | No plan in Beginner, and it is the heart of it | True: the decision board starts at Intermediate | The plan joins Beginner: 15 questions | scene (its picture changes) |
| 12 | People look a bit cheap and sometimes broken; the scales hide them | Outlines crossed people; someone stands inside the scales | Outlines go behind people; nobody stands in a machine; check all 27 rooms | scene |
| 13 | Questions are in the present tense, so it is unclear whether they ask how I work or how I want to work | True for 12 of the 14 written questions. The other 43 have no plain wording, only a technical name | Every question asks about the factory you want: "should" or "will". Only "What do you have today?" asks about today, and says so. All 57 get a plain question | words |

## Releases
- A, tonight: 1 to 7 and 13, the new name in 8, and the outlines in 12.
- B, when the new pictures and films are ready: 8 (hover), 9, 10, 11, 12. The order of the rooms and their pictures change in one release, so numbers and buildings never disagree. Until then people keep moving in the old picture.

## Decisions
- D1 Intake before Product. Context: two rooms, one queue. Decision: request, make concrete, weigh, plan. Consequence: numbers change; ids and addresses do not, and old templates still load.
- D2 "Setup" for Groundwork. Context: "Foundation" and "Groundwork" both failed. Consequence: the id and address `groundwork` stay.
- D3 The start step is optional and on its own page. Context: a first visit should give something before it asks.

## Checks
`pnpm typecheck`, `pnpm vitest run`, `pnpm build`, Playwright (page, doc, start, motion), then a look at every changed screen, then the same tests on the live site.

## Status, 2026-12-31
Releases A and B are live, all 13 rows. People move in every room at all three levels.
- The start prompt was run by a fresh agent on this project: 29 questions noted, no warnings. It led to three fixes in the prompt and to `agents/options.md`.
- Every option of all 110 decisions has a plain short name (`lib/short.json`, checked in `tests/words.test.ts`).
- Left as it is: on the home screen at Intermediate and Advanced, the workers those levels add stand still. Their own film takes about 2.5 hours a level on the Mac.
- Next: three to five readers. Ask what order the work goes in, what they would do first, and where they got stuck.
