// News in a talk comes after the Nth question asked, whether or not each one cost anything. A repeat or nonsense doesn't
// bring it closer. Usage: node tests/round/news.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { newRound, discoveryShift } from '../../game/src/core/round-state.js';

const all = JSON.parse(readFileSync(new URL('../../game/src/data/scenarios.json', import.meta.url))).scenarios;
let n = 0;
for (const sc of all) for (const x of (sc.shifts || []).filter(s => s.phase === 'discovery' && s.after_q != null)) {
  const log = (k, e) => Array.from({ length: k }, (_, i) => ({ i, to: x.holder, q: `question ${i}`, a: '', hits: [], ...e })), on = l => { const R = newRound(sc); R.log = l; return discoveryShift(sc, R, x.holder)?.id === x.id; };
  assert(on(log(x.after_q, { kind: 'vague' })), `${sc.id}: paid questions bring the news`);
  assert(on(log(x.after_q, { kind: 'aside', free: true })), `${sc.id}: so do questions about the everyday things around the work`);
  assert(!on(log(x.after_q - 1, { kind: 'aside', free: true })), `${sc.id}: not one question early`);
  assert(!on(log(x.after_q, { kind: 'nonsense', free: true })), `${sc.id}: nonsense doesn't`);
  assert(!on(log(x.after_q, { kind: 'fact', free: true })), `${sc.id}: nor asking the same thing again`);
  n++;
}
assert(n > 0); console.log(`news: ok at ${n} talks`);
