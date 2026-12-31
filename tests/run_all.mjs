// Runs every suite: scenario compile + validation, core simulation, round UI play-throughs, world smoke test, seasons, screenshots, street props, pedestrians, the tram.
import { execSync, spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import os from 'node:os';
const steps = [
  ['compile scenarios', 'python3 tools/compile_scenarios.py'],
  ['question matcher is up to date', 'python3 tools/train_asked.py --check'],
  ['introductions and repeats: what was learned is up to date', 'python3 tools/train_intro.py --check && python3 tools/train_heard.py --check && node tools/train_again.mjs --check'],
  ['game master sheets and briefs match the scenarios', 'python3 tools/make_docs.py --check'],
  ['compile company floors', 'python3 tools/compile_floors.py --check'],
  ['validate scenarios', 'node tests/round/validate.test.mjs'],
  ['company content: contacts sound like different people, and plain questions reach the facts', 'node tests/round/content.test.mjs'],
  ['introductions and repeats: free, no finding, and the same answer', 'node tests/round/intro.test.mjs'],
  ['an answered question with something around it: a repeat is free, more costs one', 'node tests/round/oncemore.test.mjs'],
  ['people answer the question that was asked', 'node tests/round/asked.test.mjs'],
  ['news in a talk comes after so many questions, free or not', 'node tests/round/news.test.mjs'],
  ['core simulation', 'node tests/round/core-sim.test.mjs'],
  ['design shapes fit the scenario', 'node tests/round/shape.test.mjs'],
  ['speed on the design card: live, minutes, hours or batch', 'node tests/round/speed.test.mjs'],
  ['scope push: holding the first slice when asked to add to it', 'node tests/round/scope.test.mjs'],
  ['problem card metric: graded in the player\'s own words, tool counts score 1', 'node tests/round/metric.test.mjs'],
  ['bad news: telling the executive a date slipped', 'node tests/round/badnews.test.mjs'],
  ['access blocked: a way inside the rules', 'node tests/round/access.test.mjs'],
  ['a list of topics in one question earns nothing', 'node tests/round/topic-list.test.mjs'],
  ['news after the problem card locks counts only when answered', 'node tests/round/card-edit.test.mjs'],
  ['delivery facts: sponsor, data access, owner, go-live', 'node tests/round/delivery.test.mjs'],
  ['curveballs come from someone in the room', 'node tests/round/curve-from.test.mjs'],
  ['the hands on the plan and the design board: a case goes through where it breaks, and order never scores', 'node tests/round/boardedit.test.mjs'],
  ['eval plan and judge call', 'node tests/round/evals.test.mjs'],
  ['the meeting talks back', 'node tests/round/meeting.test.mjs'],
  ['the call after the test run: ship a part, label more or hold can each be right', 'node tests/round/evalcall.test.mjs'],
  ['scoring checks', 'node tests/round/scoring.test.mjs'],
  ['second draft: one rewrite of the weakest card, scored before and after', 'node tests/round/redraft.test.mjs'],
  ['results lead with one thing: the weakest part, your own words, what a stronger answer adds', 'node tests/round/onething.test.mjs'],
  ['flow map: the design flow drawn as steps, who does each, never scored', 'node tests/round/flowmap.test.mjs'],
  ['takeaways come back: Sam quotes the last one, the debrief checks it', 'node tests/round/takeaway.test.mjs'],
  ['grades you can trust: grounding, Claude-first blend, grader prompt', 'node tests/round/grading.test.mjs'],
  ['gibberish earns nothing: sense check on every card and question, lenient grader, real answers untouched', 'node tests/round/adversarial.test.mjs'],
  ['nonsense typed through every step by hand scores the minimum on every number, and a low ship bar costs', 'node tests/round/nonsense.test.mjs'],
  ['real words that say nothing stay under 2, and nobody who means it is called scraps', 'node tests/round/scraps.test.mjs'],
  ['grader bait: lines written to the grader come out, cap the card and never reach the model', 'node tests/round/bait.test.mjs'],
  ['steering questions: a question written to the stakeholder model gets a scripted decline, costs the question and never reaches a model', 'node tests/round/steer.test.mjs'],
  ['walking skeleton: a first slice that only builds groundwork is capped', 'node tests/round/skeleton.test.mjs'],
  ['plan parts and re-plans in everyday words', 'node tests/round/parts.test.mjs'],
  ['the mistaken belief behind the ask: repeating it is not spotting it', 'node tests/round/belief.test.mjs'],
  ['drawn boards and hand-built test sets count, and the debrief never asks for what they show', 'node tests/round/shown.test.mjs'],
  ['whole rounds by people who saw only the case facts: every card separates strong, middling and weak', 'node tests/round/wide.test.mjs'],
  ['fresh blind rounds, hands and all: strong ones are hired, vague, copied and nonsense ones earn next to nothing', 'node tests/round/fresh.test.mjs'],
  ['follow-ups and finding tags', 'node tests/round/followup.test.mjs'],
  ['open questions get a lead, and following up earns the fact', 'node tests/round/leads.test.mjs'],
  ['hints that know what you found', 'node tests/round/hints.test.mjs'],
  ['the notebook: five headings, your own notes, no points and no giveaways', 'node tests/round/notes.test.mjs'],
  ['career and drills', 'node tests/round/career.test.mjs'],
  ['where you stand: strengths with proof, what to work on and why', 'node tests/round/standing.test.mjs'],
  ['the telescope\'s sights: right for the hour and the weather', 'node tests/round/scopesights.test.mjs'],
  ['the end of the long pier: what bites, when, and the harbor log', 'node tests/round/harbourlog.test.mjs'],
  ['the save file carries side games, lessons and outfit', 'node tests/round/sidesave.test.mjs'],
  ['town mood and townspeople lines', 'node tests/round/town.test.mjs'],
  ['neighbours: short lines, no repeats, no scenario answers, days by the clock and the sky', 'node tests/round/street.test.mjs'],
  ['the Spire: floors, clears and unlocks', 'node tests/round/tower.test.mjs'],
  ['the Spire: live cases, changed questions and who clears', 'node tests/round/tower-cases.test.mjs'],
  ['the Spire: hands-on floors, their marks, saves and what random picks earn', 'node tests/round/tower-jobs.test.mjs'],
  ['the Integration Yard: boards, logs and the service log', 'node tests/round/yard.test.mjs'],
  ['badge rewards: ladder, wardrobe and unlocks', 'node tests/round/cosmetics.test.mjs'],
  ['what the street knows of the side areas is true, and the street opens without loading one', 'node tests/round/side-facts.test.mjs'],
  ['the Decomposition Docks: jobs, crates, order and changes', 'node tests/round/docks.test.mjs'],
  ['your kit: what the side areas carry into client work, and never an answer', 'node tests/round/sidekit.test.mjs'],
  ['Blueprint Works: briefs, traffic runs and Find the Break', 'node tests/round/works.test.mjs'],
  ['Blueprint Works design review: questions, grading, stars and live traffic', 'node tests/round/worksreview.test.mjs'],
  ['Blueprint Works: today\'s commission, failing-run traces, copied drawings, napkin ranks', 'node tests/round/worksdaily.test.mjs'],
  ['side zones\' practice cards: which plan works at a wagon, the napkin-math board', 'node tests/round/sidegames.test.mjs'],
  ['team board and points', 'node tests/round/team.test.mjs'],
  ['lessons and the guide', 'node tests/round/learn.test.mjs'],
  ['the learning center\'s bench: every exercise fair and solvable', 'node tests/round/bench.test.mjs'],
  ['the line between steps and one tip at a time: short, one for every part, no answers', 'node tests/round/joins.test.mjs'],
  ['multiple choice not guessable by length or position', 'node tests/round/mcq-bias.test.mjs'],
  ['the interface\'s size: a step for every screen', 'node tests/round/scale.test.mjs'],
  ['people react to cards, answers and the explain-back', 'node tests/round/reactions.test.mjs'],
  ['Sam asks about the player\'s own board, test set and call', 'node tests/round/samreview.test.mjs'],
  ['company floors: every room, person and thing reachable, looking round gives nothing away', 'node tests/round/floors.test.mjs'],
  ['every business has a building of its own', 'node tests/world/buildings.test.mjs'],
  ['building fronts: calm, an outline of their own, a door you can find', 'node tests/world/facades.test.mjs'],
  ['street props never overlap', 'node tests/world/props.test.mjs'],
  ['the colour of the light: evenings never brown, nights you can walk in, a mood to every district', 'node tests/world/mood.test.mjs'],
  ['cloud shadows: fair days only, spread out, no popping', 'node tests/world/clouds.test.mjs'],
  ['painted ground: every pixel, every season, and it agrees with where you can walk', 'node tests/world/ground.test.mjs'],
  ['the ground round every company is its own street, stone for stone, and lorries stand on paving', 'node tests/world/surroundings.test.mjs'],
  ['wild plants, the forest edge and the wind', 'node tests/world/greenery.test.mjs'],
  ['stalls, tubs and lawn things; shrubs, benches and tables that differ by place', 'node tests/world/streetset.test.mjs'],
  ['art density: square, even art pixels on every screen, 1x and 2x art side by side', 'node tests/world/density.test.mjs'],
  ['walkways: clear lanes, open doors, crossable squares, one network, walkable rails', 'node tests/world/walkways.test.mjs'],
  ['streets drawn straight, buildings at different depths, painted where you walk', 'node tests/world/layout.test.mjs'],
  ['street furniture makes sense: benches face where you stand, racks serve doors and stops, map posts at decision points', 'node tests/world/placement.test.mjs'],
  ['the shops\' problems: one right way each, never given away by length or place, keepsakes and saves', 'node tests/world/houses.test.mjs'],
  ['Harbor Park map: lanes, doors, one network, rails, props and the gate to the Docks', 'node tests/world/park.test.mjs'],
  ['Yard, Works and Spire maps: not square, levels joined by stairs, every spot reachable, colliders on every drop', 'node tests/world/sidemaps.test.mjs'],
  ['the Spire\'s sixty rooms: every spot reachable, furniture clear, neighbours differ, every piece drawn', 'node tests/world/spirerooms.test.mjs'],
  ['the outdoor camera: the same glide at any frame rate, small slow leans', 'node tests/world/camera.test.mjs'],
  ['Docks camera and quay: you stay mid-window, and the lanes are clear', 'node tests/world/docksview.test.mjs'],
  ['the Spire from the hill: a lantern a floor, the pennant, the height board', 'node tests/world/spireheight.test.mjs'],
  ['skirt: the side zones carry on past their edges, never black', 'node tests/world/skirt.test.mjs'],
  ['tram network: the city and Harbor Park loops joined by one line', 'node tests/world/tramline.test.mjs'],
  ['World Map geography: every place on one map, wavy edges, roads and the tram where the game joins them, a way everywhere', 'node tests/world/worldgeo.test.mjs'],
  ['map names and routes: no name covers anything at any size, a way to every door', 'node tests/world/maplabels.test.mjs'],
  ['side zones: a tap walks round what is in between', 'node tests/world/zoneway.test.mjs'],
  ['map edges: one table pairs every walking exit and every rail crossing', 'node tests/world/edges.test.mjs'],
  ['buildings block only their ground base', 'node tests/world/behind.test.mjs'],
  ['speech bubbles stay on screen and step aside', 'node tests/world/speech.test.mjs'],
  ['business signs fit their plates', 'node tests/world/signs.test.mjs'],
  ['doors line up with the art and stay on the map', 'node tests/world/doors.test.mjs'],
  ['local bridge: CLI flags, locks, uploads through the bridge', 'node tests/server/bridge.test.mjs'],
  ['team server: server-scored rounds, tokens, IAP, boards, uploads (Postgres too with TEST_DATABASE_URL)', 'node tests/server/server.test.mjs'],
  ['model gateway: providers, fallback chain, hosted model calls, server grading', 'node tests/server/gateway.test.mjs'],
  ['hosting files: GKE manifests, models config, Dockerfile', 'node tests/server/deploy.test.mjs'],
  ['public build: no facts or answer keys in the server-backed page, round packs, fact views', 'node tests/server/public.test.mjs'],
  ['model calls per round: the scripted referee settles what it is sure of, held-out precision, calls per question', 'node tests/server/efficiency.test.mjs'],
  ['cloud saves: merge rule, save API (Postgres too with TEST_DATABASE_URL), two computers through the bridge', 'node tests/server/cloudsave.test.mjs'],
  ['npm run setup: config folder, CLI and server checks, three modes, play / serve / admin with no flags', 'node tests/server/setup.test.mjs'],
  ['3D buildings: every wall, rail and step blocks where it is drawn, every door reached only by its own way in', 'node tests/world/boundaries.test.mjs'],
  ['street furniture and tram doors', 'node --test tests/world/streets.test.mjs'],
  ['town activity reservations and routes', 'node --test tests/world/routines.test.mjs'],
  ['go-live: eight weeks at all 25 companies, strong, weak and repaired, saves and scores untouched', 'node tests/round/golive-companies.test.mjs'],
  ['go-live saves: rounds from earlier rules stay as they were, and endings say what happened', 'node tests/round/golive-saves.test.mjs'],
  ['go-live needs thinking: no opening word, length, position or kind of move wins more than about a third', 'node tests/round/golive-choices.test.mjs'],
  ['engagement steps: the board, its cases, the test set, the meeting and their scores', 'node tests/round/steps.test.mjs'],
  ['players who paste, guess or barely try never pass, and a careful one does', 'node tests/round/players.test.mjs'],
  ['playtest, the scoring: boards with no model, eval hours and names, what a pile may say went wrong, deadlines', 'node tests/round/playtest.test.mjs'],
  ['good boards in plain words hold, and boards nobody looks at do not', 'node tests/round/plainboards.test.mjs'],
  ['build', 'npx vite build game --logLevel warn'],
  ['speed: the published page opens and answers as fast as it did, no slower', 'node tests/perf/speed.mjs'],
  ['old saves load: every step of a round kept by an earlier version', 'node tests/saves/load.mjs --no-build'],
  ['the plan and the design board by hand: drag, order, undo, link, snap, and a case that shows where it broke', 'node tests/round/boardhands.mjs'],
  ['engagement steps by hand: brief to debrief, board by keyboard and touch', 'node tests/round/engagement.mjs --no-build'],
  ['the evals step on a screen: the tray, the bar, what goes live, a reload', 'node tests/round/evals-ui.mjs'],
  ['town guide conversations and dismissal', 'node tests/world/town-talk.mjs --no-build'],
  ['nonsense rounds in the real page: every score, the skill map and the second draft stay on the floor', 'node tests/round/nonsense-ui.mjs'],
  ['random work words in the real page stay under 2 on every card', 'node tests/round/nonsense-ui.mjs hc-refill-01,lg-dispatch-01 @words'],
  ['playtest, what you typed survives: the executive meeting and your questions', 'node tests/round/playtest-ui.mjs --only=774,774b,766,765'],
  ['playtest, evals over the hours, the letter, the two boards in the debrief', 'node tests/round/playtest-ui.mjs --only=762,763,773,777,779,780,781'],
  ['the end of a round: the one thing first, closing at any point keeps everything, and the card leads on', 'node tests/round/results-ui.mjs'],
  ['go-live: eight weeks after a strong and a weak design', 'node tests/round/golive-ui.mjs'],
  ['engagements under way: several at once, damage, two computers, a copy loaded elsewhere', 'node tests/round/visits.test.mjs'],
  ['leaving from every step, visiting another company and coming back; two tabs; a full house; a damaged save', 'node tests/round/visits.mjs'],
  ['a round survives other tabs, stale replies and reloads', 'node tests/round/round-recovery.mjs --no-build'],
  ['side-area labs: load, timeouts, release threshold', 'node tests/round/side-learning.mjs --no-build'],
  ['town life: residents sit, eat, fish and talk', 'node tests/world/town-life.mjs --no-build'],
  ['street life: round a standing player, umbrellas, home at night, news of your round, quick talks', 'node tests/world/street-life.mjs --no-build'],
  ['search the city and world maps, zoom, and find the way', 'node tests/world/destinations.mjs --no-build'],
  ['round play-throughs: two companies in full, Claude mode', 'node tests/round/play.mjs --only=a,b'],
  ['round play-throughs: every other company, 1 of 6', 'node tests/round/play.mjs --only=c --slice=1/6'],
  ['round play-throughs: every other company, 2 of 6', 'node tests/round/play.mjs --only=c --slice=2/6'],
  ['round play-throughs: every other company, 3 of 6', 'node tests/round/play.mjs --only=c --slice=3/6'],
  ['round play-throughs: every other company, 4 of 6', 'node tests/round/play.mjs --only=c --slice=4/6'],
  ['round play-throughs: every other company, 5 of 6', 'node tests/round/play.mjs --only=c --slice=5/6'],
  ['round play-throughs: every other company, 6 of 6', 'node tests/round/play.mjs --only=c --slice=6/6'],
  ['round play-throughs: old saves, resuming and the rest', 'node tests/round/play.mjs --only=d,e,f'],
  ['round interface: typing, errors, dock, review', 'node tests/round/interface.mjs'],
  ['floors and talks fit a short laptop window, a usual one and a big monitor', 'node tests/round/sizes.mjs'],
  ['career screens', 'node tests/round/career-ui.mjs'],
  ['every window: fits, reads, grows, closes (laptops)', 'node tests/round/windows.mjs --no-build --sizes=desk,low,laptop14'],
  ['every window: fits, reads, grows, closes (full HD, wide monitor)', 'node tests/round/windows.mjs --no-build --sizes=hd,wide'],
  ['every window: fits, reads, grows, closes (2560 and 3440 wide)', 'node tests/round/windows.mjs --no-build --sizes=qhd,ultra'],
  ['big monitors by mouse and keyboard: drags stay under the pointer, bubbles and tips beside what they belong to', 'node tests/round/bigscreen.mjs --no-build'],
  ['the plain list, reduced motion and first-version saves in every kind of window', 'node tests/round/states.mjs --no-build'],
  ['team board screens', 'node tests/round/team-ui.mjs'],
  ['world smoke', 'node tests/world/smoke.mjs --no-build'],
  ['tap to walk lands where you tapped, 6 to 60 frames a second', 'node tests/world/tapwalk.mjs --no-build'],
  ['game menu, map and save', 'node tests/world/gamemenu.mjs --no-build'],
  ['settings: every switch in sight, all by keyboard', 'node tests/world/settings.mjs --no-build'],
  ['the notebook beside the page never covers it', 'node tests/round/notebook.mjs --no-build'],
  ['the keyboard is always in sight: every button in every window and step shows it', 'node tests/world/focusring.mjs --no-build'],
  ['never stuck inside a business', 'node tests/world/stuck.mjs --no-build'],
  ['side zones: the World Map, the Spire, edges and the way back', 'node tests/world/zone.mjs --no-build'],
  ['the Integration Yard: east edge, games, wagons and the way back', 'node tests/world/yard.mjs --no-build'],
  ['the Decomposition Docks: south edge, Load the Ship, First Crate and the way back', 'node tests/world/docks.mjs --no-build'],
  ['no black bands round any side zone or Harbor Park, tall, narrow, wide and short windows', 'node tests/world/skirt.mjs --no-build'],
  ['Blueprint Works: west edge, drafting board, a curveball, Find the Break and the way back', 'node tests/world/works.mjs --no-build'],
  ['Yard and Works levels: down the stairs, stopped by walls and drops, a tap across levels walks round by the stairs', 'node tests/world/terraces.mjs --no-build'],
  ['side zones in the game: a met wagon\'s practice card, the napkin-math board', 'node tests/world/sidegames.mjs --no-build'],
  ['business insides, desktop: walk into the Harbour Master, Drafting Hall and Switch House, talk to everyone, use everything, walk out', 'node tests/world/rooms.mjs --no-build --only=desktop'],
  ['homes and shops you can walk into: in, every spot, the keeper\'s problem, out at the same door', 'node tests/world/houses.mjs --no-build'],
  ['Harbor Park: the tram there and back, every door, a round, the maps and the walk through the Docks', 'node tests/world/park.mjs --no-build'],
  ['one press on a map takes you all the way: walk, tram, walk, or skip ahead; your job first, new places marked, tram stops to pick', 'node tests/world/journey.mjs --no-build'],
  ['World Map: one painted map, click or tap a place for its details, every way in, each side zone\'s own small map, desktop and Windows window', 'node tests/world/worldmap.mjs --no-build'],
  ['walking behind buildings: fade, outline, door still works', 'node tests/world/behind.mjs --no-build'],
  ['map and building faults from the playtest: bubble off the small map, maps without WebGL, sheets keep their keys, clicks behind buildings', 'node tests/world/mapfaults.mjs --no-build'],
  ['the door bubble and the arrow stay clear of building names and panels, on four screen sizes', 'node tests/world/hudclear.mjs --no-build'],
  ['front steps: rails block, the way round, the door at the landing', 'node tests/world/entrance.mjs --no-build'],
  ['feet against every building: pushed along every wall and rail, up every flight to its door', 'node tests/world/boundaries.mjs --no-build'],
  ['doorways open on the drawn door, up the steps', 'node tests/world/doors.mjs --no-build'],
  ['you stand in front of lit doors and windows, the tram is solid, indoors the view is centred on you', 'node tests/world/infront.mjs --no-build'],
  ['beds are laid out from their middle, no map stands, doors swing, the tram turns, the Spire\'s water moves', 'node tests/world/tidy.mjs --no-build'],
  ['every company looks out on its own street, part 1 of 2: season, weather, hour', 'node tests/world/outside.mjs --part=1/2'],
  ['every company looks out on its own street, part 2 of 2: season, weather, hour', 'node tests/world/outside.mjs --part=2/2'],
  ['walking every company, part 1 of 3: talk, look, numbered staff talks, every way out of a panel, walls hold, leave and come back', 'node tests/world/officewalk.mjs --no-build --part=1/3'],
  ['walking every company, part 2 of 3: talk, look, numbered staff talks, every way out of a panel, walls hold, leave and come back', 'node tests/world/officewalk.mjs --no-build --part=2/3'],
  ['walking every company, part 3 of 3: talk, look, numbered staff talks, every way out of a panel, walls hold, leave and come back', 'node tests/world/officewalk.mjs --no-build --part=3/3'],
  ['never stuck walking one way: lost key releases and joystick let-go', 'node tests/world/heldkeys.mjs --no-build'],
  ['menu toggles never freeze the game', 'node tests/world/toggles.mjs --no-build'],
  ['the telescope on the long pier: look, turn, close', 'node tests/world/pierscope.mjs --no-build'],
  ['the end of the long pier: cast, land it, the card, the log, and nothing holds you there', 'node tests/world/pierline.mjs --no-build'],
  ['outdoors: moving water, light at night, birds, the statue', 'node tests/world/outdoors.mjs --no-build'],
  ['pond life: ducks stay on the water, come to look, make off, sleep, stand on the ice', 'node tests/world/pondlife.mjs --no-build'],
  ['light stays behind people: doors, windows and lamps in every place', 'node tests/world/litpeople.mjs --no-build'],
  ['light stays behind people without WebGL', 'node tests/world/litpeople.mjs --no-build --canvas --only=city,docks'],
  ['at night you stand out from the ground', 'node tests/world/nightfigures.mjs --no-build'],
  ['seasons and weather: art, settings, R key, motion, minimap', 'node tests/world/seasons.mjs --no-build'],
  ['small animals: seen, out of the way, gone up the tree when you come close', 'node tests/world/beasts.mjs --no-build'],
  ['screenshots: signs never drawn over, golden street views', 'node tests/world/screens.mjs --no-build'],
  ['character art: eight directions, actions, expressions, outfits and medals move with the body, Wardrobe preview animates', 'node tests/world/charart.mjs --no-build'],
  ['hints in the page, easy and hard', 'node tests/round/hints-ui.mjs'],
  ['the brief on one screen, the notebook, and a problem card that takes your own lines', 'node tests/round/notebook-ui.mjs'],
  ['learning center and guided round in the page', 'node tests/round/learn-ui.mjs'],
  ['the bench in the page: finish each exercise by hand', 'node tests/round/bench-ui.mjs'],
  ['from step to step in the page: what you made, tips that move on, coming back', 'node tests/round/joins-ui.mjs'],
  ['offers outside a round survive opening a sheet', 'node tests/round/pills-ui.mjs'],
  ['townspeople visit businesses', 'node tests/world/visits.mjs --no-build'],
  ['people on the street keep moving', 'node tests/world/peds.mjs --no-build --seconds 30'],
  ['the tram keeps going and never traps anyone', 'node tests/world/tram.mjs --no-build'],
  ['riding across: the tram runs out along the line from one map and in along it to the other', 'node tests/world/tramline.mjs --no-build'],
  ['crossing edges: every walking exit comes out on its pair, rails and shut road ends block', 'node tests/world/edges.mjs --no-build'],
  ['the game served by the local bridge: Claude Code plays a question, Antigravity only grades', 'node tests/server/bridge-ui.mjs'],
  ['team board in the page: a server round on the public page (facts arrive as earned), a practice round uploaded through the bridge', 'node tests/server/board-ui.mjs'],
];
// How to run them (docs/TESTS.md says more):
//   npm test                    everything. Several at a time, about a third of the time it takes one by one
//   npm run test:quick          every check that needs no browser, the build, and a look at the street and one whole round: about 2 minutes
//   npm run test:changed        what covers the files you changed since the branch you started from (--base=ref to say which)
//   --list                      print the numbered steps, with what each needs, and exit (with --quick or --changed: just those)
//   --only=text                 steps whose name or command contains text (case-insensitive; a|b for either)
//   --from=N --to=M             steps N..M (1-based, inclusive)
//   --part=k/n                  the k-th of n roughly equal slices (e.g. --part=1/3)
//   --node-only                 skip steps that start a browser or the build
//   --jobs=N                    how many at once: node steps (browser steps get half); --jobs=1 is one by one
//   --step-timeout=S            stop any one step after S seconds and count it as failed (900 when nothing is said)
//   --keep-build                use game/dist as it is
//   --verbose                   print what every step says, not only those that fail
// A browser step that fails while others run is run once more by itself. If it passes then, it counts, but it is listed as
// unsteady with what went wrong the first time: that is a fault in the test or in the game, and it stays in sight.
const args = Object.fromEntries(process.argv.slice(2).map((a) => {
  const m = a.match(/^--([^=]+)(?:=(.*))?$/);
  return m ? [m[1], m[2] ?? true] : [a, true];
}));
const isBuild = (st) => /^npx vite build/.test(st.cmd);
const isBrowser = (st) => /tests\/\S+\.mjs(\s|$)/.test(st.cmd) && !/\.test\.mjs/.test(st.cmd);
const numbered = steps.map((s, i) => ({ n: i + 1, name: s[0], cmd: s[1] }));
const kind = (st) => (isBuild(st) ? 'build  ' : isBrowser(st) ? 'browser' : 'node   ');
const die = (t) => { console.error(t); process.exit(2); };

// Measures the computer as well as the game: nothing else may run beside it.
const ALONE = /tests\/perf\/|tests\/world\/(peds|tram|heldkeys)\.mjs/;
const QUICK = /tests\/world\/smoke\.mjs|tests\/round\/engagement\.mjs/;
// Which steps cover which files, for --changed. A file that no line names runs the quick set. Everything runs the build and
// the smoke test.
const COVERS = [
  [/^scenarios\/|src\/data\/|tools\/(compile|train|make_docs|overrides)/, /tools\/|validate|content|intro|asked|core-sim|golive|grading|wide|play\.mjs --only=a/],
  [/src\/core\/(scor|sense|scope|metric|parts|reactions|rubric|grounding|scraps|skeleton|belief|shape|speed|nearest|understand)|core\/steps\/(planread|score)/, /adversarial|nonsense|scraps|bait|grading|scoring|scope|metric|parts|belief|skeleton|shape|wide|players|reactions|redraft|playtest\.test|shown|evals|steps\.test|efficiency/],
  [/src\/core\/(intro|asked|again|oncemore|referee|demeanor|flow\.|ai)/, /intro|asked|news|topic-list|followup|leads|steer|content|efficiency|gateway|wide/],
  [/src\/core\/(golive|takeaway|redraft)|round\/(golive|endcard)|steps\/debrief/, /golive|takeaway|redraft|engagement\.mjs|round-recovery|windows/],
  [/src\/core\/steps\/|round\/(steps|board|discovery|stage|index|pages|path|dom)|round\/round\.css|steps\.css|round\/screens/, /steps\.test|plainboards|shown|playtest|engagement\.mjs|interface|windows|states|round-recovery|bigscreen|play\.mjs --only=a|visits/],
  [/src\/core\/(career|profile|progress|standing|team|points)|round\/(career|team)/, /career|standing|team|sidesave|cloudsave|round\/visits|windows/],
  [/src\/core\/(medals|cosmetics)|round\/(wardrobe|looks)|art\/(cosmetics|people)|world\/people/, /cosmetics|charart|sidesave|career-ui|litpeople/],
  [/src\/core\/(lessons|drills)|round\/learn/, /learn|career\.test|windows/],
  [/works|vol\//, /works|sidemaps|terraces|sidegames|sidekit|skirt|zone/],
  [/docks|harbour/, /docks|rooms|sidekit|skirt|zone/],
  [/yard|switch/, /yard|sidemaps|terraces|sidegames|sidekit|rooms|zone/],
  [/tower|spire/, /tower|spire|sidemaps|zone|sidekit/],
  [/hud\/|src\/ui\/|core\/settings/, /gamemenu|toggles|hudclear|windows|pills|scale|speech|states|bigscreen/],
  [/world\/(map|minimap|worldgeo|destinations|signpost|tram)|round\/worldmap/, /map|worldgeo|tram|destinations|edges|gamemenu/],
  [/world\/(light|lit|season|bldlights)|art\/palette/, /litpeople|infront|seasons|outdoors|screens|outside/],
  [/scenes\/City|world\/(citymap|ground|terrain|skirt|edges|hamlet|flair|greenery|trees|critters|activity|cull|water|park|bld|doorswing|placeholder|occlude|solid|pathfind|camera)|assets\/|tools\/art/, /buildings|props|ground|surroundings|greenery|density|walkways|layout|placement|world\/park|world\/doors|behind|boundaries|signs|outdoors|screens|tapwalk|entrance|infront|tidy|edges|camera/],
  [/world\/(routines|visits|residents|life|director|conversation)|townsfolk/, /town|routines|visits|peds|streets/],
  [/scenes\/(Office|room|plan-room)|floors\/|round\/floor|art\/hd/, /floor|officewalk|outside|rooms|stuck|sizes|spirerooms/],
  [/scenes\/(Zone|zone|side)/, /zone|skirt|sidemaps|works\.mjs|docks\.mjs|yard\.mjs/],
  [/world\/(ahead|parts|prebaked|quicktex|pics|assets|density|state|paint)|main\.js|vite\.config|tools\/(perf|web)|index\.html/, /perf\/|officewalk|zone\.mjs|ground|density|screens|outside|public|settle|long/],
  [/^server\/|core\/(sync|cloudsave|storage|backend|packs)|^deploy|Dockerfile/, /tests\/server|round\/visits|cloudsave/],
  [/^docs\/|\.md$/, /make_docs/],
];
const git = (c) => { try { return execSync('git ' + c, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch (e) { return ''; } };
function changed() {
  const refs = args.base ? [String(args.base)] : ['origin/wave2', 'origin/next', 'origin/main'];
  // the branch you started from is the one with the fewest commits between it and here
  const from = refs.map((r) => git(`merge-base HEAD ${r}`)).filter(Boolean).map((b) => [+git(`rev-list --count ${b}..HEAD`), b]).sort((a, b) => a[0] - b[0])[0]?.[1];
  if (!from) die('--changed: no branch to compare with; name one with --base=ref');
  const files = [...new Set([...git(`diff --name-only ${from}`).split('\n'), ...git('ls-files --others --exclude-standard').split('\n')].filter(Boolean))];
  const pick = new Set(numbered.filter((st) => /compile_scenarios|world\/smoke/.test(st.cmd))), unknown = [];
  for (const f of files) {
    const t = f.match(/^tests\/(.+?)(\.cases)?(\.test)?\.mjs$/); if (t) { for (const st of numbered) if (st.cmd.includes(`tests/${t[1]}.`)) pick.add(st); if (!/run_all/.test(f)) continue; }
    const lines = COVERS.filter(([re]) => re.test(f)); if (!lines.length && !/^tests\/|package/.test(f)) unknown.push(f);
    for (const [, re] of lines) for (const st of numbered) if (re.test(st.cmd)) pick.add(st);
  }
  if (unknown.length) for (const st of numbered) if (inQuick(st)) pick.add(st);
  console.log(`${files.length} file(s) changed since ${from.slice(0, 7)}: ${pick.size} step(s) cover them${unknown.length ? ` (the quick set too: nothing is listed for ${unknown.slice(0, 3).join(', ')})` : ''}`);
  return numbered.filter((st) => pick.has(st));
}
const inQuick = (st) => !isBrowser(st) || QUICK.test(st.cmd);

let chosen = args.changed ? changed() : args.quick ? numbered.filter(inQuick) : numbered;
if (args['node-only']) chosen = chosen.filter((st) => !isBrowser(st) && !isBuild(st));
if (args.part) {
  const m = String(args.part).match(/^(\d+)\/(\d+)$/), k = m && +m[1], n = m && +m[2];
  if (!m || k < 1 || n < 1 || k > n) die('--part needs k/n, like --part=2/3');
  const size = Math.ceil(chosen.length / n); chosen = chosen.slice((k - 1) * size, k * size);
}
if (args.from) chosen = chosen.filter((st) => st.n >= +args.from);
if (args.to) chosen = chosen.filter((st) => st.n <= +args.to);
if (args.only) { const t = String(args.only).toLowerCase().split('|'); chosen = chosen.filter((st) => t.some((x) => (st.name + ' ' + st.cmd).toLowerCase().includes(x))); }
if (!chosen.length) die('no steps match');
if (args.list) { for (const st of chosen) console.log(`${String(st.n).padStart(3)}  ${kind(st)}  ${st.name}`); process.exit(0); }
// Every browser step opens game/dist, built once, here, from the code as it is now.
const needBuild = chosen.some((st) => isBrowser(st) && !/tests\/perf\//.test(st.cmd));
if (needBuild && !args['keep-build'] && !chosen.some(isBuild)) chosen = [numbered.find(isBuild), ...chosen];
if (args['keep-build'] && existsSync('game/dist/index.html')) chosen = chosen.filter((st) => !isBuild(st));

const cores = os.availableParallelism?.() || os.cpus().length, jobs = Math.max(1, +args.jobs || cores), pages = args.jobs ? Math.max(1, Math.floor(jobs / 2)) : Math.max(1, Math.min(4, Math.floor(cores / 2)));
const limit = (+args['step-timeout'] || 900) * 1000, t0 = Date.now(), secs = (t) => ((Date.now() - t) / 1000).toFixed(0) + 's';
let finished = 0; const failed = [], unsteady = [], took = [], going = new Set();
process.on('SIGINT', () => { for (const p of going) try { process.kill(-p.pid); } catch (e) { /* gone */ } process.exit(130); });
// a script that would build for itself is told not to; the others open game/dist anyway and may read their first word as something else
const builds = (st) => isBrowser(st) && !/tests\/perf\/|--no-build/.test(st.cmd) && readFileSync(st.cmd.match(/tests\/\S+\.mjs/)[0], 'utf8').includes("'--no-build'");
const once = (st) => new Promise((res) => {
  const cmd = builds(st) ? st.cmd + ' --no-build' : st.cmd, t = Date.now(); let out = '', late = false;
  const p = spawn('sh', ['-c', cmd], { detached: true, stdio: ['ignore', 'pipe', 'pipe'] }); going.add(p);  // a group of its own, so that stopping it stops its browser too
  const timer = setTimeout(() => { late = true; try { process.kill(-p.pid, 'SIGKILL'); } catch (e) { /* gone */ } }, limit);
  const keep = (d) => { out += d; if (jobs === 1) process.stdout.write(d); }; p.stdout.on('data', keep); p.stderr.on('data', keep);
  p.on('close', (code) => { clearTimeout(timer); going.delete(p); if (late) out += `\nstopped after ${limit / 1000}s`; res({ ok: code === 0 && !late, out, time: secs(t), ms: Date.now() - t }); });
});
const faults = (out) => { const l = out.split('\n').filter((x) => /^\s*(FAIL|not ok|Error|\w*Error:|stopped after)/.test(x)); return (l.length ? l : out.trim().split('\n').slice(-12)).slice(0, 12).map((x) => '      ' + x.slice(0, 400)).join('\n'); };
async function one(st, last = true) {
  if (jobs === 1) console.log(`\n=== [${st.n}/${numbered.length}] ${st.name}`);
  const r = await once(st); took.push([r.ms, st]);
  if (!r.ok && !last) { console.log(`again   [${st.n}] ${st.name} (${r.time}): failed beside others, to be run by itself`); st.first = r.out; return false; }
  finished++; const tag = `${String(finished).padStart(3)}/${chosen.length}`;
  if (r.ok && st.first) { unsteady.push(st); console.log(`ok   ${tag} [${st.n}] ${st.name} (${r.time}), UNSTEADY: the first time\n${faults(st.first)}`); } else if (r.ok) console.log(`ok   ${tag} [${st.n}] ${st.name} (${r.time})`);
  else { failed.push(st); console.log(`FAIL ${tag} [${st.n}] ${st.name} (${r.time})\n${args.verbose ? r.out : faults(r.out)}`); }
  if (r.ok && args.verbose && jobs > 1) console.log(r.out.trimEnd());
  return r.ok;
}
// n at a time, in the order given. Answers those that failed and may be tried again.
async function pool(list, n, again = false) {
  const left = [...list], back = [];
  await Promise.all(Array.from({ length: n }, async () => { while (left.length) { const st = left.shift(); if (!(await one(st, !again)) && again) back.push(st); } }));
  return back;
}
const first = chosen.filter((st) => /compile_scenarios/.test(st.cmd)), build = chosen.filter(isBuild), node = chosen.filter((st) => !isBrowser(st) && !isBuild(st) && !first.includes(st)), web = chosen.filter(isBrowser);
await pool(first, 1);                                        // writes the company data that everything after it reads
// the build is made beside the node steps; the browser steps wait for it
await pool([...build, ...node], jobs);
const alone = web.filter((st) => ALONE.test(st.cmd)), beside = web.filter((st) => !ALONE.test(st.cmd));
if (build.some((b) => failed.includes(b))) { console.log('the build failed: no browser step was run'); for (const st of web) failed.push(st); } else {
  const back = await pool(beside, pages, pages > 1);
  await pool([...back, ...alone], 1);
}
const mins = ((Date.now() - t0) / 60000).toFixed(1);
if (args.times) for (const [ms, st] of took.sort((a, b) => b[0] - a[0]).slice(0, 25)) console.log(`${(ms / 1000).toFixed(0).padStart(5)}s [${st.n}] ${st.cmd}`);
const some = chosen.length >= numbered.length ? 'all steps' : `${chosen.length} of ${numbered.length} steps`;
if (unsteady.length) console.log(`\n${unsteady.length} unsteady (failed beside others, passed alone): ${unsteady.map((s) => `[${s.n}] ${s.cmd}`).join('; ')}`);
if (failed.length) { console.log(`\n${failed.length} step(s) FAILED in ${mins} min (${some}):`); for (const st of failed) console.log(`  [${st.n}] ${st.name}  ->  ${st.cmd}`); } else console.log(`\n${some} passed in ${mins} min`);
process.exit(failed.length ? 1 : 0);
