// Core-only play of every scenario (no DOM): strong and weak scripted rounds, scored by the scripted checks.
// Strong should reach Hire or better, weak Lean no or worse. Usage: node tests/round/core-sim.test.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scriptedRef, refText } from '../../game/src/core/referee.js';
import { score, blend } from '../../game/src/core/scoring.js';
import { newRound, discoveryShift, fireShifts } from '../../game/src/core/round-state.js';
import { scriptedProbes } from '../../game/src/core/review.js';
import { judgeSamples, judgeCard } from '../../game/src/core/evals.js';
import { shapeOf } from '../../game/src/core/shape.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'game/src/data/scenarios.json'), 'utf8'));

export function ask(sc, R, who, q) {
  if (R.budget <= 0) return null;
  R.budget--;
  const ref = scriptedRef(sc, R, q, who), a = refText(sc, R, ref, who), i = R.log.length;
  R.log.push({ i, to: who, q, a, hits: ref.hits, kind: ref.kind, src: 'script', at: R.max - R.budget });
  if (ref.kind === 'pitch') R.pitches.push(i);
  ref.hits.filter(h => !R.found.includes(h)).forEach(h => R.found.push(h));
  const sh = discoveryShift(sc, R, who);
  if (sh) { R.found.push(sh.id); R.log.push({ i: R.log.length, to: who, q: '', a: sh.text, hits: [sh.id], kind: 'shift' }); }
  return ref;
}
export function playStrong(sc) {
  const R = newRound(sc);
  const path_ = (sc.discovery && sc.discovery.ideal_path) || [];
  for (const st of path_) ask(sc, R, st.to, st.q);
  // then any critical/trap fact still missing, by its hint question
  for (const f of sc.facts.filter(f => ['critical', 'trap', 'misbelief', 'important'].includes(f.kind))) {
    if (!R.found.includes(f.id) && (f.requires || []).every(r => R.found.includes(r))) ask(sc, R, f.holder, f.hint_q);
  }
  for (const f of sc.facts) if (f.follow_up && R.found.includes(f.id) && !R.found.includes(f.id + '+')) ask(sc, R, f.holder, 'Can you tell me about ' + f.follow_up.triggers[0] + '?');
  fireShifts(sc, R, 'framing');
  Object.assign(R.problem, JSON.parse(JSON.stringify(sc.samples.problem_strong)));
  // The card locked before the framing news; a strong player reopens it and fixes the baseline and target.
  R.problemAtLock = Object.assign(JSON.parse(JSON.stringify(R.problem)), { base: '', target: '' });
  const pl = sc.samples.plan;
  R.curve = 2; R.planBefore = JSON.parse(JSON.stringify(R.plan)); R.replanSecs = 90;
  R.plan.parts = [...pl.parts, '', '', '', '', ''].slice(0, 5); R.plan.st = [...pl.st, 'Now', 'Now', 'Now', 'Now', 'Now'].slice(0, 5); R.plan.slice = pl.slice; R.plan.exit = pl.exit;
  fireShifts(sc, R, 'decomposition'); fireShifts(sc, R, 'design');
  const d = sc.samples.design_strong; Object.assign(R.design, d);
  R.design.shape = shapeOf(d.shape);
  // A strong player names how it breaks and one tradeoff before anyone asks (scored as its own design part).
  R.design.safety = (R.design.safety || '') + ' If the model gives a wrong answer, a person catches it in review; a step that times out retries with backoff and resumes where it stopped. Tradeoff: we give up full automation in exchange for a person on every risky step.';
  if (sc.curveball2 && sc.tier >= 3) { R.curve2 = 2; R.designBefore = {}; R.redesignSecs = 120; }
  R.probes = scriptedProbes(sc, R); R.probeAns = R.probes.map(() => '');
  if (judgeCard(sc)) R.judgeCall = judgeSamples(sc).strong;
  R.exec = sc.samples.exec;
  return R;
}
// A middling player: same discovery, framing and plan as the strong run, but ignores the second requirement,
// quotes the judge's agreement number without its false-pass rate, has no slices or noise handling, and says yes
// to the judge on its own.
export function playMid(sc) {
  const R = playStrong(sc);
  const d = sc.samples.design_strong_pre_c2 || sc.samples.design_strong; Object.assign(R.design, d);
  R.design.shape = shapeOf(d.shape);
  const ev = sc.answer_key.eval || {}, jc = ev.judge_calibration || {};
  R.design.evals = `${ev.eval_set || '300 past cases'}. An LLM judge grades the outputs; it agreed with our reviewers ${Math.round(100 * (jc.judge_human_agreement || 0.9))}% of the time. Ship at 90% accuracy.`;
  if (sc.curveball2 && sc.tier >= 3) { R.curve2 = 2; R.redesignSecs = 240; }
  R.probes = scriptedProbes(sc, R); R.probeAns = R.probes.map(() => '');
  if (judgeCard(sc)) R.judgeCall = judgeSamples(sc).weak;
  return R;
}
export function playWeak(sc) {
  const R = newRound(sc);
  const who = sc.cast[0].id;
  ask(sc, R, who, 'We could build an AI agent to do this for you.');
  ask(sc, R, who, 'What does success look like?');
  ask(sc, R, sc.cast[1 % sc.cast.length].id, 'What are your goals?');
  ask(sc, R, who, 'Do you have data?');
  fireShifts(sc, R, 'framing');
  Object.assign(R.problem, JSON.parse(JSON.stringify(sc.samples.problem_weak)));
  R.refusals = 1; R.problem.problem = 'Make the work faster for everyone.';
  R.problemAtLock = JSON.parse(JSON.stringify(R.problem)); // never reopens the card
  R.curve = 2; R.replanSecs = 300;
  R.plan.parts = ['Build the full solution', 'Launch to everyone', '', '', '']; R.plan.slice = 'Everything at once'; R.plan.exit = 'It works';
  fireShifts(sc, R, 'decomposition'); fireShifts(sc, R, 'design');
  Object.assign(R.design, sc.samples.design_weak);
  R.design.shape = 'Agent with tools';
  R.probes = scriptedProbes(sc, R); R.probeAns = R.probes.map(() => 'We will handle it.');
  R.exec = 'We deploy an agentic LLM pipeline with RAG and evals over your API endpoints to automate everything.';
  return R;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  let bad = 0;
  const RANK = ['Strong no', 'Lean no', 'Lean hire', 'Hire', 'Strong hire'];
  for (const sc of data.scenarios) {
    const S = playStrong(sc), M = playMid(sc), W = playWeak(sc);
    const rs = blend(score(sc, S), null), rm = blend(score(sc, M), null), rw = blend(score(sc, W), null);
    const c2ok = !(sc.curveball2 && sc.tier >= 3) || (rs.fin.design - rm.fin.design >= 0.25 && rs.curve2 && rs.curve2.rec >= 3.5 && rm.curve2.rec <= 2);
    const evOk = rs.fin.evals >= 3.5 && rs.fin.evals - rm.fin.evals >= 1 && rm.fin.evals > rw.fin.evals;
    const ok = RANK.indexOf(rs.verdict) >= 3 && RANK.indexOf(rw.verdict) <= 1 && rs.avg > rm.avg + 0.15 && rm.avg > rw.avg + 0.5 && c2ok && evOk;
    if (!ok) bad++;
    console.log(`${sc.id.padEnd(16)} strong ${rs.verdict.padEnd(11)} ${rs.avg.toFixed(2)} [${Object.values(rs.fin).join(' ')}] af=${rs.af.length} | mid ${rm.verdict.padEnd(9)} ${rm.avg.toFixed(2)} [${Object.values(rm.fin).join(' ')}] | weak ${rw.verdict.padEnd(9)} ${rw.avg.toFixed(2)} af=${rw.af.length} ${ok ? '' : ' <-- CHECK' + (c2ok ? '' : ' curve2') + (evOk ? '' : ' evals')}`);
    if (!ok || rs.af.length) console.log('   strong gaps:', JSON.stringify(rs.gap), rs.af, rs.flags);
  }
  if (bad) { console.error(`core-sim: ${bad} scenario(s) off`); process.exit(1); }
  console.log('core-sim: ok');
}
