// Multiple choice can't be answered by length or position: over the debrief ship questions, the Learning Center lesson
// checks and every drill kind (200 seeds each), the right option must not be the uniquely longest in more than 40% of
// items, and in no item may it be more than 1.25x the median wrong option's length. Also checks that ship options are
// each scenario's own, and that option order is shuffled (seeded per round for the ship question, fresh per view for
// lesson checks, shuffled in drills). Usage: node tests/round/mcq-bias.test.mjs
import './ls-mock.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { LESSONS } from '../../game/src/core/lessons.js';
import { DRILL_KINDS, makeDrill } from '../../game/src/core/drills.js';
import { TURN_KINDS, bankQuestions } from '../../game/src/core/tower-turns.js';
import { highQuestions, HIGH_KINDS } from '../../game/src/core/tower-high.js';
import { makeCase } from '../../game/src/core/tower-cases.js';
import { seededOrder, freshOrder, isOrder } from '../../game/src/core/shuffle.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DATA = JSON.parse(fs.readFileSync(path.join(HERE, '../../game/src/data/scenarios.json'), 'utf8'));
const MAX_LONGEST_SHARE = 0.40, MAX_RATIO = 1.25, SEEDS = 200;
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const median = a => { const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

// items: [{ label, options, correct }]
function audit(name, items) {
  let longest = 0, worst = 0, worstAt = '';
  for (const it of items) {
    const len = it.options.map(o => String(o).length), c = len[it.correct], wrong = len.filter((_, k) => k !== it.correct);
    ok(wrong.length >= 1, `${name}: ${it.label} has wrong options`);
    if (c > Math.max(...wrong)) longest++;
    const ratio = c / median(wrong);
    if (ratio > worst) { worst = ratio; worstAt = it.label; }
    ok(ratio <= MAX_RATIO, `${name}: ${it.label}: the right option is ${ratio.toFixed(2)}x the median wrong one (max ${MAX_RATIO})`);
  }
  const share = longest / items.length;
  ok(share <= MAX_LONGEST_SHARE, `${name}: the right option is the uniquely longest in ${Math.round(share * 100)}% of items (max ${MAX_LONGEST_SHARE * 100}%)`);
  console.log(`  ${name.padEnd(16)} ${String(items.length).padStart(4)} items  right is uniquely longest ${String(Math.round(share * 100)).padStart(3)}%  worst ratio ${worst.toFixed(2)} (${worstAt})`);
  return { longest, total: items.length };
}

/* ship questions */
const scs = DATA.scenarios;
const ship = scs.map(sc => ({ label: sc.id, options: sc.ship.options, correct: sc.ship.correct }));
const tot = [audit('ship questions', ship)];
const seen = new Map();
for (const sc of scs) {
  const sh = sc.ship, wrong = sh.options.filter((_, k) => k !== sh.correct);
  ok(sh.options.length >= 3 && Number.isInteger(sh.correct) && sh.options[sh.correct], `${sc.id}: ship question has a right option and two wrong ones`);
  ok(sh.options[sh.correct].length <= 1.25 * Math.max(...wrong.map(w => w.length)), `${sc.id}: right ship option at most 25% longer than the longest wrong one (compile rule)`);
  for (const w of wrong) { ok(!seen.has(w) || seen.get(w) === sc.id, `${sc.id}: wrong ship option shared with ${seen.get(w)}: ${w.slice(0, 50)}`); seen.set(w, sc.id); }
}
// Per-round order: same key gives the same order (resume), different rounds move the right option around.
const pos = [0, 0, 0];
for (const sc of scs) {
  const len = sc.ship.options.length;
  ok(JSON.stringify(seededOrder(len, `${sc.id}:123`)) === JSON.stringify(seededOrder(len, `${sc.id}:123`)), `${sc.id}: ship order is stable for one round`);
  for (let t = 0; t < 60; t++) { const o = seededOrder(len, `${sc.id}:${1765900000000 + t * 7919}`); ok(isOrder(o, len), 'a permutation'); pos[o.indexOf(sc.ship.correct)]++; }
}
const tp = pos.reduce((a, b) => a + b, 0);
for (let k = 0; k < 3; k++) ok(pos[k] / tp > 0.2 && pos[k] / tp < 0.47, `the right ship option lands in slot ${k + 1} ${Math.round(100 * pos[k] / tp)}% of rounds`);

/* lesson checks */
tot.push(audit('lesson checks', LESSONS.map(l => ({ label: l.id, options: l.check.options, correct: l.check.correct }))));
for (let t = 0; t < 50; t++) { const prev = seededOrder(3, `p${t}`), o = freshOrder(3, prev, `f${t}`); ok(isOrder(o, 3) && o.join() !== prev.join(), 'trying a lesson check again shows a new order'); }

/* drills: every kind, 200 seeds, multiple-choice questions only */
for (const kd of DRILL_KINDS) {
  const items = [], slot = {};
  for (let seed = 1; seed <= SEEDS; seed++) {
    const d = makeDrill(kd.id, seed);
    for (const q of d.questions) if (q.kind === 'mc') { items.push({ label: `${q.id}@${seed}`, options: q.options, correct: q.answer }); (slot[q.id] ||= new Set()).add(q.answer); }
  }
  if (!items.length) continue;
  tot.push(audit(`drill ${kd.id}`, items));
  for (const [qid, s] of Object.entries(slot)) ok(s.size > 1, `drill ${kd.id}/${qid}: the right option is not always in the same slot`);
}

/* the Spire: both versions of every written question, the harder number questions, and what you tell the sponsor */
for (const k of [...new Set([...TURN_KINDS, ...Object.keys(HIGH_KINDS)])]) {
  const items = [], slot = new Set();
  for (let seed = 1; seed <= SEEDS; seed++) for (const q of TURN_KINDS.includes(k) ? bankQuestions(k, seed * 7919, 5) : highQuestions(k, seed * 7919, 5)) if (q.kind === 'mc') { items.push({ label: `${q.id}@${seed}`, options: q.options, correct: q.answer }); slot.add(q.answer); }
  if (!items.length) continue;
  tot.push(audit(`spire ${k}`, items)); ok(slot.size > 1, `spire ${k}: the right option moves around`);
}
tot.push(audit('spire report', Array.from({ length: 300 }, (_, i) => makeCase(16, (i + 1) * 7919, 5).tell).map((t, i) => ({ label: `report@${i}`, options: t.options, correct: t.answer }))));
const all = tot.reduce((a, b) => ({ longest: a.longest + b.longest, total: a.total + b.total }));
console.log(`  overall: right is uniquely longest in ${Math.round(100 * all.longest / all.total)}% of ${all.total} items`);
console.log(`mcq-bias: ok (${n} checks)`);
