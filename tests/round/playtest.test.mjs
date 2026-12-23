// What the playtest found in the scoring (KAN-762, 763, 768, 769, 779, 782), checked at every company without a browser.
// The parts you can only see on a screen are in playtest-ui.mjs. node tests/round/playtest.test.mjs
import fs from 'node:fs';
import { score } from '../../game/src/core/scoring.js';
import { newRound } from '../../game/src/core/round-state.js';
import { workOf, syncDesign } from '../../game/src/core/steps/work.js';
import { cleanBoard } from '../../game/src/core/steps/board.js';
import { cardReaction } from '../../game/src/core/reactions.js';
import { scriptedProbes } from '../../game/src/core/review.js';
import { measured } from '../../game/src/core/metric.js';
import { HOURS, results, total, used, overBy, unnamed, evalText } from '../../game/src/core/steps/evalset.js';
const S = JSON.parse(fs.readFileSync(new URL('../../game/src/data/scenarios.json', import.meta.url), 'utf8')).scenarios, by = id => S.find(s => s.id === id);
let fails = 0, n = 0; const ok = (c, t) => { n++; if (!c) { fails++; console.log('FAIL ' + t); } };

// 768, 769: this company's own best board with every model handed to a person or to rules. There is no model to steer or to pay for.
const plainRound = (sc, kind) => {
  const R = newRound(sc), s = sc.samples; R.found = sc.facts.map(f => f.id); R.problem = { ...s.problem }; R.plan = { ...R.plan, ...s.plan }; R.design = {}; R.exec = s.exec; R.curve = 2; R.curve2 = 2; R.replanSecs = 90;
  const w = workOf(R), b = cleanBoard(sc.steps.board); for (const x of b.nodes) if (x.who === 'model') { x.who = kind; for (const k of ['size', 'loop', 'calls', 'tin', 'tout', 'same', 'batch', 'max']) delete x[k]; }
  if (kind === 'lazy') { b.nodes = [{ id: 'a', k: 'in', t: 'Work arrives' }, { id: 'b', k: 'step', who: 'rules', t: 'Do the work', fail: '' }, { id: 'c', k: 'out', t: 'Result' }]; b.edges = [{ id: 'e', a: 'a', b: 'b', l: '' }, { id: 'g', a: 'b', b: 'c', l: '' }]; b.never = []; }
  w.board = b; w.done.design = true; syncDesign(R); R.design.evals = s.design_strong.evals; R.probeAns = ['', '']; return R;
};
const ABOUT_MODELS = /what the model can|the model can never|hidden instruction|ignore (it|them|instructions)|price sheet|tokens|untrusted|injection/i;
for (const sc of S) {
  for (const kind of ['person', 'rules']) {
    const R = plainRound(sc, kind), r = score(sc, R), rx = cardReaction(sc, R, 'design') || {}, said = [r.gap.design, typeof rx === 'string' ? rx : JSON.stringify(rx)].join(' ');
    ok(!ABOUT_MODELS.test(said), `768 ${sc.id} (${kind}): told about a model it hasn't got: ${(said.match(new RegExp('.{0,80}(' + ABOUT_MODELS.source + ').{0,60}', 'i')) || [''])[0]}`);
    ok(!(r.sub.design || []).some(([k]) => /cost/.test(k)), `769 ${sc.id} (${kind}): marked on a bill it hasn't got`); ok(r.out.design >= 3, `768 ${sc.id} (${kind}): a sound design without a model scores ${r.out.design.toFixed(2)}`);
    const q = scriptedProbes(sc, R); ok(q.length === 2 && !q.some(x => /\bmodels?\b|\bcost\b/i.test(x)), `768 ${sc.id} (${kind}): Sam asks about a model: ${q.join(' / ')}`);
  }
  const z = score(sc, plainRound(sc, 'lazy')).out.design; ok(z < 2.2, `768 ${sc.id}: leaving the model out is not a way round the work (${z.toFixed(2)})`);
}
{ // the same faults still count where there is a model
  const sc = by('hc-refill-01'), R = newRound(sc); R.found = sc.facts.map(f => f.id); R.problem = { ...sc.samples.problem }; R.plan = { ...R.plan, ...sc.samples.plan }; R.design = {}; const w = workOf(R); w.board = cleanBoard(sc.steps.board); w.board.never = []; w.done.design = true; syncDesign(R);
  ok((score(sc, R).sub.design || []).some(([k]) => /cost/.test(k)), '769 a design with a model still answers for its bill');
}

// 779: "in 4 weeks" is when, not how much.
const same = (a, b) => { const x = measured(a), y = measured(b); return !!x && !!y && x.u === y.u; };
for (const [a, b] of [['10 minutes', '5 minutes by week 4'], ['10 min', '5 min in 4 weeks'], ['6 days', '2 days within 3 months'], ['40%', '20% by week 6']]) ok(same(a, b), `779 "${a}" and "${b}" are measured the same way`);
for (const [a, b] of [['10 minutes', '20% by week 6'], ['3 days', '12 a day']]) ok(!same(a, b), `779 "${a}" and "${b}" are not`);

// 762, 763, 782
const E = (sl, more = {}) => ({ from: 'two pharmacists', slices: sl.map(([t, n]) => ({ t, n })), grader: 'people', check: 0, checkWho: '', bar: { pct: 90, t: 'the right label' }, read: 'low', reps: 1, after: '', why: '', ...more });
for (const sc of S) {
  const R = { started: 7 }, W = sc.steps.results.weak, miss = sc.steps.results.miss;
  const big = E([[W.t, 200], ['Ordinary ones', 200]], { grader: 'model', check: 200 }); ok(overBy(big) === 10 && results(sc, R, big) === null, `762 ${sc.id}: nothing runs past the ${HOURS} hours`);
  const blank = E([['', 200], [W.t, 60]]); ok(total(blank) === 60 && used(blank) === 3 && unnamed(blank) && !/200/.test(evalText(blank)) && results(sc, R, blank).rows.length === 1, `763 ${sc.id}: cases with no name are nowhere`);
  const own = results(sc, R, E([[W.t, 120]])).rows[0], easy = results(sc, R, E([['Ordinary ones, nothing special', 120]])).rows[0];
  ok(own.miss === miss, `782 ${sc.id}: the hard pile says what went wrong in it (${own.ok} of 120)`); ok(!easy.miss, `782 ${sc.id}: the easy pile doesn't`);
}
{ // piles that hold something else get their counts and no made-up reason
  const sc = by('hc-refill-01'), row = t => results(sc, { started: 7 }, E([[t, 120]])).rows[0];
  for (const t of ['Mixed billing and scheduling messages', 'Two things at once: a bill and an appointment', 'Admin only, no symptoms', 'Appointment changes without any refill']) ok(!row(t).miss, `782 "${t}" doesn't get the refill pile's reason`);
  for (const t of ['Refill requests with a symptom inside', 'Urgent symptoms hidden in a billing question', 'Refills']) ok(row(t).miss, `782 "${t}" does`);
}
console.log(fails ? `FAIL playtest: ${fails} of ${n}` : `ok   playtest: ${n} checks`); process.exit(fails ? 1 : 0);
