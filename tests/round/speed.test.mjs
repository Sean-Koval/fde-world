// Speed on the design card: every scenario says how fast a case has to finish, the strong sample says it and scores 4,
// silence scores 2 with a debrief line and Sam's question, and a speed for the wrong kind of job costs a little.
import { readFileSync } from 'node:fs';
import { speedScore, speedGap, speedProbe, saysSpeed } from '../../game/src/core/speed.js';
import { designText } from '../../game/src/core/round-state.js';
import { scriptedProbes } from '../../game/src/core/review.js';

const all = JSON.parse(readFileSync(new URL('../../game/src/data/scenarios.json', import.meta.url)));
const list = Array.isArray(all) ? all : all.scenarios || Object.values(all);
let bad = 0; const fail = m => { bad++; console.log('FAIL', m); };
const needs = {};
for (const sc of list) {
  if (!sc || !sc.id || !sc.samples) continue;
  if (!sc.speed) { fail(`${sc.id}: no speed`); continue; }
  needs[sc.speed.need] = (needs[sc.speed.need] || 0) + 1;
  const strong = designText(sc.samples.design_strong), weak = designText(sc.samples.design_weak);
  if (speedScore(sc, strong) !== 4) fail(`${sc.id}: strong sample speed ${speedScore(sc, strong)}`);
  if (speedGap(sc, strong)) fail(`${sc.id}: strong sample has a speed gap`);
  if (speedScore(sc, weak) !== 2) fail(`${sc.id}: weak sample speed ${speedScore(sc, weak)}`);
  if (!speedGap(sc, weak).includes(sc.speed.target)) fail(`${sc.id}: silence gap doesn't quote the target`);
  if (!speedProbe(sc, weak) || speedProbe(sc, strong)) fail(`${sc.id}: probe wrong`);
  // Sam asks it when nothing else is missing.
  const R = { design: { ...sc.samples.design_strong, cost: (sc.samples.design_strong.cost || '').replace(/ Speed: .*$/, '') }, curve: false, curve2: false };
  const qs = scriptedProbes(sc, R);
  if (!saysSpeed(designText(R.design)) && !qs.some(q => /how fast/i.test(q))) fail(`${sc.id}: Sam doesn't ask about speed (${qs.join(' | ')})`);
}
// Wrong kind of speed.
const fake = need => ({ id: 'x', speed: { need, target: 't' } });
const cases = [
  ['live', 'Runs as an overnight batch.', 2], ['live', 'Answers within 3 seconds.', 4], ['live', 'Within 10 minutes.', 3],
  ['minutes', 'Nightly batch.', 2], ['minutes', 'Within 5 minutes of the scan.', 4], ['minutes', 'Same day.', 3],
  ['hours', 'p95 under 2 seconds.', 3], ['hours', 'Within 4 hours.', 4],
  ['batch', 'Streaming answers in real time.', 3], ['batch', 'Overnight batch at half price.', 4],
  ['batch', 'About $900 a month.', 2],
];
for (const [need, t, want] of cases) { const v = speedScore(fake(need), t); if (v !== want) fail(`${need} "${t}" -> ${v}, want ${want}`); }
if (speedScore({ id: 'y' }, 'anything') !== null) fail('no speed should score null');
for (const n of ['live', 'minutes', 'hours', 'batch']) if (!needs[n]) fail(`no scenario needs ${n}`);
console.log('needs', JSON.stringify(needs));
if (bad) { console.log(`speed: ${bad} failed`); process.exit(1); }
console.log('speed: ok');
