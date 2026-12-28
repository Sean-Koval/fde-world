// Runs every suite: scenario compile + validation, core simulation, round UI play-throughs, world smoke test, seasons, screenshots, street props, pedestrians, the tram.
import { execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
const steps = [
  ['compile scenarios', 'python3 tools/compile_scenarios.py'],
  ['question matcher is up to date', 'python3 tools/train_asked.py --check'],
  ['introductions and repeats: what was learned is up to date', 'python3 tools/train_intro.py --check && python3 tools/train_heard.py --check'],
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
  ['career and drills', 'node tests/round/career.test.mjs'],
  ['where you stand: strengths with proof, what to work on and why', 'node tests/round/standing.test.mjs'],
  ['the save file carries side games, lessons and outfit', 'node tests/round/sidesave.test.mjs'],
  ['town mood and townspeople lines', 'node tests/round/town.test.mjs'],
  ['neighbours: short lines, no repeats, no scenario answers, days by the clock and the sky', 'node tests/round/street.test.mjs'],
  ['the Spire: floors, clears and unlocks', 'node tests/round/tower.test.mjs'],
  ['the Spire: live cases, changed questions and who clears', 'node tests/round/tower-cases.test.mjs'],
  ['the Spire: hands-on floors, their marks, saves and what random picks earn', 'node tests/round/tower-jobs.test.mjs'],
  ['the Integration Yard: boards, logs and the service log', 'node tests/round/yard.test.mjs'],
  ['badge rewards: ladder, wardrobe and unlocks', 'node tests/round/cosmetics.test.mjs'],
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
  ['company floors: every room, person and thing reachable, looking round gives nothing away', 'node tests/round/floors.test.mjs'],
  ['every business has a building of its own', 'node tests/world/buildings.test.mjs'],
  ['building fronts: calm, an outline of their own, a door you can find', 'node tests/world/facades.test.mjs'],
  ['street props never overlap', 'node tests/world/props.test.mjs'],
  ['the colour of the light: evenings never brown, nights you can walk in, a mood to every district', 'node tests/world/mood.test.mjs'],
  ['painted ground: every pixel, every season, and it agrees with where you can walk', 'node tests/world/ground.test.mjs'],
  ['the ground round every company is its own street, stone for stone, and lorries stand on paving', 'node tests/world/surroundings.test.mjs'],
  ['wild plants, the forest edge and the wind', 'node tests/world/greenery.test.mjs'],
  ['stalls, tubs and lawn things; shrubs, benches and tables that differ by place', 'node tests/world/streetset.test.mjs'],
  ['art density: square, even art pixels on every screen, 1x and 2x art side by side', 'node tests/world/density.test.mjs'],
  ['walkways: clear lanes, open doors, crossable squares, one network, walkable rails', 'node tests/world/walkways.test.mjs'],
  ['streets drawn straight, buildings at different depths, painted where you walk', 'node tests/world/layout.test.mjs'],
  ['street furniture makes sense: benches face where you stand, racks serve doors and stops, map posts at decision points', 'node tests/world/placement.test.mjs'],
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
  ['town guide conversations and dismissal', 'node tests/world/town-talk.mjs --no-build'],
  ['nonsense rounds in the real page: every score, the skill map and the second draft stay on the floor', 'node tests/round/nonsense-ui.mjs'],
  ['random work words in the real page stay under 2 on every card', 'node tests/round/nonsense-ui.mjs hc-refill-01,lg-dispatch-01 @words'],
  ['playtest, what you typed survives: the executive meeting and your questions', 'node tests/round/playtest-ui.mjs --only=774,774b,766,765'],
  ['playtest, evals over the hours, the letter, the two boards in the debrief', 'node tests/round/playtest-ui.mjs --only=762,763,773,777,779,780,781'],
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
  ['outdoors: moving water, light at night, birds, the statue', 'node tests/world/outdoors.mjs --no-build'],
  ['light stays behind people: doors, windows and lamps in every place', 'node tests/world/litpeople.mjs --no-build'],
  ['light stays behind people without WebGL', 'node tests/world/litpeople.mjs --no-build --canvas --only=city,docks'],
  ['at night you stand out from the ground', 'node tests/world/nightfigures.mjs --no-build'],
  ['seasons and weather: art, settings, R key, motion, minimap', 'node tests/world/seasons.mjs --no-build'],
  ['small animals: seen, out of the way, gone up the tree when you come close', 'node tests/world/beasts.mjs --no-build'],
  ['screenshots: signs never drawn over, golden street views', 'node tests/world/screens.mjs --no-build'],
  ['character art: eight directions, actions, expressions, outfits and medals move with the body, Wardrobe preview animates', 'node tests/world/charart.mjs --no-build'],
  ['hints in the page, easy and hard', 'node tests/round/hints-ui.mjs'],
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
// Options (a full run takes over 25 minutes now, so it can be run in parts):
//   --list            print the numbered steps and exit
//   --part=k/n        run the k-th of n roughly equal slices (e.g. --part=1/3)
//   --from=N --to=M   run steps N..M (1-based, inclusive)
//   --only=text       run steps whose name or command contains text (case-insensitive)
//   --node-only       skip steps that start a browser or the build
//   --step-timeout=S  stop any one step after S seconds and count it as failed
const args = Object.fromEntries(process.argv.slice(2).map((a) => {
  const m = a.match(/^--([^=]+)(?:=(.*))?$/);
  return m ? [m[1], m[2] ?? true] : [a, true];
}));
const numbered = steps.map((s, i) => ({ n: i + 1, name: s[0], cmd: s[1] }));
const isBrowser = (st) => /\.mjs(\s|$)/.test(st.cmd) && !/\.test\.mjs/.test(st.cmd) || /vite build/.test(st.cmd);
if (args.list) {
  for (const st of numbered) console.log(`${String(st.n).padStart(2)}  ${isBrowser(st) ? 'browser' : 'node   '}  ${st.name}`);
  process.exit(0);
}
let chosen = args['node-only'] ? numbered.filter((st) => !isBrowser(st)) : numbered;
if (args.part) {
  const m = String(args.part).match(/^(\d+)\/(\d+)$/);
  const k = m && +m[1], n = m && +m[2];
  if (!m || k < 1 || n < 1 || k > n) { console.error('--part needs k/n, like --part=2/3'); process.exit(2); }
  const size = Math.ceil(chosen.length / n);
  chosen = chosen.slice((k - 1) * size, k * size);
}
if (args.from) chosen = chosen.filter((st) => st.n >= +args.from);
if (args.to) chosen = chosen.filter((st) => st.n <= +args.to);
if (args.only) { const t = String(args.only).toLowerCase(); chosen = chosen.filter((st) => (st.name + ' ' + st.cmd).toLowerCase().includes(t)); }
if (!chosen.length) { console.error('no steps match'); process.exit(2); }
// Steps run with --no-build reuse game/dist; build first when a slice needs it and the build step isn't in the slice.
if (chosen.some((st) => /--no-build/.test(st.cmd)) && !chosen.some((st) => /vite build/.test(st.cmd)) && !existsSync('game/dist/index.html')) {
  const b = numbered.find((st) => /vite build/.test(st.cmd));
  if (b) chosen = [b, ...chosen];
}
const timeout = args['step-timeout'] ? +args['step-timeout'] * 1000 : undefined;
const failedSteps = [];
const t0 = Date.now();
for (const st of chosen) {
  process.stdout.write(`\n=== [${st.n}/${numbered.length}] ${st.name}\n`);
  const t = Date.now();
  // exec: a step that runs out of time is stopped itself, not only its shell, so it can't go on using the machine
  try { execSync(/[&|;]/.test(st.cmd) ? st.cmd : 'exec ' + st.cmd, { stdio: 'inherit', timeout }); }
  catch (e) { failedSteps.push(st); console.error(`FAILED: [${st.n}] ${st.name}${e.signal ? ` (${e.signal}, step timeout?)` : ''}`); }
  console.log(`--- ${st.n} took ${((Date.now() - t) / 1000).toFixed(0)}s`);
}
const mins = ((Date.now() - t0) / 60000).toFixed(1);
const ran = chosen.length === numbered.length ? 'all steps' : `steps ${chosen.map((s) => s.n).join(',')}`;
if (failedSteps.length) {
  console.log(`\n${failedSteps.length} step(s) failed in ${mins} min (ran ${ran}):`);
  for (const st of failedSteps) console.log(`  [${st.n}] ${st.name}  ->  ${st.cmd}`);
} else console.log(`\n${chosen.length === numbered.length ? 'all steps passed' : `${chosen.length} step(s) passed`} in ${mins} min (ran ${ran})`);
process.exit(failedSteps.length ? 1 : 0);
