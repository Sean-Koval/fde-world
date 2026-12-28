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
  const list = D.sets || D.jobs; ok(list.length >= 3 , `${id}: enough material for a third visit`);
  ok(new Set(list.map(s => s.id)).size === list.length && list.every(s => /^[\w-]{1,40}$/.test(s.id)), `${id}: plain, unique ids`);
  ok(JSON.stringify(B.makeBench(id, 5)) === JSON.stringify(B.makeBench(id, 5)), `${id}: a seed always deals the same`);
  { // everything comes up before anything comes back
    let last = [], seen = [], k = 0; while (new Set(seen).size < list.length && k++ < 40) { const b = B.makeBench(id, k * 31, last); seen.push(...b.ids); last = [...new Set([...b.ids, ...last])].slice(0, 12); } ok(seen.length <= list.length + 1, `${id}: no repeats until all ${list.length} have been seen`); }
  for (const s of seeds) { const a = B.makeBench(id, s), b = B.makeBench(id, s + 1, a.ids); ok(!b.ids.some(x => a.ids.includes(x)), `${id}: the next visit is a different one`); }
}

/* sort: one right heading each, a reason for every wrong one, random clicking gets nowhere */
for (const [id, D] of Object.entries(B.BENCH).filter(([, d]) => d.kind === 'sort')) {
  for (const S of D.sets) for (const [k, t, bin, why, no] of S.items) {
    ok(D.bins.some(b => b.id === bin) && t && why, `${id}/${S.id}/${k}: a heading and a reason`);
    ok(Object.keys(no || {}).length && Object.keys(no).every(x => x !== bin && D.bins.some(b => b.id === x)), `${id}/${S.id}/${k}: answers a likely wrong choice`);
  }
  ok(D.bins.every(b => b.not && b.not.length > 40), `${id}: every heading can say why something doesn't belong`);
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

/* build: one choice per gap that holds up, a reply to each, and the good one isn't always the longest */
for (const [id, D] of Object.entries(B.BENCH).filter(([, d]) => d.kind === 'build')) for (const s of seeds.slice(0, 12)) {
  const b = B.makeBench(id, s), pick = f => Object.fromEntries(b.slots.map(q => [q.id, q.opts.findIndex(f)]));
  ok(b.slots.every(q => q.opts.filter(o => o.v === 2).length === 1 && q.opts.every(o => o.say.length > 8)), `${id}: one that holds in every gap`);
  ok(B.buildCheck(b, pick(o => o.v === 2)).right === b.slots.length && B.buildCheck(b, pick(o => o.v < 2)).right === 0, `${id}: right and wrong are told apart`);
}
{ const G = [...Object.values(B.BENCH).filter(d => d.kind === 'build').flatMap(d => d.sets.flatMap(q => q.slots.map(x => x.opts.map(o => [o[0], o[1] === 2])))), ...B.BENCH.design.sets.map(q => q.fixes)];
  const long = G.filter(o => { const g = o.find(x => x[1])[0].length; return o.every(x => x[1] || x[0].length < g); }).length; ok(long <= G.length * 0.45, `the right choice isn't given away by its length (longest in ${long} of ${G.length})`); }
/* order: solvable, never dealt solved, seldom lucky */
for (const s of seeds) {
  const b = B.makeBench('engagement', s), ids = b.steps.map(x => x.id); ok(!B.orderCheck(b, ids).ok, 'not dealt in order');
  ok(b.rules.every(([x, y, why]) => ids.includes(x) && ids.includes(y) && why), 'rules name real steps');
  const r = rng(s); let luck = 0; for (let i = 0; i < 100; i++) { const q = ids.map(k => [r(), k]).sort((x, y) => x[0] - y[0]).map(x => x[1]); if (B.orderCheck(b, q).ok) luck++; }
  ok(luck < 14, `few orders work by luck (${luck} in 100)`);
}
for (const S of B.BENCH.engagement.sets) ok(B.orderCheck(S, S.steps.map(x => x[0])).ok, `${S.id}: the order it is written in works`);
/* pile: a plain thing is always part of the best answer, the everything model never passes, and each go gets a reason */
for (const job of B.BENCH.simpler.jobs) {
  const b = { job, weeks: B.BENCH.simpler.weeks }, best = B.bestPile(b), big = job.tools.reduce((m, t) => (t[3] > m[3] ? t : m));
  ok(best.ids.some(k => job.tools.find(t => t[0] === k)[2] !== 'model'), `${job.id}: plain things win`); ok(!B.pileTalk(b, [big[0]]).good, `${job.id}: one model for everything doesn't`);
  let pass = 0, all = 0; for (let m = 0; m < 16; m++) { const on = job.tools.filter((_, k) => m >> k & 1).map(t => t[0]), t = B.pileTalk(b, on); if (t.r.weeks > b.weeks) continue; all++; if (t.good) pass++; ok(t.say.length, `${job.id}: a reason`); ok(t.r.groups.every(g => g.left >= 0 && g.left + g.by.reduce((n, x) => n + x.n, 0) === g.n), `${job.id}: nothing lost or made up`); }
  ok(pass >= 1 && pass <= 2, `${job.id}: ${pass} of ${all} choices pass`);
}
/* prize: the sum is right, claiming every hour is not, and one guess matters most */
for (const s of seeds) { const b = B.makeBench('prize', s), v = B.saved(b.q), w = B.worse(b.q); ok(v > 0 && B.prizeTalk(b, v).ok && !B.prizeTalk(b, Math.round(b.q.n * b.q.old / 60)).ok, 'the honest sum passes and the hopeful one does not'); const t = B.prizeTalk(b, v); ok(Math.abs(t.all - t.read - t.fix - t.s) <= 2, 'the parts add up'); ok(w[1].h - w[0].h >= 12, 'one guess matters most'); }
/* trim: the lines worth keeping fit, everything doesn't */
for (const s of seeds) { const b = B.makeBench('explain', s), cut = b.lines.filter(l => !l.keep).map(l => l.id), t = B.trimCheck(b, cut); ok(t.ok && t.fits, 'the good version fits'); ok(!B.trimCheck(b, []).fits, 'all of it does not'); ok(B.trimCheck(b, b.lines.filter(l => l.keep).map(l => l.id)).rows.every(x => x.why), 'a reason for every line'); }

for (const w of words) ok(!/[—–]/.test(w), `no dashes: ${w.slice(0, 40)}`);
/* the save: a mark on the lesson, nothing else; old saves keep theirs; a save file carries it */
globalThis.localStorage.setItem('fdeg2.learn', JSON.stringify({ read: { plan: 5 }, check: { plan: { k: 1, ok: true } }, guide: 'done' }));
reloadLearn(); ok(LEARN.check.plan.ok && LEARN.read.plan === 5 && !Object.keys(LEARN.did).length, 'an old save keeps its finished lessons');
markDid('plan', 2, 3, ['fines']); markDid('plan', 3, 3, ['loans']); markDid('nope', 1, 1, []); reloadLearn();
ok(LEARN.did.plan.n === 2 && LEARN.did.plan.last.join() === 'loans,fines' && LEARN.check.plan.ok && LEARN.guide === 'done', 'the exercise is remembered beside them');
ok(globalThis.localStorage.length === 1, 'nothing else is written');
const c = cleanSide('learn', JSON.parse(globalThis.localStorage.getItem('fdeg2.learn'))); ok(c.did.plan.last[0] === 'loans' && c.check.plan.ok, 'a save file carries it');
ok(!Object.keys(cleanSide('learn', { did: { plan: 'x', design: { n: 'y' } } }).did).length, 'and drops nonsense');
console.log(`bench: ok (${n} checks, ${Object.keys(B.BENCH).length} of ${LESSONS.length} lessons)`);
