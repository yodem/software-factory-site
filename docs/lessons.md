# What went wrong, and what changes

Read this before each design round. After each round, add what missed and the rule that would have caught it.

## Round 1: four stylised models
| What missed | Why | Rule from now on |
|---|---|---|
| Looked like toys, not a factory | I began from a written description and never asked for a photo | Begin from Yotam's pictures. No pictures: ask for one before modelling |
| Too much text | I moved the old content over, then styled it | Decide the picture first; text only where the picture cannot say it |
| Groundwork hidden | I treated "foundation" as something underneath | Every station is visible at first sight |

## Round 2: train and factory floor
| What missed | Why | Rule from now on |
|---|---|---|
| A literal train | "Like a train" meant "one after another". I built the comparison, not the point | Write the point of a comparison in one line and draw that |
| No people | The first conversation says "people working" and "someone at a board". I never checked the render against it | Go through his own words line by line before showing |
| Only parts on a floor | I drew objects; he asked for a place where work happens | Each station shows a person doing the step |
| 41 machines finished and tested before he saw the idea | I polished before the composition was agreed | Sketches first: same scene, several views. No site work before the pick |
| I called it done because tests passed | Tests cannot see that it is the wrong picture | Put each render beside his photos and compare before sending |

## Check for every render (all must be yes)
1. Beside his three photos, does it look like the same kind of place: towers of different heights, dense pipes, open sky, worn metal?
2. Can I see people at first glance, and is each one doing something?
3. Do the stations read one after another, left to right, with no train?
4. Are all nine visible, Groundwork included?
5. Would he say "a real factory" within five seconds, with the labels hidden?
Never: rail wagons, toy shapes, objects without a place, an empty yard.

## Rounds

### Round 3: an outdoor plant, four views
- Dropped before showing: a road view (half the picture empty), painted roofs (toys), a rusty tank shaped like a rocket, boxy haze around the smoke.
- Yotam on dusk and skyline: "its a good direction".
- Skyline first had an empty yard and a row of garages; now the bays step in and out, and crews work in the yard.
- I parked a truck in front of two stations twice. Rule: nothing stands between the viewer and a station.
- Yotam on the rooms: "We can start with these", with three levels, fewer nitpicking decisions, visible standards.
- A render job failed at the start and I reported it as running. Rule: every long job makes one test frame first, and I look at it before I say it runs.
- The card covered the last machine at Advanced. Rule: check each room with the card open, at the highest level.

### Live, and longer motion (2026-12-30)
- Yotam: the loop should be "longer so it won't seem like an animation", and the zoomed-in part should move too.
- The first loop was five seconds and people faded at the join. Rule: people never appear or vanish in view; they walk in and out of the picture, and a gesture plays at the speed it was recorded.
- The first upload served only the agent files, because the project had no framework set. Rule: after a deploy, open every address in the sitemap and run the browser tests against the live site (`BASE_URL=... pnpm test:e2e`).
- Yotam on the live home screen: "the people walk very fast. It needs to be very slow so that people won't even see that it's a loop." I was rendering a longer loop with even faster walkers. Rule: slow comes before long. People stroll (0.75 m/s), gestures run at 0.7 of the recorded speed, smoke at half speed, and I watch the film at real size and speed before it goes up.
- I froze the people as a stopgap; Yotam: "now people dont move on the home screen, do you even test yourself?" The test only checked that the film plays. Rules: a stopgap never removes what he asked for; every check is first run on a broken version and must fail there (`tests/motion.e2e.ts` was: 0 changed pixels frozen, about 7000 moving); after each upload I look at the live page.
- Yotam: "the quality of the characters is very poor". Films were 1500 to 1632 px wide on a retina screen that needs about 3000, textures were halved, skin and cloth were one plain material. Rule: judge a picture at the size and pixel density he sees it, a crop at 100%, never a small sheet.
- Yotam: the side panel should grow with its content, no vertical scroll. Rule: one thing open at a time, the card fits its content, and a test opens everything at 1440x900 and 1280x720 and fails if anything scrolls or is cut off.

## Sharper films (2026-12-30)
- The filmed part of a room was measured from the bones, and hair and fingers reach past them, so heads were cut and hair stayed behind. Rule: leave room around the bones, and `trace_site.py` refuses a film where somebody is cut off.
- I rendered six rooms before I looked at one finished film. Rule: finish and watch one piece before the rest is rendered.
- The Product room film (Beginner) was approved: "looking good - keep going in this direction".
- Machine outlines ran over the people in front of them, and two reviewers faced away from each other. Rule: look at each finished room as a visitor sees it, with outlines and panel, not only at the film.

## First readers (2026-12-30)
- The factory impressed more and explained less: "I don't really get the order without the buttons below". Learn stood before Ship and nothing joined the buildings. Rule: things that come in an order stand in that order, with numbers and a line; a picture is checked by asking a stranger what comes next.
- "Foundation" and then "Groundwork" both confused people. Rule: a name nobody has to be taught, here Setup.
- The start step of the old artifact (run a prompt, paste the summary) was lost in the rebuild. Rule: before a rebuild, list what the old one could do and tick each item off.
- An option with no source of its own was labelled "Thin evidence". Rule: a missing value is never shown as a bad value.
- Questions in the present tense read as "how do you work today". Rule: a question about the wanted state says should or will; what is true today has its own field.
- The part they liked most, "What happens here", was folded at the bottom. Rule: the text that explains a place is open and comes first.
- Small laptop windows were never tested, and the card scrolled there. The test now starts at 1100x600.
- Long renders waited hours for one busy machine. Rule: when a queue stands still, look why at once, and move the work instead of waiting.
- A worker stood inside a wall, and only looking at the finished picture showed it. `sketch.py` now refuses a place too close to a wall.
- "Some small decisions still have technical names" was really 40 of the bigger questions too; I had only looked at Beginner. Rule: a rule about wording is a test over all of the content.
- A build that ran in the background replaced the files under the test server, and 30 tests failed for no reason. Rule: never build while tests read the same folder.
- An upload was refused because it carried the workshop. `.vercelignore` now lists what the site does not need.

## Second reader round (2026-12-31)
- Setup carried the number 9 and readers took it for the last step. Rule: a number says "step", so what is not a step gets none.
- Intake's text promised to make raw ideas concrete, and no question did it. Rule: every promise in a room's text needs a question.
- A hover card covered the title, and only at small windows. Rule: a hover card is tested against the title at small windows (`tests/site.e2e.ts`, from 1100x600).
- White words lay on bright towers on a phone, and on a desktop too once the text grew. Rule: words on a picture get a shade sized by the words, and contrast is measured on the rendered picture, not judged from the colours.
