// Five design shapes, scored by fit to the scenario: a bounded agent step is right where the scenario's own strong
// design uses one, some companies have two defensible shapes, and a free agent stays low except where a read-only investigation is the job.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SHAPES, STEP, shapeOf, shapeScore, shapeGap, shapeProbe, wants, bestShapes } from '../../game/src/core/shape.js';
import { score } from '../../game/src/core/scoring.js';
import { scriptedProbes } from '../../game/src/core/review.js';
import { playStrong } from './core-sim.test.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'game/src/data/scenarios.json'), 'utf8'));
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL', m); } };
const by = id => data.scenarios.find(s => s.id === id);

ok(SHAPES.length === 5 && SHAPES.some(s => s[0] === STEP), 'five shapes incl. the agent step');
ok(shapeOf('Workflow with a bounded agent step for evidence requests') === STEP, 'shapeOf bounded agent step');
ok(shapeOf('Fixed workflow with a bounded chat step, not an agent with money tools') === 'Fixed workflow', 'shapeOf not an agent');
ok(shapeOf('Fixed workflow with a bounded assistant over deterministic checks') === 'Fixed workflow', 'shapeOf bounded assistant');
ok(shapeOf('An agent that decides everything') === 'Agent with tools', 'shapeOf free agent');

const stepIds = data.scenarios.filter(s => wants(s) === 'step').map(s => s.id).sort();
ok(JSON.stringify(stepIds) === JSON.stringify(['ed-advising-01', 'fs-dispute-01', 'hc-revcycle-01', 'tc-netops-01']), 'scenarios wanting a step: ' + stepIds);
for (const sc of data.scenarios) {
  const w = wants(sc), right = w === 'step' ? STEP : 'Fixed workflow', best = bestShapes(sc);
  ok(best.length >= 1 && best.length <= 2, sc.id + ' has one or two defensible shapes: ' + best);
  for (const b of best) ok(shapeScore(sc, b) === 4 && shapeGap(sc, b) === '', `${sc.id} ${b} scores 4 with no gap line`);
  if (!best.includes('Agent with tools')) ok(shapeScore(sc, 'Agent with tools') <= 2 && shapeGap(sc, 'Agent with tools'), sc.id + ' free agent stays low with a line');
  const near = shapeScore(sc, w === 'step' ? 'Fixed workflow' : STEP);
  ok(near === 3 || (near === 4 && best.includes(w === 'step' ? 'Fixed workflow' : STEP)), sc.id + ' near-miss shape scores 3, or 4 where it is as good');
  // The strong sim picks the right shape and keeps 4 on the shape line.
  const r = score(sc, playStrong(sc)), sh = r.sub.design.find(x => x[0] === 'the shape');
  ok(sh && sh[1] === 1, sc.id + ' strong run shape at full marks');
}
// Debrief line and Sam's question for a step-shaped round when the player picks a plain workflow / an unbounded step.
const disp = by('fs-dispute-01'), R = playStrong(disp);
R.design.shape = 'Fixed workflow'; const r1 = score(disp, R);
ok(r1.sub.design.find(x => x[0] === 'the shape')[1] < 1, 'plain workflow on dispute loses shape points');
R.design.shape = STEP;
ok(shapeProbe(STEP, 'It looks things up.') && /bounds/.test(shapeProbe(STEP, 'It looks things up.')), 'Sam asks what bounds the step');
ok(shapeProbe(STEP, 'Read-only tools, at most 6 steps, then it stops.') === null, 'no bounds question when bounded');
ok(shapeProbe('Fixed workflow', '') === null && /fixed workflow/.test(shapeProbe('Agent with tools', '')), 'probe for agent unchanged');
R.design.flow = 'The agent figures out what evidence is needed.'; R.design.tools = 'Case system'; R.design.safety = '';
ok(scriptedProbes(disp, R).length === 2, 'Sam still asks two');
console.log(bad ? `shape: ${bad} failed` : 'shape: ok');
process.exit(bad ? 1 : 0);
