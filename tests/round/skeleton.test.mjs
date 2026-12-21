// Walking skeleton: the plan card's first slice earns full credit only as a thin path from real input to a person who
// uses or checks the output. A first slice that only builds groundwork (a pipeline, a platform, synthetic data,
// requirements, everything at once) is capped, and the debrief says what a first slice looks like.
//   1. Calibration: no answer-key first slice, sample plan slice or grading-case slice in any scenario is flagged.
//   2. Groundwork slices are flagged; near misses that reach a person or real cases are not.
//   3. On every scenario, swapping the strong plan's slice for groundwork lowers the slice sub-score to 2 or less,
//      lowers the plan score and puts the skeleton line in the debrief (unless an earlier plan gap takes the line).
// Usage: node tests/round/skeleton.test.mjs [-v]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { playStrong } from './core-sim.test.mjs';
import * as CASES from './grading.cases.mjs';
import { skeletonCheck, SKELETON_GAP } from '../../game/src/core/skeleton.js';
import { score } from '../../game/src/core/scoring.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const data = JSON.parse(fs.readFileSync(path.join(here, '../../game/src/data/scenarios.json'), 'utf8'));
const V = process.argv.includes('-v');
let pass = 0, fail = 0;
const check = (c, m) => { if (c) { pass++; if (V) console.log('  ok  ' + m); } else { fail++; console.log('  FAIL ' + m); } };

// 1. calibration
const slices = [];
for (const sc of data.scenarios) {
  slices.push([sc.id + ' key', sc.answer_key.first_slice.what], [sc.id + ' sample', sc.samples.plan.slice]);
}
const walk = (o, at) => { if (!o || typeof o !== 'object') return; for (const [k, v] of Object.entries(o)) { if (k === 'slice' && typeof v === 'string') slices.push([at, v]); else walk(v, at + '.' + k); } };
walk(CASES, 'cases');
const flagged = slices.filter(([, t]) => !skeletonCheck(t).ok);
const intended = flagged.filter(([, t]) => /^Everything at once$/i.test(t.trim()));
check(flagged.length === intended.length, `no real first slice reads as groundwork (${flagged.length - intended.length}): ${flagged.filter(f => !intended.includes(f)).slice(0, 3).map(([a, t]) => a + ': ' + t.slice(0, 60)).join(' | ')}`);
check(slices.length >= 50, `calibration saw ${slices.length} slices`);

// 2. groundwork vs near misses
const GROUND = ['Everything at once', 'Set up the data pipeline for all historical claims', 'Build the classifier and test it on synthetic emails',
  'Requirements workshops with each team', 'Fine-tune a model on our tickets first', 'Stand up the vector database and ingest every document',
  'Prototype the classifier in a notebook', 'Build the platform and integrate with every system', 'A demo of the full solution for the steering group'];
for (const t of GROUND) check(!skeletonCheck(t).ok, `groundwork flagged: ${t}`);
const NEAR = ['Shadow-classify 2 weeks of real mail; adjusters send drafted status replies', 'A pilot with one team on the most common email types',
  'Stand up the index, then shadow-run search for agents on last month of tickets', 'Back-test the rule on 2,000 closed claims; specialists review the top 200',
  'Draft replies for one queue, staff edit and send', 'Compare the classifier against reviewer decisions on the seed set', ''];
for (const t of NEAR) check(skeletonCheck(t).ok, `reaches people or real cases: ${t || '(empty)'}`);

// 3. scoring on every scenario
let lineSeen = 0;
for (const sc of data.scenarios) {
  const R = playStrong(sc), base = score(sc, R);
  const R2 = playStrong(sc); R2.plan.slice = 'Set up the data pipeline and a platform for everything first';
  const s2 = score(sc, R2);
  // sub-scores are kept as (score - 1) / 3, so 4 is 1 and 2 is 1/3.
  const sub = x => 1 + 3 * (x.sub.plan.find(r => /first slice and its exit/.test(r[0])) || [, 0])[1];
  check(sub(base) > 2, `${sc.id}: strong slice keeps its credit (${sub(base)})`);
  check(sub(s2) <= 2.001, `${sc.id}: groundwork slice capped at 2 (${sub(s2)})`);
  check(s2.out.plan < base.out.plan, `${sc.id}: plan score drops (${base.out.plan} -> ${s2.out.plan})`);
  check(!base.gap || base.gap.plan !== SKELETON_GAP, `${sc.id}: strong play never gets the skeleton line`);
  if (s2.gap && s2.gap.plan === SKELETON_GAP) lineSeen++;
}
check(lineSeen >= data.scenarios.length - 3, `skeleton line shows in the debrief on ${lineSeen}/${data.scenarios.length} scenarios`);
console.log(`skeleton: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
