// Cases for learn.test.mjs (bundled by it with esbuild): lessons are complete and well formed, every weak spot the
// debrief can show maps to a lesson, Sam has something for every screen of a guided round, and a player who only
// follows Sam's suggested questions finds every key fact at the guided company.
import './ls-mock.mjs';
import { LESSONS, LESSON_BY, LESSON_FOR_DIM, LESSON_FOR_WEAK, lessonsForRound, LEARN, reloadLearn, markRead, checksOf, answerCheck, clearCheck, setGuide, progressLine } from '../../game/src/core/lessons.js';
import { coachFor, suggestion, GUIDE_SID, lastAnswerNote } from '../../game/src/core/coach.js';
import { DRILL_KINDS } from '../../game/src/core/drills.js';
import { DIMS, WEAK, score } from '../../game/src/core/scoring.js';
import { newRound } from '../../game/src/core/round-state.js';
import { scriptedRef, refText, elaborateRef } from '../../game/src/core/referee.js';
import { getScenario } from '../../game/src/core/scenarios.js';
import { PRO } from '../../game/src/core/progress.js';

export async function run(assert) {
  let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

  /* lessons */
  ok(LESSONS.length >= 8, 'at least eight lessons');
  const ids = new Set();
  for (const l of LESSONS) {
    ok(!ids.has(l.id), `${l.id}: unique id`); ids.add(l.id);
    ok(l.title && l.short, `${l.id}: title and summary`);
    ok(Array.isArray(l.tips) && l.tips.length >= 3, `${l.id}: three or more tips`);
    ok(l.example && l.example.setup && l.example.weak && l.example.strong && l.example.why, `${l.id}: worked example with weak, strong and why`);
    ok(l.mistake && l.mistake.length > 30, `${l.id}: common mistake`);
    ok(l.check && l.check.q && l.check.options.length >= 3 && l.check.correct >= 0 && l.check.correct < l.check.options.length && l.check.why, `${l.id}: check question with a valid answer`);
    ok(l.drill == null || DRILL_KINDS.some(k => k.id === l.drill), `${l.id}: drill link is a real drill`);
    const all = [l.title, l.short, ...l.tips, l.example.setup, l.example.weak, l.example.strong, l.example.why, l.mistake, l.check.q, ...l.check.options, l.check.why].join(' ');
    ok(!/[—–]/.test(all), `${l.id}: no dashes in lesson text`);
  }
  for (const want of ['discovery', 'scoping', 'plan', 'slice', 'design', 'evals']) ok(LESSON_BY[want], `lesson on ${want}`);
  for (const [k] of DIMS) ok(LESSON_BY[LESSON_FOR_DIM[k]], `phase ${k} links to a lesson`);
  for (const [k] of WEAK) ok(LESSON_BY[LESSON_FOR_WEAK[k]], `weak area ${k} links to a lesson`);

  /* study next */
  const res = { fin: { discovery: 3.5, problem: 2.1, plan: 3.2, design: 1.8, evals: 2.5, exec: 3.6 }, weak: { framing: 2.0, injection: 1.5, judge: 3.5, stats: 4, constraint: null } };
  const rows = lessonsForRound(res);
  ok(rows.length === 3, 'study next lists three lessons');
  ok(rows[0].id === 'untrusted' && rows[0].v === 1.5, 'the lowest score comes first');
  ok(new Set(rows.map(r => r.id)).size === rows.length, 'no lesson twice');
  ok(!lessonsForRound({ fin: Object.fromEntries(DIMS.map(([k]) => [k, 3.5])), weak: {} }).length, 'a strong round gets no study list');

  /* progress through lessons persists */
  markRead('discovery'); ok(progressLine().startsWith('1 of'), 'reading a lesson counts');
  const right = answerCheck('discovery', LESSON_BY.discovery.check.correct); ok(right && right.ok, 'right answer is marked right');
  const wrong = answerCheck('scoping', (LESSON_BY.scoping.check.correct + 1) % LESSON_BY.scoping.check.options.length); ok(wrong && !wrong.ok, 'wrong answer is marked wrong');
  ok(answerCheck('nope', 0) === null && answerCheck('discovery', 99) === null, 'bad lesson or option is ignored');
  setGuide('offered'); reloadLearn();
  ok(LEARN.read.discovery && LEARN.check.discovery.ok && LEARN.guide === 'offered', 'lesson progress and guide state survive a reload');
  clearCheck('scoping'); reloadLearn(); ok(!LEARN.check.scoping, 'a check can be retried');

  /* more than one question a lesson, and a pass stays a pass */
  let long = 0, all = 0;
  for (const l of LESSONS) { const qs = checksOf(l.id); ok(qs.length >= 3 && new Set(qs.map(q => q.q)).size === qs.length, `${l.id}: three different check questions`);
    for (const q of qs) { all++; ok(q.options.length === 3 && q.options[q.correct] && q.why.length > 30 && !/[—–]/.test([q.q, ...q.options, q.why].join(' ')), `${l.id}: "${q.q.slice(0, 40)}" is complete`); if (q.options.every((o, k) => k === q.correct || o.length < q.options[q.correct].length)) long++; } }
  ok(long < all * 0.4, `the right answer isn't usually the longest (${long} of ${all})`);
  const miss1 = answerCheck('discovery', (checksOf('discovery')[1].correct + 1) % 3, 1);
  ok(miss1 && !miss1.ok && LEARN.check.discovery.ok && LEARN.check.discovery.q === 1, 'a miss on a later question does not take a pass away');
  ok(answerCheck('discovery', 0, 9) === null, 'an unknown question is ignored');

  /* Sam in a guided round */
  const sc = getScenario(GUIDE_SID); ok(sc, 'guided company exists');
  const R = newRound(sc, { practice: true }); R.guided = true;
  ok(coachFor(sc, newRound(sc)) === null, 'no coach outside a guided round');
  for (const scr of ['brief', 'discovery', 'framing', 'plan', 'design', 'review', 'exec', 'selfgrade', 'debrief']) {
    R.scr = scr; if (scr === 'debrief') { R.res = { verdict: 'Hire', fin: res.fin, weak: res.weak, gap: {}, af: [], flags: [] }; R.rev = 0; }
    const c = coachFor(sc, R);
    ok(c && c.title && c.say.length, `Sam has something to say on ${scr}`);
    ok(c.lessons.every(id => LESSON_BY[id]), `Sam's lesson links on ${scr} are real`);
  }

  /* a player who only follows Sam's suggestions */
  const G = newRound(sc, { practice: true }); G.guided = true; G.scr = 'discovery';
  const key = sc.facts.filter(f => ['critical', 'trap'].includes(f.kind)).map(f => f.id);
  let asked = 0, guard = 0;
  while (G.budget > 0 && guard++ < 40) {
    const s = suggestion(sc, G); if (!s) break;
    ok(s.q && s.why && s.name, `suggestion ${asked + 1} has a question and a reason`);
    G.budget--; const ref = elaborateRef(sc, G, s.q, s.who) || scriptedRef(sc, G, s.q, s.who), i = G.log.length;
    G.log.push({ i, to: s.who, q: s.q, a: refText(sc, G, ref, s.who), hits: ref.hits, kind: ref.kind });
    ref.hits.filter(h => !G.found.includes(h)).forEach(h => G.found.push(h)); asked++;
    const c = coachFor(sc, G); ok(c && c.say.length, `Sam explains answer ${asked}`);
  }
  {
    // A list of topics in one question: Sam says why nobody answered it.
    const L = newRound(sc, { practice: true }); L.guided = true; L.scr = 'discovery';
    const kws = sc.facts.map(f => (f.kw || []).find(k => k.trim().split(/\s+/).length <= 3)).filter(Boolean).slice(0, 5).map(k => k.trim());
    const q = `What about ${kws.join(', ')}?`, who = sc.cast[0].id, ref = scriptedRef(sc, L, q, who);
    ok(ref.kind === 'list', 'a list of topics is refused');
    L.log.push({ i: 0, to: who, q, a: refText(sc, L, ref, who), hits: ref.hits, kind: ref.kind });
    ok(/list of topics/i.test(lastAnswerNote(sc, L) || ''), 'Sam explains a refused topic list');
  }
  const miss = key.filter(id => !G.found.includes(id));
  ok(!miss.length, `following Sam finds every key fact (${asked} questions${miss.length ? ', missing ' + miss.join(',') : ''})`);
  ok(asked <= sc.brief.question_budget, 'within the question budget');
  ok(!G.hints.length, 'suggestions are free (no paid hints recorded)');
  ok(PRO.hist.length === 0, 'nothing written to the record');
  return n;
}
