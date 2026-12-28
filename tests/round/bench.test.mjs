// The Learning Center's bench (core/bench.js), no DOM: every exercise can be finished, answers what the player chose, isn't
// passed by luck, comes back the same for a seed and different on the next visit, and saves nothing but the lesson mark.
import assert from 'node:assert/strict';
import './ls-mock.mjs';
import * as B from '../../game/src/core/bench.js';
import { rng } from '../../game/src/core/drills.js';
import { LESSONS, LEARN, markDid, reloadLearn, lessonOf } from '../../game/src/core/lessons.js';
import { cleanSide } from '../../game/src/core/sidesave.js';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const seeds = Array.from({ length: 60 }, (_, i) => i * 7919 + 13), words = [];
const text = v => { if (typeof v === 'string') words.push(v); else if (v && typeof v === 'object') Object.values(v).forEach(text); };

for (const [id, D] of Object.entries(B.BENCH)) {
  ok(lessonOf(id), `${id}: belongs to a lesson`); ok(D.verb && D.ask, `${id}: says what to do`); text(D);
  const list = D.sets || D.jobs; ok(list.length >= 3 || D.kind === 'build', `${id}: enough material for a third visit`);
  ok(new Set(list.map(s => s.id)).size === list.length && list.every(s => /^[\w-]{1,40}$/.test(s.id)), `${id}: plain, unique ids`);
  ok(JSON.stringify(B.makeBench(id, 5)) === JSON.stringify(B.makeBench(id, 5)), `${id}: a seed always deals the same`);
  for (const s of seeds) { const a = B.makeBench(id, s), b = B.makeBench(id, s + 1, a.ids); ok(!b.ids.some(x => a.ids.includes(x)), `${id}: the next visit is a different one`); }
}

/* sort: one right heading each, a reason for every wrong one, random clicking gets nowhere */
for (const [id, D] of Object.entries(B.BENCH).filter(([, d]) => d.kind === 'sort')) {
  for (const S of D.sets) for (const [k, t, bin, why, no] of S.items) {
    ok(D.bins.some(b => b.id === bin) && t && why, `${id}/${S.id}/${k}: a heading and a reason`);
    ok(Object.keys(no || {}).length && Object.keys(no).every(x => x !== bin && D.bins.some(b => b.id === x)), `${id}/${S.id}/${k}: answers a likely wrong choice`);
  }
  let luck = 0;
  for (const s of seeds) {
    const b = B.makeBench(id, s), r = rng(s + 5), right = Object.fromEntries(b.items.map(i => [i.id, i.bin])), any = Object.fromEntries(b.items.map(i => [i.id, b.bins[Math.floor(r() * b.bins.length)].id]));
    ok(B.sortCheck(b, right).right === b.items.length, `${id}: the right places are right`);
    ok(b.bins.every(x => b.items.some(i => i.bin === x.id)), `${id}: every heading gets something`);
    ok(B.sortCheck(b, any).rows.every(x => x.say.length > 20), `${id}: something to say about any choice`);
    if (B.sortCheck(b, any).right === b.items.length) luck++;
  }
  ok(luck <= 1, `${id}: clicking at random doesn't sort it (${luck})`);
}
/* cut: neither one big part nor all small ones is a pass, and the best cut is */
for (const job of B.BENCH.plan.jobs) {
  const all = job.steps.slice(0, -1).map((_, k) => k), best = B.bestCut(job);
  ok(B.cutTalk(job, best.cuts).lost === 0, `${job.id}: the best cut is the best`);
  ok(B.cutTalk(job, []).lost > 3 && B.cutTalk(job, all).lost > 1, `${job.id}: one part and all parts both cost days`);
  let pass = 0; for (let m = 0; m < 1 << all.length; m++) { const t = B.cutTalk(job, all.filter(k => m >> k & 1)); if (t.lost <= 1) pass++; ok(t.say.length && t.run.rows.every(x => x.end > x.start && x.start >= x.wait), `${job.id}: a calendar and a reason for every cut`); }
  ok(pass <= 8, `${job.id}: few cuts pass (${pass} of ${1 << all.length})`);
  job.steps.forEach((s, k) => (s.after || []).forEach(a => ok(job.steps.findIndex(x => x.id === a) < k, `${job.id}/${s.id}: builds on an earlier step`)));
}
/* weak: one box, a reason for each other box, one change that works and what happens with each */
for (const s of B.BENCH.design.sets) {
  ok(s.boxes.some(q => q[0] === s.at), `${s.id}: the weak box is drawn`);
  for (const q of s.boxes) if (q[0] !== s.at) ok(B.weakSay(s, q[0]) === s.not[q[0]] && s.not[q[0]], `${s.id}/${q[0]}: says why not`);
  ok(s.fixes.filter(f => f[1]).length === 1 && s.fixes.every(f => f[2].length > 30), `${s.id}: one change holds, and each one is played out`);
}
/* bar: a bar alone never does it, a bar and the right kind read by people does */
let solved = 0, alone = 0, N = 0;
for (const s of seeds) for (const turn of [0, 1]) {
  const b = B.makeBench('evals', s), m = B.nextMonth(b, turn), can = read => { for (let bar = 50; bar < 100; bar++) if (B.barGood(b, B.barRun(m, { bar, read }, b.cap))) return true; return false; };
  N++; if (can([b.job.sly])) solved++; if (can([])) alone++;
  ok(B.barTalk(b, { bar: 60, read: [] }, B.barRun(m, { bar: 60, read: [] }, b.cap)).length, 'says what slipped');
}
ok(solved / N > 0.97, `nearly every month can be passed (${solved} of ${N})`); ok(alone === 0, 'no bar passes by itself');

for (const w of words) ok(!/[—–]/.test(w), `no dashes: ${w.slice(0, 40)}`);
/* the save: a mark on the lesson, nothing else; old saves keep theirs; a save file carries it */
globalThis.localStorage.setItem('fdeg2.learn', JSON.stringify({ read: { plan: 5 }, check: { plan: { k: 1, ok: true } }, guide: 'done' }));
reloadLearn(); ok(LEARN.check.plan.ok && LEARN.read.plan === 5 && !Object.keys(LEARN.did).length, 'an old save keeps its finished lessons');
markDid('plan', 2, 3, ['fines']); markDid('plan', 3, 3, ['loans']); markDid('nope', 1, 1, []); reloadLearn();
ok(LEARN.did.plan.n === 2 && LEARN.did.plan.last[0] === 'loans' && LEARN.check.plan.ok && LEARN.guide === 'done', 'the exercise is remembered beside them');
ok(globalThis.localStorage.length === 1, 'nothing else is written');
const c = cleanSide('learn', JSON.parse(globalThis.localStorage.getItem('fdeg2.learn'))); ok(c.did.plan.last[0] === 'loans' && c.check.plan.ok, 'a save file carries it');
ok(!Object.keys(cleanSide('learn', { did: { plan: 'x', design: { n: 'y' } } }).did).length, 'and drops nonsense');
console.log(`bench: ok (${n} checks, ${Object.keys(B.BENCH).length} of ${LESSONS.length} lessons)`);
