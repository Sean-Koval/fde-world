// The mistaken belief behind the ask: a card that repeats it is not a card that spotted it.
// Usage: node tests/round/belief.test.mjs
import fs from 'node:fs';
import { repeatsBelief, namesBelief } from '../../game/src/core/belief.js';
import { score } from '../../game/src/core/scoring.js';
import { roundOf } from './wide.test.mjs';
const read = f => JSON.parse(fs.readFileSync(new URL(f, import.meta.url), 'utf8'));
const list = read('../../game/src/data/scenarios.json').scenarios, tuning = read('./answers/tuning.json'), held = read('./answers/heldout.json');
let n = 0, bad = 0; const check = (ok, m) => { n++; if (!ok) { bad++; console.log('FAIL ' + m); } };
const count = { tuning: 0, heldout: 0 };
for (const sc of list) {
  const mis = sc.facts.find(f => f.kind === 'misbelief');
  for (const t of ['own', 'pro', 'mid']) check(!repeatsBelief(sc, tuning[sc.id][t].problem), `${sc.id}: ${t} card doesn't repeat the belief`);
  for (const t of ['strong', 'mid']) check(!repeatsBelief(sc, held[sc.id][t].problem), `${sc.id}: held-out ${t} card doesn't repeat the belief`);
  check(!repeatsBelief(sc, sc.samples.problem || {}), `${sc.id}: the sample card doesn't`); check(!repeatsBelief(sc, {}), `${sc.id}: an empty card doesn't`);
  if (!mis) { check(namesBelief(sc, {}), `${sc.id}: no belief to name`); continue; }
  if (repeatsBelief(sc, tuning[sc.id].weak.problem)) { count.tuning++; check(!namesBelief(sc, tuning[sc.id].weak.problem), `${sc.id}: repeating is not naming`); }
  if (repeatsBelief(sc, held[sc.id].weak.problem)) count.heldout++;
  // Take the belief as given, then doubt it, in the same words.
  const said = mis.short.replace(/^[^.]*?\bbelieves (that )?/, '').replace(/\.$/, '').split(/[,;]|(?<=[.!?])\s/)[0].replace(/\.$/, '');
  const card = a => ({ ...tuning[sc.id].own.problem, assume: a });
  check(!repeatsBelief(sc, card(`People here say ${said}, but the numbers we heard say otherwise.`)), `${sc.id}: doubting it is not repeating it`);
  check(!repeatsBelief(sc, card(`We assume that ${said}. But the numbers we heard say otherwise.`)), `${sc.id}: nor is doubting it a sentence later`);
  const R = roundOf(sc, { ...tuning[sc.id].own, problem: card(`We assume that ${said}.`) });
  if (repeatsBelief(sc, R.problem)) check(/takes the belief behind the ask as settled/.test(score(sc, R).gap.problem), `${sc.id}: the debrief says so: ${score(sc, R).gap.problem}`);
}
check(count.tuning >= 10, `weak cards caught: ${count.tuning}`); // two, not three: the belief at three companies changed on Dec 22, after the held-out cards were written
check(count.heldout >= 2, `held-out weak cards caught: ${count.heldout}`);
console.log(bad ? `belief: ${bad} of ${n} failed` : `belief: ok (${n} checks, ${count.tuning} and ${count.heldout} weak cards caught)`); process.exit(bad ? 1 : 0);
