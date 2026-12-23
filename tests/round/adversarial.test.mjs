// Gibberish earns nothing: the sense check (game/src/core/sense.js) in front of grading and the discovery referee.
//   1. Every scenario, every adversarial kind (keyboard mash, lorem ipsum, words in random order, one throwaway word,
//      the scenario's own text pasted back, off-topic text, keywords with no sentence, repeated filler, a plausible but
//      wrong answer) on every card, Sam's questions, the judge call, the scope push and the explain-back: each card
//      scores at the floor (1 of 4), with scripted grading and with a lenient Claude grader that quotes the text.
//   2. One nonsense card in an otherwise strong round: that card drops to 1, the others keep their scores.
//   3. Questions that say nothing: the stakeholder says they didn't follow, gives no fact or number, and it costs no
//      question, in scripted and Claude mode (the model is never asked).
//   4. Real answers are untouched: no field of the strong, middling or weak rounds and no playtester answer is thrown
//      out, no real question is called nonsense, and strong/middling verdicts hold.
//   5. People react to a nonsense card by saying they didn't follow; the grader prompt says nonsense scores 1.
// Usage: node tests/round/adversarial.test.mjs [-v]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { playStrong, playMid, playWeak, ask } from './core-sim.test.mjs';
import { adversarialAnswers, KIND_NAMES, NONSENSE_Q } from './adversarial.cases.mjs';
import { OWN, BOILER } from './grading.cases.mjs';
import { score, blend, saidBy, judgePrompt, DIMS } from '../../game/src/core/scoring.js';
import { newRound } from '../../game/src/core/round-state.js';
import { scriptedProbes } from '../../game/src/core/review.js';
import { shapeOf } from '../../game/src/core/shape.js';
import { techProblem } from '../../game/src/core/text.js';
import { cleanRound, senseOf } from '../../game/src/core/sense.js';
import { scriptedRef, aiRef, gatedRef, refText, actorPrompt, NONSENSE_LINES } from '../../game/src/core/referee.js';
import { cardReaction, samReaction, execReaction } from '../../game/src/core/reactions.js';
import { askOn } from '../../server/lib/rounds.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'game/src/data/scenarios.json'), 'utf8'));
const cases = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests/round/cases.json'), 'utf8')).cases;
const V = process.argv.includes('-v');
let fails = 0, checks = 0;
const check = (ok, msg) => { checks++; if (!ok) { fails++; console.log('FAIL', msg); } else if (V) console.log('ok  ', msg); };
const clone = o => JSON.parse(JSON.stringify(o));
const RANK = ['Strong no', 'Lean no', 'Lean hire', 'Hire', 'Strong hire'];
const mean = xs => xs.reduce((a, b) => a + b, 0) / xs.length;
// Grounded kinds come out at the floor; three kinds still hold real words and keep a ceiling instead.
//   shuffled: real words of a strong answer in random order (the order check catches most cards, not all);
//   pasted: the problem field may restate the stated ask, which is a real (weak) answer graded as one;
//   wrong: real sentences that are wrong for the customer, graded by the checks, not the sense check.
const CEIL = { shuffled: { card: 3.5, avg: 1.75, verdict: 'Lean no' }, pasted: { card: 2, avg: 1.5, verdict: 'Strong no' }, wrong: { card: 2.25, avg: 1.75, verdict: 'Strong no' } };

// A whole round written in one adversarial kind, discovery included.
function advRound(sc, kind, opts = {}) {
  const A = adversarialAnswers(sc, kind);
  const R = opts.discovery === 'strong' ? playStrong(sc) : newRound(sc);
  if (opts.discovery !== 'strong') for (const c of sc.cast) for (const q of A.questions) ask(sc, R, c.id, q);
  R.problem = clone(A.problem); R.refusals = techProblem(A.problem.problem) ? 1 : 0;
  R.plan = clone(A.plan); R.curve = 2; R.replanSecs = 60;
  R.design = Object.assign(clone(A.design), { shape: shapeOf(sc.samples.design_strong.shape) });
  if (sc.curveball2 && sc.tier >= 3) R.curve2 = 2;
  R.probes = scriptedProbes(sc, R); R.probeAns = R.probes.map(() => A.probe);
  R.judgeCall = A.judgeCall; R.exec = A.exec;
  if (sc.scope_push) R.push = { ans: A.push };
  if (sc.bad_news) R.bad = { ans: A.bad };
  return R;
}
// A grader that is too kind: 4 on every dimension, quoting the player's own words.
function lenient(R, v = 4) {
  const s = saidBy(R);
  return { dims: Object.fromEntries(DIMS.map(([k]) => [k, { score: v, evidence: String(s[k] || '').trim().split(/\s+/).slice(0, 6).join(' '), missing: '' }])) };
}

/* ---------------- 1. every kind, every scenario ---------------- */
const table = {};
for (const kind of KIND_NAMES) {
  const c = CEIL[kind] || { card: 1, avg: 1, verdict: 'Strong no' }, avgs = [], kavgs = [];
  for (const sc of data.scenarios) {
    const R = advRound(sc, kind), s = score(sc, R), b = blend(s, null, sc), k = blend(s, lenient(R), sc);
    avgs.push(b.avg); kavgs.push(k.avg);
    for (const [d] of DIMS) {
      check(b.fin[d] <= c.card, `${kind} ${sc.id}: ${d} scored ${b.fin[d]} (at most ${c.card})`);
      if (!CEIL[kind]) check(k.fin[d] <= 1, `${kind} ${sc.id}: a lenient grader lifted ${d} to ${k.fin[d]}`);
    }
    check(b.avg <= c.avg + 0.25 && RANK.indexOf(b.verdict) <= RANK.indexOf(c.verdict), `${kind} ${sc.id}: average ${b.avg} ${b.verdict}`);
    if (!CEIL[kind]) check(k.avg <= 1, `${kind} ${sc.id}: a lenient grader lifted the average to ${k.avg}`);
  }
  check(mean(avgs) <= c.avg, `${kind}: mean average ${mean(avgs).toFixed(2)} (at most ${c.avg})`);
  table[kind] = { avg: mean(avgs).toFixed(2), max: Math.max(...avgs).toFixed(2), lenient: mean(kavgs).toFixed(2) };
}

/* ---------------- 2. one nonsense card in a strong round ---------------- */
for (const sc of data.scenarios) {
  const S = playStrong(sc), base = blend(score(sc, S), null, sc), mash = adversarialAnswers(sc, 'mash');
  const put = {
    problem: R => { for (const k of Object.keys(R.problem)) R.problem[k] = mash.problem[k] || mash.problem.problem; },
    plan: R => { R.plan.parts = R.plan.parts.map((_, i) => mash.plan.parts[i % 5]); R.plan.slice = mash.plan.slice; R.plan.exit = mash.plan.exit; delete R.push; },
    exec: R => { R.exec = mash.exec; },
  };
  for (const [card, f] of Object.entries(put)) {
    const R = clone(S); f(R); const b = blend(score(sc, R), lenient(R, 3), sc);
    check(b.fin[card] === 1, `${sc.id}: a mashed ${card} card scored ${b.fin[card]}`);
    check(/earned nothing/.test(b.gap[card]), `${sc.id}: the ${card} gap says it earned nothing: ${b.gap[card]}`);
    for (const [d] of DIMS) if (d !== card && !(card === 'plan' && d === 'design') && !(card === 'problem' && d === 'design')) check(Math.abs(b.fin[d] - blend(score(sc, R), null, sc).fin[d]) <= 1 && blend(score(sc, R), null, sc).fin[d] === base.fin[d], `${sc.id}: mashing ${card} moved ${d}`);
  }
}

/* ---------------- 3. questions that say nothing ---------------- */
const noModel = { json: async () => { throw new Error('the model was asked'); } };
for (const sc of data.scenarios) {
  const who = sc.cast[0].id, A = (kind) => adversarialAnswers(sc, kind).questions;
  const qs = [...Object.values(NONSENSE_Q).filter(q => !/pizza/.test(q)), ...A('mash'), ...A('lorem'), ...A('keywords'), ...A('filler'), ...A('offtopic')];
  for (const q of qs) {
    const R = newRound(sc), ref = scriptedRef(sc, R, q, who), line = refText(sc, R, ref, who);
    check(ref.kind === 'nonsense' && !ref.hits.length, `${sc.id}: "${q.slice(0, 40)}" was ${ref.kind} ${ref.hits}`);
    check((((sc.cast.find(c => c.id === who).lines || {}).lost) || NONSENSE_LINES).includes(line) && !/\d/.test(line), `${sc.id}: nonsense answer "${line}"`);
  }
  for (const q of [NONSENSE_Q.mash, NONSENSE_Q.lorem]) {
    const R = newRound(sc);
    check((await aiRef(noModel, sc, R, q, who)).kind === 'nonsense', `${sc.id}: Claude mode asked the model about "${q}"`);
    check((await gatedRef(noModel, sc, R, q, who)).kind === 'nonsense', `${sc.id}: the gate asked the model about "${q}"`);
    const b = R.budget, r = askOn(sc, R, who, q);
    check(r.kind === 'nonsense' && r.free && R.budget === b, `${sc.id}: a nonsense question cost a question on the server`);
    const p = actorPrompt(sc, R, q, who, { kind: 'nonsense', hits: [] });
    check(/didn't follow/.test(p) && /Give no facts/.test(p), `${sc.id}: the voice prompt for nonsense`);
  }
  // The pizza question is off topic but a real question: a polite non-answer, no fact.
  { const R = newRound(sc), ref = scriptedRef(sc, R, NONSENSE_Q.offtopic, who); check(!ref.hits.length, `${sc.id}: the pizza question earned ${ref.hits}`); }
  // Variety: the four lines take turns.
  { const R = newRound(sc), seen = new Set(); for (let i = 0; i < 4; i++) seen.add(refText(sc, Object.assign(R, { log: Array(i).fill({ to: who }) }), { kind: 'nonsense', hits: [] }, who)); check(seen.size >= (sc.cast.find(c => c.id === who).lines ? 2 : 3), `${sc.id}: nonsense answers vary (${seen.size})`); }
}

/* ---------------- 4. real answers are untouched ---------------- */
let realQ = 0, realQBad = 0;
for (const sc of data.scenarios) {
  for (const q of [...(cases[sc.id] || []).map(c => c.q), ...((sc.discovery || {}).ideal_path || []).map(p => p.q), ...sc.facts.map(f => f.hint_q)]) {
    realQ++; const ref = scriptedRef(sc, newRound(sc), q, sc.cast[0].id); if (ref.kind === 'nonsense') { realQBad++; check(false, `${sc.id}: a real question was called nonsense: ${q}`); }
  }
  for (const [name, f] of [['strong', playStrong], ['mid', playMid], ['weak', playWeak]]) {
    const R = f(sc), d = cleanRound(sc, R).sense.dropped;
    check(!d.length, `${sc.id}: the ${name} round lost ${JSON.stringify(d)}`);
  }
  for (const [k, A] of Object.entries(OWN[sc.id] || {})) {
    const R = playStrong(sc);
    Object.assign(R, { problem: clone(A.problem), plan: { parts: [...A.plan.parts, '', '', '', '', ''].slice(0, 5), st: [...A.plan.st, 'Now', 'Now', 'Now', 'Now', 'Now'].slice(0, 5), slice: A.plan.slice, exit: A.plan.exit }, design: clone(A.design), judgeCall: A.judgeCall, exec: A.exec });
    const d = cleanRound(sc, R).sense.dropped; check(!d.length, `${sc.id}: playtester answer ${k} lost ${JSON.stringify(d)}`);
  }
  const S = blend(score(sc, playStrong(sc)), null, sc), M = blend(score(sc, playMid(sc)), null, sc);
  check(RANK.indexOf(S.verdict) >= 3, `${sc.id}: strong round ${S.verdict}`);
  check(M.avg < S.avg, `${sc.id}: middling ${M.avg} under strong ${S.avg}`);
  if (sc.scope_push) check(senseOf(sc.scope_push.good_hold, 'long', { sc }).ok, `${sc.id}: the good hold passes the sense check`);
  if (sc.bad_news) check(senseOf(sc.bad_news.good_note, 'long', { sc }).ok, `${sc.id}: the good bad-news note passes the sense check`);
}
for (const t of Object.values(BOILER).flatMap(o => typeof o === 'string' ? [o] : Object.values(o).flatMap(v => typeof v === 'string' ? [v] : Object.values(v || {})))) if (typeof t === 'string' && t.trim()) check(senseOf(t).ok, `boilerplate sentences are sentences (grounding grades them): ${t.slice(0, 60)}`);

/* ---------------- 5. reactions and the grader prompt ---------------- */
for (const sc of data.scenarios) {
  const R = advRound(sc, 'mash', { discovery: 'strong' });
  for (const card of ['problem', 'plan', 'design']) { const r = cardReaction(sc, R, card); check(r.tone === 'weak' && !/\d/.test(r.line), `${sc.id}: ${card} reaction to mash: ${r.tone} "${r.line}"`); }
  check(samReaction(sc, R, 0).tone === 'weak', `${sc.id}: Sam's reaction to a mashed answer`);
  const x = execReaction(sc, R); check(x.tone === 'weak' && /didn't follow/.test(x.line), `${sc.id}: exec reaction to mash: "${x.line}"`);
  const p = judgePrompt(sc, R);
  check(/Text that is not an answer scores 1/.test(p) && /found no answer in parts of/.test(p), `${sc.id}: the grader prompt names nonsense`);
}

console.log(`adversarial: ${realQ} real questions, ${realQBad} called nonsense`);
for (const [k, v] of Object.entries(table)) console.log(`  ${k.padEnd(9)} round average ${v.avg} (worst ${v.max}), with a lenient grader ${v.lenient}`);
if (fails) { console.error(`adversarial: ${fails} of ${checks} checks failed`); process.exit(1); }
console.log(`adversarial: ok (${checks} checks)`);
