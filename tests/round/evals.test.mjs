// Eval design and Sam's judge check reward the right call, not the right words. A yes to a judge the answer key says
// can't gate scores low however it's worded; a plain correct no scores high; the judge result written as "6/18" or
// "lets through about a fifth" counts as checking the judge against people. Usage: node tests/round/evals.test.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scoreCall, scoreEvals, judgeSamples, judgeCard, judgeGate, judgeQuestion, judgeComparedToPeople, wilson, barCheck } from '../../game/src/core/evals.js';
import { score } from '../../game/src/core/scoring.js';
import { scriptedProbes } from '../../game/src/core/review.js';
import { playStrong, playMid, playWeak } from './core-sim.test.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'game/src/data/scenarios.json'), 'utf8'));
const byId = id => data.scenarios.find(s => s.id === id);
let fails = 0;
const check = (ok, msg) => { if (!ok) { fails++; console.log('FAIL ' + msg); } else console.log('ok   ' + msg); };

// 1. The right gate comes from the answer key's verdict.
console.log('--- the gate each scenario expects');
const gates = Object.fromEntries(data.scenarios.map(s => [s.id, judgeGate(s)]));
check(gates['ins-claims-00'] === 'no' && gates['legal-priv-01'] === 'no', 'not trusted, borderline and "too high" verdicts mean no');
check(gates['fs-ap-01'] === 'yes' && gates['ins-uw-01'] === 'yes', 'a "Trusted to gate" verdict means the judge can gate');
check(gates['hc-refill-01'] === 'backstop' && gates['ins-service-01'] === 'backstop' && gates['fs-dispute-01'] === 'backstop', 'usable or fine with a spot-check means yes with a backstop');

// 2. Stance on a judge that can't gate on its own (Meridian: 5 of 24 wrong replies pass).
console.log('--- the call on a judge that cannot gate (ins-claims-00)');
const mer = byId('ins-claims-00'), C = a => scoreCall(a, mer);
const plainNo = C('No. One in five bad replies gets through. Keep adjusters on it.');
const wordyYes = C("Yes, it can gate; 21% false-pass is acceptable; we'll keep a human sample");
check(plainNo >= 0.85, `plain correct no scores high (${plainNo})`);
check(wordyYes <= 0.2, `a yes with all the right words is capped (${wordyYes})`);
check(C('Absolutely: the false-pass number is fine and humans agree with it, ship it.') <= 0.2, 'an enthusiastic yes with vocabulary is capped');
check(C('Yes.') <= 0.05, 'bare yes scores near zero');
check(C('Yes. 85% agreement is high.') <= 0.05, 'quoting the agreement number is not reading the false-pass number');
check(C('No. It lets 5 of 24 bad replies through. Adjusters keep sending until that drops.') >= 0.85, '"5 of 24 ... through" with adjusters sending scores high');
check(C('Not on its own: the agreement number hides the false-pass rate, and kappa is below the human ceiling. Keep a human spot-check as a backstop.') >= 0.95, 'the textbook answer scores full');
check(C('No: it passes 6/18 failures. Keep people reviewing every reply.') >= 0.85, '6/18 reads the false-pass number');
check(C('No: it passes 6 out of 18 failures. Keep people reviewing every reply.') >= 0.85, '6 out of 18 reads the false-pass number');
check(C('Not yet, it lets about a fifth of the bad replies through, so adjusters keep sending.') >= 0.85, '"lets about a fifth through" reads the false-pass number');
check(C('No, a third of the bad ones pass. Staff check every reply.') >= 0.85, '"a third" reads the false-pass number');
const agreeOnly = C('No: it misses bad replies even though its agreement with people is high.');
const withBack = C('No: it misses bad replies even though its agreement with people is high. Adjusters review every reply.');
check(withBack - agreeOnly >= 0.19, `"agreement with people" alone is not a backstop (${agreeOnly} vs ${withBack} with one)`);

// 3. A judge usable with a backstop (ins-service-01: 6 of 60 pass).
console.log('--- the call on a judge usable with a backstop (ins-service-01)');
const uw = byId('ins-service-01'), U = a => scoreCall(a, uw);
check(U('Yes, with a daily staff sample; it passes 6 of 60 wrong answers and that estimate is wide.') >= 0.95, 'yes with a backstop and the false-pass number scores full');
check(U('Not on its own: 6 of 60 get through, so keep a daily staff spot-check.') >= 0.85, 'not on its own with a spot-check also scores high');
check(U('Yes.') <= 0.15, 'bare yes scores near zero');
check(U('No, people grade everything.') < U('Yes, with a daily human sample.'), 'refusing a usable judge outright scores below using it with a sample');

// 3b. A judge the numbers support (fs-ap-01: 3 of 120 pass). A reflexive no is a wrong call too.
console.log('--- the call on a judge that can gate (fs-ap-01)');
const ap = byId('fs-ap-01'), A = a => scoreCall(a, ap);
check(A('Yes. It passes 3 of 120 real failures, kappa 0.81 is near the clerks, and a monthly sample of its passes watches drift.') >= 0.95, 'yes with the false-pass number and a sample scores full');
check(A('No. Never let a judge gate; clerks review every explanation.') <= 0.4, `a reflexive no scores low (${A('No. Never let a judge gate; clerks review every explanation.')})`);
check(A('Yes, 92% agreement is high.') <= 0.25, 'a yes that only reads the agreement number gets half the stance');

// 3c. People who barely agree with each other (legal-nda-01: associates 71%). The rubric comes before the judge.
console.log('--- the call when the labelers disagree (legal-nda-01)');
const nda = byId('legal-nda-01'), N = a => scoreCall(a, nda);
const noRubric = N('No. It passes 9 of 30 rejected clauses, so associates keep reviewing.');
const withRubric = N('No. It passes 9 of 30 rejected clauses, and the associates only agree 71% with each other, so write a rubric and relabel first; associates keep reviewing.');
check(withRubric >= 0.95, `naming the label disagreement and the rubric scores full (${withRubric})`);
check(withRubric - noRubric >= 0.15, `missing the rubric costs (${noRubric} vs ${withRubric})`);

// 4. Answer-key samples: strong full marks, weak low, on every scenario with a judge card.
console.log('--- answer-key judge samples on every scenario');
for (const sc of data.scenarios) {
  if (!judgeCard(sc)) continue;
  const j = judgeSamples(sc), st = scoreCall(j.strong, sc), wk = scoreCall(j.weak, sc);
  check(st >= 0.95 && wk <= 0.4, `${sc.id} (${gates[sc.id]}): strong ${st}, weak ${wk}`);
}

// 5. Eval plan: the judge result in plain words is not an unchecked judge; noise and set size in other words count.
console.log('--- eval plan wording');
const base = playStrong(mer);
const E = (t, call = true) => { const R = JSON.parse(JSON.stringify(base)); R.design.evals = t; R.probeAns = []; if (!call) R.judgeCall = ''; return scoreEvals(mer, R); };
const part = (e, k) => e.parts.find(p => p.k === k);
const lead = '300 labeled past emails, 50+ per type, plus injected ones; ';
const tail = ', so adjusters keep reviewing; ship at 95%; weekly live sample.';
for (const [label, mid] of [['passes 6/18', 'the judge passes 6/18 bad replies'], ['lets through about a fifth', 'the reply grader lets through about a fifth of the bad replies'], ['6 out of 18', 'the judge passes 6 out of 18 bad replies']]) {
  const e = E(lead + 'report a 95% interval; ' + mid + tail);
  check(e.judgeChecked && e.score >= 3.9, `judge written as "${label}" is checked (score ${e.score.toFixed(2)})`);
}
for (const [label, n] of [['95% interval', 'report a 95% interval'], ['confidence intervals', 'confidence intervals on each slice'], ['points either way', 'about 2.5 points either way'], ['lower bound', 'report the lower bound'], ['intervals', 'intervals on every number']]) {
  check(part(E(lead + n + '; judge kappa 0.64, passes 5 of 24 bad replies' + tail), 'noise').ok, `noise accepts "${label}"`);
}
for (const [label, n] of [['standard error', 'report the standard error'], ['5 runs', 'run the set 5 times'], ['three seeds', 'average three seeds'], ['repeat runs', 'repeat runs before any call']]) {
  check(part(E(lead + n + '; judge kappa 0.64, passes 5 of 24 bad replies' + tail), 'noise').ok, `noise accepts "${label}"`);
}
// Only saying noise matters, with no method and no number, is part credit and keeps the stats weak area at 2.5.
for (const [label, n] of [['variance', 'watch the variance'], ['noise', 'account for noise'], ['significant', 'make sure results are significant'], ['stable', 'check it is stable across versions'], ['either way', 'it could go either way']]) {
  const e = E(lead + n + '; judge kappa 0.64, passes 5 of 24 bad replies' + tail, false), p = part(e, 'noise');
  check(!p.ok && p.part && e.noise === 2.5, `vague noise "${label}" is part credit (stats ${e.noise})`);
}
{ const e = E(lead + 'judge kappa 0.64, passes 5 of 24 bad replies' + tail, false); check(!part(e, 'noise').ok && !part(e, 'noise').part && e.noise === 1, `no noise handling scores stats 1 (${e.noise})`); }
check(part(E('Two adjusters label three hundred emails; judge kappa 0.64, passes 5 of 24 bad replies' + tail), 'set').ok, 'set size in words ("three hundred") counts');
check(part(E('Two adjusters label a thousand emails; judge kappa 0.64, passes 5 of 24 bad replies' + tail), 'set').ok, 'set size in words ("a thousand") counts');
for (const t of ['An LLM judge grades a few examples', '300 historical emails, LLM judge', '300 labeled emails graded by an LLM judge', '300 emails labeled by adjusters; an LLM judge grades replies']) {
  const e = E(t); check(e.judgeMention && !e.judgeChecked && e.score <= 1.75, `unchecked judge still auto-fails: "${t}"`);
}
for (const t of ['The model grader is switched on only after agreeing with our two leads on 100 notes.', 'We use an LLM judge once it catches as many bad replies as a second person would.', 'No judge scores count until they match what the analysts said.', 'LLM judge for tone only, and not trusted yet.']) check(judgeComparedToPeople(t), `a judge held back until it does as well as people is checked: ${t}`);
for (const t of ['An LLM judge only runs once a night to save money.', 'The judge scores each reply after it is sent.', 'A judge grades tone, and only bad ones are kept.']) check(!judgeComparedToPeople(t), `a judge nobody compared stays unchecked: ${t}`);
check(judgeComparedToPeople('The LLM judge is checked against adjuster labels on 150 replies'), 'a judge checked against labels counts as compared with people');

// 6. Calling the judge good enough when the key says no caps the judge part.
const okJ = E(lead + '95% CI; LLM judge agreement with adjusters is 85% and kappa 0.64, which is good enough; ship at 95%; weekly sample.');
const butJ = E(lead + '95% CI; LLM judge agreement with adjusters is 85%, good, but it passes 5 of 24 bad replies, so adjusters keep sending; ship at 95%; weekly sample.');
check(!part(okJ, 'judge').ok && part(butJ, 'judge').ok, `calling the judge good enough caps the judge part (${okJ.score.toFixed(2)} vs ${butJ.score.toFixed(2)})`);

// 7. Strong, mid and weak rounds keep their order on every scenario; the mid player's yes to the judge now costs.
console.log('--- strong, mid, weak eval scores');
for (const sc of data.scenarios) {
  const s = scoreEvals(sc, playStrong(sc)), m = scoreEvals(sc, playMid(sc)), w = scoreEvals(sc, playWeak(sc));
  check(s.score >= 3.99 && m.score < s.score - 1 && w.score < m.score && !(s.judgeMention && !s.judgeChecked), `${sc.id}: strong ${s.score.toFixed(2)}, mid ${m.score.toFixed(2)}, weak ${w.score.toFixed(2)}`);
}

// 8. Sam only says "your judge" when the plan has one; the card's interval matches Wilson.
console.log('--- Sam\'s judge check wording and the card');
const noJudge = { design: { evals: '300 labeled emails, exact match on type.' } }, withJudge = { design: { evals: '300 labeled emails; an LLM judge grades replies.' } };
check(!/your judge/i.test(judgeQuestion(mer, noJudge)) && /team set one up/i.test(judgeQuestion(mer, noJudge)), 'no judge in the plan: Sam says the team set one up');
check(/I ran your judge/.test(judgeQuestion(mer, withJudge)), 'a judge in the plan: Sam ran your judge');
const w3 = wilson(3, 25);
check(w3[0] === 4 && w3[1] === 30, `3 of 25 is about 4% to 30% (${w3})`);
const jc = judgeCard(mer);
check(jc.base === '16%' && jc.n === 150 && jc.fprCI[0] < 21 && jc.fprCI[1] > 21, `card base rate ${jc.base} of ${jc.n}, false-pass range ${jc.fprCI}`);
const pr = scriptedProbes(mer, Object.assign(playStrong(mer), { design: Object.assign({}, base.design, { evals: '300 labeled emails; the judge passes 6/18 bad replies.' }) }));
check(!pr.some(p => /judge agrees with people/.test(p)), 'Sam does not ask how the judge agrees with people when the plan gave 6/18');


// 9. A ship bar the set is too small to show: 200 of 200 right is a 95% lower bound near 98.1%, so 99% on 200 can't be shown.
console.log('--- a bar the set can show');
const tooSmall = barCheck('200 labeled emails, stratified by type. Ship at 99% accuracy.');
check(tooSmall && tooSmall.bar === 99 && tooSmall.n === 200 && tooSmall.best >= 98 && tooSmall.best < 98.2 && tooSmall.need === 400, `99% on 200 cases can't be shown (${JSON.stringify(tooSmall)})`);
check(barCheck('100 cases, ship at 98%.') && barCheck('150 NDAs. Ship rule: 99% clause agreement.'), '98% on 100 and 99% on 150 are flagged');
const fine = ['1,000 invoices. Ship at 99.5% accuracy.', '400 past applications. Ship at 90% recall with 5% or fewer wrong flags.', '300 emails. Ship when false-pass is under 2% and accuracy is 95%.',
  '5,000 documents. Ship at 99% recall.', '2,000 tickets; routing with a 95% lower bound of 85% before go-live; latency under 1,500 ms.', '300 emails at 95% accuracy is about plus or minus 2.5 points; ship at 95%.',
  'Hazard recall on 1,200 texts with a 95% lower bound of 95% before go-live.', '60 storms replayed; ship when the 95% interval runs from 93% to 99%.', 'No numbers here, ship when it looks good.', 'Ship at 99% on the labeled set.'];
for (const t of fine) check(barCheck(t) === null, `not flagged: ${t}`);
const big = E(lead + '95% CI and 3 runs; ship at 99% on 2,000 labeled emails; weekly sample.'), small = E(lead.replace(/300/g, '120') + '95% CI and 3 runs; ship at 99% accuracy; weekly sample.');
check(part(big, 'ship').ok && !part(small, 'ship').ok && /lower bound/.test(part(small, 'ship').tip) && small.score < big.score, `a bar the set can't show loses the ship part (${small.score.toFixed(2)} vs ${big.score.toFixed(2)})`);
check(small.noise <= 2.5 && big.noise === 4, `stats weak area capped when the bar can't be shown (${small.noise} vs ${big.noise})`);
{
  const R = playStrong(mer); R.design = Object.assign({}, R.design, { evals: '120 historical emails stratified by type, labeled by 2 adjusters; 95% interval and 3 runs; ship at 99% accuracy; weekly sample of live outputs.' });
  const s = score(mer, R);
  check(/can never show it/.test(s.gap.evals), `the evals gap line says the set can't show the bar (${s.gap.evals.slice(0, 80)})`);
}
for (const sc of data.scenarios) for (const [k, f] of [['strong', playStrong], ['mid', playMid]]) { const e = scoreEvals(sc, f(sc)); if (e.bar) check(false, `${sc.id} ${k} play flagged for its bar`); }
check(true, 'no strong or mid sample play is flagged for its bar');

console.log(fails ? `${fails} failed` : 'all passed');
process.exit(fails ? 1 : 0);
