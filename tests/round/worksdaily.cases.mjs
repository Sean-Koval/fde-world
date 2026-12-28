// Today's commission, the trace on a failing run, and what one copied drawing can earn (worksdaily.test.mjs runs this).
import './ls-mock.mjs';
import { BRIEFS, PARTS, WORKS, loadWorks, resetWorks, simulate, cleanDesign, refDesign, briefById, traceOf, sinceLast, napkinCase, keepDrawing, lastDrawing } from '../../game/src/core/works.js';
import { CHANGES, changedBrief, solve, spareOn, jobFor, todaysJob, finishJob, jobOf, jobsDone, weekOf } from '../../game/src/core/works-daily.js';
import { store } from '../../game/src/core/storage.js';
import { judgeReview } from '../../game/src/core/worksreview.js';
import { DRILLS } from '../../game/src/core/career.js';

const FLOW = ['gateway', 'queue', 'batch', 'pii', 'guard', 'cache', 'router', 'retriever', 'rules', 'llm', 'review', 'tool'];
const day = i => new Date(Date.UTC(2026, 11, 28) + i * 86400000).toISOString().slice(0, 10);
const parts = d => [...d.path, ...d.side].filter(Boolean), key = d => parts(d).join();
export function run(assert) {
  let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
  resetWorks();
  // a commission for every day
  for (const lv of [2, 3]) {
    const jobs = Array.from({ length: 200 }, (_, i) => jobFor(day(i), lv)), briefs = new Set(), kinds = new Set();
    jobs.forEach((j, i) => {
      const s = simulate(j, j.answer);
      assert.ok(!s.weak.length && !spareOn(j, j.answer).length, `${day(i)} level ${lv}: a drawing holds with nothing spare (${j.was} ${j.changes} ${s.weak})`);
      assert.ok(simulate(j, refDesign(briefById(j.was))).weak.length, `${day(i)}: the brief's own design no longer passes (${j.was} ${j.changes})`);
      assert.ok(j.changes.length === 2 && j.notes.every(x => x.who && x.says.length > 30), `${day(i)}: two changes, in someone's words`);
      assert.equal(JSON.stringify(jobFor(day(i), lv)), JSON.stringify(j), 'the same all day');
      if (i) assert.ok(key(jobs[i - 1].answer) !== key(j.answer) && jobs[i - 1].was !== j.was, `${day(i)}: another customer and another answer than the day before`);
      briefs.add(j.was); j.changes.forEach(c => kinds.add(c));
    });
    n += 5;
    // Years of it: every day can be solved, no day is the brief as it was, and the same changes to the same brief keep away.
    const far = {}; let near = 1e9;
    for (let i = 0; i < 1500; i++) {
      const x = jobFor(day(i), lv), k = x.was + x.changes.slice().sort();
      assert.ok(x.answer && !simulate(x, x.answer).weak.length && simulate(x, refDesign(briefById(x.was))).weak.length >= 2, `${day(i)} level ${lv}: neither impossible nor already done`);
      if (far[k] != null) near = Math.min(near, i - far[k]); far[k] = i;
    }
    ok(near >= 30, `level ${lv}: the same commission stays away for ${near} days or more over four years`);
    ok(briefs.size === BRIEFS.filter(b => b.level <= lv).length, `level ${lv}: every brief comes round (${briefs.size})`);
    if (lv === 3) ok(kinds.size === CHANGES.length, `every kind of change comes up (${[...kinds].length} of ${CHANGES.length})`);
    // One drawing used every day: the best of all the answers, and of everything at once.
    const try1 = [...jobs.map(j => j.answer), cleanDesign({ path: ['gateway', 'queue', 'pii', 'guard', 'retriever', 'llm', 'review', 'tool'], side: ['evals', 'audit', 'region', 'fallback'] })];
    const best = Math.max(...try1.map(d => jobs.reduce((t, j) => t + (simulate(j, d).weak.length ? 0 : spareOn(j, d).length ? 1 : 3), 0))) / (jobs.length * 3);
    ok(best < 0.34, `one drawing used every day earns under a third of the stamps (${Math.round(best * 100)}%)`);
    const texts = jobs.flatMap(j => j.notes.map(x => x.says)).join(' ');
    ok(!/gateway|queue|redact|router|retriev|fallback|evals|audit log|region lock/i.test(texts), 'the changes never name the part that answers them');
  }

  // stamps
  const j = todaysJob(day(3)), full = j.answer, plus = id => ({ path: full.path, side: [...full.side.filter(Boolean), id] });
  const spare = PARTS.find(p => p.lane === 'side' && !parts(full).includes(p.id) && !simulate(j, plus(p.id)).weak.length)?.id;
  let o = finishJob(j, cleanDesign({ path: ['llm'], side: [] }));
  ok(o.stars === 0 && jobsDone() === 0 && jobOf(day(3)).runs === 1, 'a drawing that breaks earns no stamp, and the run counts');
  ok(!!spare, 'a part that breaks nothing and does nothing is there to try'); o = finishJob(j, plus(spare)); ok(o.stars === 1 && o.job.spare.includes(spare), `a spare part: one star, and it says which (${o.job.spare})`);
  const drills = DRILLS.hist.length; o = finishJob(j, full);
  ok(o.stars === 2 && jobsDone() === 1 && jobOf(day(3)).stars === 2, 'nothing spare on a later run: two stars, one day counted');
  finishJob(j, full); ok(jobsDone() === 1 && DRILLS.hist.length === drills, 'running it again on the same day counts nothing twice');
  const k = todaysJob(day(4)); o = finishJob(k, k.answer); ok(o.stars === 3 && jobsDone() === 2, 'right on the first run: three stars');
  ok(weekOf(day(4)).length === 7 && weekOf(day(4)).at(-1).now && weekOf(day(4)).slice(-2).map(x => x.stars).join() === '2,3', 'the week shows the last seven days');
  ok(DRILLS.hist.at(-1).tag === 'practice', 'a commission is practice, never skill evidence');
  ok(Object.keys(WORKS.briefs).length === 0, 'and it never touches the stars of the briefs');
  loadWorks(); ok(jobsDone() === 2 && jobOf(day(4)).stars === 3, 'stamps survive a reload');
  // saves from before
  store.set('works', { briefs: { pinecrest: { stars: 3, tries: 2 } }, breaks: { tries: 4, best: 3, clears: 1 } }); loadWorks();
  ok(WORKS.briefs.pinecrest.stars === 3 && WORKS.breaks.best === 3 && jobsDone() === 0 && weekOf(day(4)).every(x => !x.stars), 'an older save loads with its stars and an empty week');
  store.set('works', { days: { nonsense: 4, '2026-12-28': { id: 'nobody', stars: 9 }, '2026-12-29': { id: 'cobalt', stars: 9, runs: -2, lv: 77 } }, sealed: 'x' }); loadWorks();
  ok(Object.keys(WORKS.days).join() === '2026-12-29' && WORKS.days['2026-12-29'].stars === 3 && WORKS.days['2026-12-29'].lv === 2 && jobsDone() === 0, 'bad saved days are cleaned');
  resetWorks();

  // the last drawing of each brief is kept, and only that
  keepDrawing('pinecrest', cleanDesign({ path: ['llm'], side: [] })); ok(!lastDrawing('pinecrest'), 'one part is not a drawing yet');
  const mine = cleanDesign({ path: ['queue', null, 'llm'], side: [null, 'audit'] });
  keepDrawing('pinecrest', mine); loadWorks(); ok(JSON.stringify(lastDrawing('pinecrest')) === JSON.stringify(mine) && !lastDrawing('cobalt') && !WORKS.briefs.pinecrest, 'a drawing comes back after a reload, slot for slot, with no stars of its own');
  lastDrawing('pinecrest').path[0] = null; ok(lastDrawing('pinecrest').path[0] === 'queue', 'changing the copy leaves the kept one alone');
  store.set('works', { drawings: { nobody: mine, cobalt: { path: ['evals', 'zzz', 'llm', 'llm'], side: 3 }, marrow: 7 } }); loadWorks(); ok(!Object.keys(WORKS.drawings).length, 'bad saved drawings are dropped');
  resetWorks();

  // where a break stopped
  const d = cleanDesign({ path: ['queue', 'retriever', 'llm'], side: [] });
  ok(JSON.stringify(traceOf(d, { at: 'llm' })) === '{"passed":["queue","retriever"],"stop":"llm"}', 'a trace lists the parts passed and the one that failed');
  ok(traceOf(d, { at: 'end' }).stop === null && traceOf(d, { at: 'end' }).passed.length === 3, 'a gap that shows afterwards stops nothing on the line');
  ok(JSON.stringify(sinceLast(['a', 'b'], ['b', 'c'])) === '{"fixed":["a"],"still":["b"],"fresh":["c"]}', 'two runs compare');

  // One copied drawing on the fourteen briefs: what it can earn without defending it, over every set of parts in working order.
  resetWorks();
  const paths = [], sides = [];
  for (let m = 1; m < 1 << FLOW.length; m++) { const p = FLOW.filter((_, i) => m >> i & 1); if (p.length <= 8 && (p.includes('llm') || p.includes('rules')) && !(p.includes('batch') && p.includes('router'))) paths.push(p); }
  for (let m = 0; m < 16; m++) sides.push(['evals', 'audit', 'region', 'fallback'].filter((_, i) => m >> i & 1));
  // Holding needs every part the brief needs, so only the fullest boards can hold at many of them.
  const boards = [...paths.filter(p => p.length === 8).map(p => ({ path: p, side: sides[15] })), ...BRIEFS.map(b => b.ref)];
  let top = 0, who = '';
  for (const x of boards) { const D = cleanDesign(x); let s = 0; for (const b of BRIEFS) { const r = judgeReview({ id: b.id, done: [], off: [] }, D, true); s += r.stars; } if (s > top) { top = s; who = key(D); } }
  ok(top <= BRIEFS.length, `one copied drawing earns ${top} of ${BRIEFS.length * 3} stars at most (${who})`);

  // napkin sums: for every customer and kind of card, the right answer is smallest, second, third and largest in turn
  const seen = {};
  for (let s = 1; s <= 9000; s++) { const c = napkinCase(s * 7919), v = c.options.map(x => parseFloat(x.replace(/[$,s ]/g, ''))); (seen[`${c.mode} ${c.id}`] ??= [0, 0, 0, 0])[v.filter(x => x < v[c.answer]).length]++; }
  for (const [k2, t] of Object.entries(seen)) assert.ok(Math.min(...t) >= t.reduce((a, b) => a + b) * 0.12, `napkin ${k2}: no place it never takes (${t})`);
  ok(Object.keys(seen).length > 25, 'napkin: every customer checked');
  return n;
}
