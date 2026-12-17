// Runs every suite: scenario compile + validation, core simulation, round UI play-throughs, world smoke test, seasons, screenshots, street props, pedestrians, traffic jam test.
import { execSync } from 'node:child_process';
const steps = [
  ['compile scenarios', 'python3 tools/compile_scenarios.py'],
  ['validate scenarios', 'node tests/round/validate.test.mjs'],
  ['core simulation', 'node tests/round/core-sim.test.mjs'],
  ['delivery facts: sponsor, data access, owner, go-live', 'node tests/round/delivery.test.mjs'],
  ['curveballs come from someone in the room', 'node tests/round/curve-from.test.mjs'],
  ['eval plan and judge call', 'node tests/round/evals.test.mjs'],
  ['scoring checks', 'node tests/round/scoring.test.mjs'],
  ['grades you can trust: grounding, Claude-first blend, grader prompt', 'node tests/round/grading.test.mjs'],
  ['follow-ups and finding tags', 'node tests/round/followup.test.mjs'],
  ['hints that know what you found', 'node tests/round/hints.test.mjs'],
  ['career and drills', 'node tests/round/career.test.mjs'],
  ['town mood and townspeople lines', 'node tests/round/town.test.mjs'],
  ['the Spire: floors, clears and unlocks', 'node tests/round/tower.test.mjs'],
  ['the Integration Yard: boards, logs and the service log', 'node tests/round/yard.test.mjs'],
  ['badge rewards: ladder, wardrobe and unlocks', 'node tests/round/cosmetics.test.mjs'],
  ['the Decomposition Docks: jobs, crates, order and changes', 'node tests/round/docks.test.mjs'],
  ['team board and points', 'node tests/round/team.test.mjs'],
  ['lessons and the guide', 'node tests/round/learn.test.mjs'],
  ['multiple choice not guessable by length or position', 'node tests/round/mcq-bias.test.mjs'],
  ['people react to cards, answers and the explain-back', 'node tests/round/reactions.test.mjs'],
  ['street props never overlap', 'node tests/world/props.test.mjs'],
  ['buildings block only their ground base', 'node tests/world/behind.test.mjs'],
  ['speech bubbles stay on screen and step aside', 'node tests/world/speech.test.mjs'],
  ['business signs fit their plates', 'node tests/world/signs.test.mjs'],
  ['doors line up with the art and stay on the map', 'node tests/world/doors.test.mjs'],
  ['build', 'npx vite build game --logLevel warn'],
  ['round play-throughs', 'node tests/round/play.mjs'],
  ['round interface: typing, errors, dock, review', 'node tests/round/interface.mjs'],
  ['career screens', 'node tests/round/career-ui.mjs'],
  ['team board screens', 'node tests/round/team-ui.mjs'],
  ['world smoke', 'node tests/world/smoke.mjs --no-build'],
  ['game menu, map and save', 'node tests/world/gamemenu.mjs --no-build'],
  ['never stuck inside a business', 'node tests/world/stuck.mjs --no-build'],
  ['side zones: map sign, the Spire, edges and the way back', 'node tests/world/zone.mjs --no-build'],
  ['the Integration Yard: east edge, games, wagons and the way back', 'node tests/world/yard.mjs --no-build'],
  ['the Decomposition Docks: south edge, Load the Ship, First Crate and the way back', 'node tests/world/docks.mjs --no-build'],
  ['walking behind buildings: fade, outline, door still works', 'node tests/world/behind.mjs --no-build'],
  ['doorways open on the drawn door, up the steps', 'node tests/world/doors.mjs --no-build'],
  ['people walk round office furniture', 'node tests/world/officewalk.mjs --no-build'],
  ['never stuck walking one way: lost key releases and joystick let-go', 'node tests/world/heldkeys.mjs --no-build'],
  ['menu toggles never freeze the game', 'node tests/world/toggles.mjs --no-build'],
  ['seasons and weather: art, settings, R key, motion, minimap', 'node tests/world/seasons.mjs --no-build'],
  ['screenshots: signs never drawn over, golden street views', 'node tests/world/screens.mjs --no-build'],
  ['hints in the page, easy and hard', 'node tests/round/hints-ui.mjs'],
  ['learning center and guided round in the page', 'node tests/round/learn-ui.mjs'],
  ['townspeople visit businesses', 'node tests/world/visits.mjs --no-build'],
  ['people on the street keep moving', 'node tests/world/peds.mjs --no-build --seconds 30'],
  ['traffic keeps moving', 'node tests/world/traffic.mjs --no-build --seconds 45 --throttle 4'],
];
let failed = 0;
for (const [name, cmd] of steps) {
  process.stdout.write(`\n=== ${name}\n`);
  try { execSync(cmd, { stdio: 'inherit' }); } catch (e) { failed++; console.error(`FAILED: ${name}`); }
}
console.log(failed ? `\n${failed} step(s) failed` : '\nall steps passed');
process.exit(failed ? 1 : 0);
