// The call after the test run, at every company: each kind of case goes live or stays with a person, so ship, label more
// and hold back can each be right, and holding everything back is not a safe habit. node tests/round/evalcall.test.mjs
import fs from 'node:fs';
import { newRound } from '../../game/src/core/round-state.js';
import { workOf, cleanWork, syncDesign } from '../../game/src/core/steps/work.js';
import { results, moreResults, MORE, range, supports, callOk, evalText, liveRows, keptBack, readEvals } from '../../game/src/core/steps/evalset.js';
import { cleanHands } from '../../game/src/core/steps/sensework.js';
import { moments } from '../../game/src/core/steps/replay.js';
const S = JSON.parse(fs.readFileSync(new URL('../../game/src/data/scenarios.json', import.meta.url), 'utf8')).scenarios;
let fails = 0, n = 0; const ok = (c, t) => { n++; if (!c) { fails++; console.log('FAIL ' + t); } };
const make = (sc, k, pct, easy = 200, hard = 100) => {
  const R = newRound(sc); R.started = 1000 + k * 7919; const w = workOf(R); w.done.evals = true;
  Object.assign(w.evals, { slices: [{ t: 'Everyday cases', n: easy }, { t: sc.steps.results.weak.t, n: hard }], from: 'two people on their team', grader: 'people', read: 'low', bar: { t: 'right answers', pct }, after: 'The team samples 50 a week', why: 'The hard ones are well under the bar we agreed.' }); w.evals.result = results(sc, R, w.evals); return { R, w, e: w.evals };
};
// What is right when the pile under the bar stays with people: it has to be read off the numbers, not known beforehand.
const seen = { ship: 0, more: 0, hold: 0 }; let whole = 0, unsure = 0, part = 0, all = 0;
for (const sc of S) for (let k = 0; k < 12; k++) for (const pct of [88, 90, 92]) {
  const { e } = make(sc, k, pct), r = e.result.rows[1]; if (range(r.ok, r.n)[1] >= pct) { unsure++; continue; } all++; // luck: this once the hard pile could have cleared the bar
  const right = c => { e.call = c; return callOk(e, e.result); };
  if (right('hold') >= 0.85) whole++; ok(right('hold') >= 0.85, `${sc.id} ${pct}: holding a set with a pile well under the bar is right`); if (supports(Object.assign(e, { call: 'hold' }), e.result).part) part++;
  ok(right('ship') === 0, `${sc.id} ${pct}: shipping everything with a pile under the bar is wrong`);
  e.slices[1].out = true; e.call = 'ship'; const s = supports(e, e.result); seen[s.call]++; ok(liveRows(e, e.result.rows).length === 1 && s.n === 200, `${sc.id}: only the live pile counts`);
  if (s.call === 'ship') { ok(right('ship') === 1 && right('more') < 1, `${sc.id}: shipping the part that clears the bar is right`); ok(right('hold') === 0.85, `${sc.id}: holding back what could have gone live costs a little`); }
  if (s.call === 'more') ok(right('ship') === 0 && right('more') === 1, `${sc.id}: a part that may be luck needs more cases`);
  if (s.call === 'hold') ok(right('ship') === 0, `${sc.id}: a part under the bar doesn't ship`);
}
for (const k of ['ship', 'more', 'hold']) ok(seen[k] / all > 0.05, `${k} is right ${seen[k]} times in ${all} for the part that would go live`);
ok(unsure < all * 0.02 && whole === all && part > all * 0.15 && part < all * 0.85, `the rest could have gone live in ${part} of ${all}`);
for (const sc of S) {
  const { R, w, e } = make(sc, 3, 90), before = readEvals(sc, R, w); ok(before.parts.length === 6, 'six parts as before');
  // Everything with a person: nothing ships. What the player wrote says who keeps what, only on a call to ship.
  e.slices.forEach(s => { s.out = true; }); e.call = 'ship'; ok(callOk(e, e.result) === 0, `${sc.id}: shipping nothing is no call`);
  delete e.slices[0].out; ok(evalText(e).includes(`People keep doing "${sc.steps.results.weak.t.trim()}".`), `${sc.id}: the plan says who keeps it`); e.call = 'hold'; ok(!/People keep doing/.test(evalText(e)), `${sc.id}: and only then`);
  // Kept and example survive an upload; a round saved before them reads as it did.
  e.slices[1].ex = 'c2'; const c = cleanWork(JSON.parse(JSON.stringify(w))); ok(c.evals.slices[1].out === true && c.evals.slices[1].ex === 'c2' && !('out' in c.evals.slices[0]), `${sc.id}: an upload keeps them`);
  e.slices.forEach(s => { delete s.out; delete s.ex; }); e.call = 'hold'; ok(keptBack(e).length === 0 && supports(e, e.result).call === 'hold', `${sc.id}: an older round holds as before`);
  // A pile whose name says nothing goes, and the switch stays with the right one.
  e.slices = [{ t: 'asdf qwer', n: 50, out: true }, ...e.slices]; e.slices[2].out = true; e.result = results(sc, R, e); e.call = 'ship'; syncDesign(R);
  const h = cleanHands(R, (t, at) => (/asdf/.test(t || '') ? '' : t)).work.evals; ok(h.slices.length === 2 && h.result.rows.length === 2 && liveRows(h, h.result.rows).length === 1 && liveRows(h, h.result.rows)[0].t === 'Everyday cases', `${sc.id}: taking a nonsense pile out leaves the switches in place`);
  const m = moments(sc, R).find(x => x.step === 'Evals'); ok(m && !/undefined/.test(JSON.stringify(m)), `${sc.id}: the debrief can tell it`);
}
// One more batch: the range narrows, the plan they set stays, the same choice always comes back the same, and only once.
let settled = 0, open = 0;
for (const sc of S) for (let k = 0; k < 8; k++) {
  const { R, w, e } = make(sc, k, 90); e.slices[1].out = true; e.call = 'ship'; const was = supports(e, e.result), a = moreResults(sc, R, e, 0), b = moreResults(sc, R, e, 0), r0 = e.result.rows[0], r1 = a.rows[0]; ok(JSON.stringify(a) === JSON.stringify(b) && r1.n === r0.n + MORE && r1.ok >= r0.ok && a.rows[1] === e.result.rows[1], `${sc.id}: a batch goes to one pile`);
  const wide = r => range(r.ok, r.n)[1] - range(r.ok, r.n)[0]; ok(wide(r1) <= wide(r0) + 1 && e.slices[0].n === 200, `${sc.id}: it narrows the range and leaves the plan alone`);
  e.result = a; e.extra = 0; ok(moreResults(sc, R, e, 0) === null && moreResults(sc, R, e, 1) === null, `${sc.id}: once`); if (was.call === 'more') { open++; if (supports(e, a).call !== 'more') settled++; }
  const c = cleanWork(JSON.parse(JSON.stringify(w))); ok(c.evals.extra === 0 && c.evals.result.rows[0].n === 400 && /Then 200 more of "Everyday cases"/.test(evalText(c.evals)), `${sc.id}: an upload keeps it`);
}
ok(settled > 0 && settled < open, `more cases settled ${settled} of ${open}`);
console.log(`${n} checks, ${fails} failed. For the part that would go live: ship ${seen.ship}, label more ${seen.more}, hold ${seen.hold} of ${all}`); process.exit(fails ? 1 : 0);
