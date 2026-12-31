// The Spire's hands-on floors, run by tower-jobs.test.mjs after bundling.
import './ls-mock.mjs';
import { FLOORS, TOWER, loadTower, resetTower, startFloor, currentRun, commitJob, tryJob, nextJob, jobResult, askOne, answerRun, nextQuestion, finishRun, leaveRun, jobOf, floorLabel, rulesOf, floorOf } from '../../game/src/core/tower.js';
import { JOB_OF, JOBS, LANES, DIALS, restOf, makeJob, gradeJob, readyJob, bestPicks, daysOf, dialRun, meets, estOf } from '../../game/src/core/tower-jobs.js';
import { DRILLS, loadDrills } from '../../game/src/core/career.js';

export async function run(assert) {
  let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
  const at = Object.keys(JOB_OF).map(Number);
  ok(at.length >= 20 && at.every(f => !floorOf(f).boss && jobOf(f) && floorLabel(floorOf(f)).startsWith(jobOf(f).name)), 'hands-on floors are question floors, and say so');
  ok(Object.keys(JOBS).every(t => at.filter(f => JOB_OF[f] === t).length >= 3 && restOf(12) === 0), 'every kind of job comes up at least three times');
  // neighbours play differently: no two question floors in a row run the same job, and never more than three quizzes on end
  const seq = FLOORS.map(f => (f.boss ? 'case' : JOB_OF[f.n] || 'quiz'));
  ok(seq.every((t, i) => t === 'quiz' || t !== seq[i + 1]), 'no job twice in a row');
  ok(!/(quiz,){4}/.test(seq.join() + ','), 'never four quizzes in a row');

  let x = 12345; const rnd = () => { x = (Math.imul(x, 1103515245) + 12345) >>> 0; return (x >>> 8) / 16777216; };
  for (const t of Object.keys(JOBS)) for (const m of [4, 5]) {
    const need = m - 1, seen = new Set(); let lucky = 0; const N = 600;
    for (let s = 1; s <= N; s++) {
      const j = makeJob(t, s * 7919, m), best = bestPicks(j), g = gradeJob(j, best); seen.add(JSON.stringify(j));
      assert.equal(JSON.stringify(makeJob(t, s * 7919, m)), JSON.stringify(j), `${t}: the same seed builds the same job`);
      assert.ok(g && g.marks.length === m && g.marks.every(k => k.ok && k.t && k.say && k.why.length > 15), `${t} ${m} seed ${s}: the right setup earns every mark, each with a reason: ${JSON.stringify(g && g.marks.find(k => !k.ok))}`);
      assert.ok(!/NaN|undefined|Infinity|null[,\]]/.test(JSON.stringify(j) + JSON.stringify(g)), `${t}: no broken words`);
      if (LANES[t]) {
        assert.ok(new Set(j.cards.map(c => c.a)).size >= 3 && new Set(j.cards.map(c => c.t)).size === m, `${t}: at least three lanes in play, no card twice`);
        for (const [lane] of LANES[t]) { const all = gradeJob(j, j.cards.map(() => lane)); assert.ok(all.marks.filter(k => k.ok).length < need, `${t} ${m}: the same answer everywhere never clears`); }
      }
      if (t === 'slice') { assert.ok(daysOf(j, best) === j.days, 'the right slice uses the days'); assert.ok(gradeJob(j, j.pieces.map(p => p.id)).marks.every(k => !k.ok), 'taking everything finishes nothing'); }
      if (t === 'dials') { assert.ok(meets(j, dialRun(j, j.best)).every(Boolean), 'a way through exists'); assert.ok(gradeJob(j, { set: [2, 0, 0, 0], est: '' }).marks.filter(k => k.ok).length < need, 'leaving the dials alone never clears'); }
      if (j.need || j.spots) { for (let v = 0; v < 3; v++) assert.ok((j.need || j.spots).every(q => q.opts.length === 3 && new Set(q.opts).size === 3), `${t}: three different choices each`); }
      if (t === 'ask') assert.ok(j.time === m + 1 && j.need.every(q => j.qs.some(y => y.id === q.id && y.a === q.said)) && j.qs.length === m + 4, 'every line of the page can be found by asking, with one question to spare');
      const p = j.need || j.spots ? (j.need || j.spots).map(() => Math.floor(rnd() * 3)) : t === 'slice' ? j.pieces.filter(() => rnd() < 0.45).map(q => q.id) : t === 'dials' ? { set: DIALS.map(d => Math.floor(rnd() * d.opts.length)), est: '' } : j.cards.map(() => LANES[t][Math.floor(rnd() * LANES[t].length)][0]);
      const r = gradeJob(j, p); if (r && r.marks.filter(k => k.ok).length >= need) lucky++;
    }
    ok(lucky / N < 0.16, `${t} with ${m} marks: random picks clear ${(100 * lucky / N).toFixed(1)}% of the time`);
    ok(seen.size >= 40 || t === 'slice', `${t}: ${seen.size} different jobs in ${N} tries`);
  }
  ok(!readyJob(makeJob('gate', 5, 4), ['act', 'act']) && !readyJob(makeJob('gate', 5, 4), ['act', 'act', 'act', 'pay']) && !readyJob(makeJob('slice', 5, 4), []) && !readyJob(makeJob('slice', 5, 4), ['nope']) && !readyJob(makeJob('dials', 5, 4), { set: [0, 0, 0, 9] }), 'half a setup, or one that doesn\'t exist, is refused');
  ok(estOf('asdf') === null && estOf('') === null && estOf('-5') === null && estOf('$1,200') === 1200, 'only a number is an estimate');

  // played through: commit once, watch, then the questions where the floor has them
  for (const f of at) {
    resetTower(); loadDrills(); TOWER.top = f - 1; const h = DRILLS.hist.length; startFloor(f);
    let r = currentRun(), rest = restOf(f);
    ok(r.job && r.board && r.board.m + rest === rulesOf(f).count && r.questions.length === rest && r.total === rulesOf(f).count, `floor ${f}: a job of ${r.board.m} marks and ${rest} questions`);
    ok(answerRun(0) === null && nextJob() === null, `floor ${f}: nothing to answer before the job is done`);
    ok(commitJob(null) === null && commitJob(bestPicks(r.board)).marks.every(k => k.ok) && commitJob(bestPicks(r.board)) === null, `floor ${f}: a job is committed once`);
    loadTower(); r = currentRun(); ok(r.all.length === r.board.m && jobResult().marks.length === r.board.m, `floor ${f}: the committed job survives a reload`);
    let last = nextJob();
    for (let i = 0; i < rest; i++) { r = currentRun(); const q = r.questions[r.i]; answerRun(q.kind === 'mc' ? q.answer : String(q.answer)); last = nextQuestion(); }
    ok(last.cleared && last.firstClear && last.ok === rulesOf(f).count && TOWER.top === f && TOWER.best[f] === rulesOf(f).count, `floor ${f}: all right clears it with every mark`);
    ok(DRILLS.hist.length === h + (f <= 12 ? 1 : 0), `floor ${f}: counts on the skill map only in the old tower`);
    ok(finishRun().firstClear === false, `floor ${f}: finishing again changes nothing`);
  }
  // the interview: only as many questions as there is time for, kept over a reload
  resetTower(); TOWER.top = 12; startFloor(13); { const b = currentRun().board; let got = 0; for (const q of b.qs) if (askOne(q.id)) got++; ok(got === b.time && !askOne(b.qs[0].id) && !askOne('nope'), 'the questions run out'); loadTower(); ok(currentRun().job.asked.length === b.time, 'what was asked stays asked'); }
  // one dry run, kept over a reload
  resetTower(); TOWER.top = 26; startFloor(27); ok(tryJob() && !tryJob(), 'one dry run'); loadTower(); ok(currentRun().job.tried === 1 && !tryJob(), 'the dry run stays used');
  // a quiz half done on this floor before it had a job carries on as the quiz
  resetTower(); localStorage.setItem('fdeg2.tower', JSON.stringify({ top: 13, best: { 13: 5 }, found: { 14: ['a'] }, run: { n: 14, seed: 4242, i: 1, res: [{ ok: true, given: 0 }], done: false, owed: {} } })); loadTower();
  { const r = currentRun(); ok(r && !r.job && r.questions.length === 5 && r.i === 1 && r.res.length === 1 && TOWER.top === 13 && TOWER.best[13] === 5, 'an old save\'s quiz carries on where it was'); }
  // a broken or older job starts over instead of failing
  for (const job of [{ t: 'line', v: 1 }, { t: 'slice', v: 0 }, { t: 'slice', v: 1, picks: ['nope'] }]) { localStorage.setItem('fdeg2.tower', JSON.stringify({ top: 13, run: { n: 14, seed: 4242, i: 0, res: [], job } })); loadTower(); const r = currentRun(); ok(r === null || (r.job && !r.job.picks), 'a job that can\'t be read starts over'); }
  // a new try is a new job
  leaveRun(); const a = (startFloor(14), JSON.stringify(currentRun().board)); leaveRun(); let differs = false; for (let i = 0; i < 4; i++) { startFloor(14); if (JSON.stringify(currentRun().board) !== a) differs = true; leaveRun(); }
  ok(differs, 'a new try brings a new job');
  return n;
}
