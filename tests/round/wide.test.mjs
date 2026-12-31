// Whole rounds written by people who saw only the case facts, never the answer key: does each card score what it should?
// answers/tuning.json has five writers per scenario (own: a strong player in casual words, pro: a strong player in formal
// words, mid, weak: fluent but wrong for this customer, lazy: a few vague words). answers/heldout.json has three more
// (strong, mid, weak) that no pattern may be tuned on: read its totals, not its answers.
// Usage: node tests/round/wide.test.mjs [-v] [--show=card:tier]   (--show lists the tuning set only)
import fs from 'node:fs';
import { score, blend } from '../../game/src/core/scoring.js';
import { shapeOf } from '../../game/src/core/shape.js';
import { techProblem } from '../../game/src/core/text.js';
import { playStrong } from './core-sim.test.mjs';

const read = f => JSON.parse(fs.readFileSync(new URL(f, import.meta.url), 'utf8'));
const list = read('../../game/src/data/scenarios.json').scenarios, SETS = { tuning: read('./answers/tuning.json'), heldout: read('./answers/heldout.json') };
const V = process.argv.includes('-v'), show = ((process.argv.find(a => a.startsWith('--show=')) || '').slice(7) || '').split(':');
const CARDS = ['problem', 'plan', 'design', 'evals', 'exec'];
let bad = 0; const check = (ok, m) => { if (!ok) { bad++; console.log('FAIL ' + m); } else if (V) console.log('ok   ' + m); };

// Everyone gets the same strong discovery, so only the cards differ.
export function roundOf(sc, a) {
  const R = playStrong(sc), five = x => ({ parts: [...x.parts, '', '', '', '', ''].slice(0, 5), st: [...x.st, 'Now', 'Now', 'Now', 'Now', 'Now'].slice(0, 5), slice: x.slice, exit: x.exit });
  R.refusals = techProblem(a.problem.problem) ? 1 : 0; R.problem = { ...a.problem }; R.problemAtLock = { ...a.problem, base: '', target: '' };
  R.planBefore = five(a.first); R.plan = five(a.plan); R.curve = 2; R.replanSecs = 100; R.push = { ans: a.push };
  R.design = { ...a.design, shape: shapeOf(a.design.shape) }; R.probeAns = R.probes.map((_, i) => (a.probes || [])[i] || '');
  R.judgeCall = a.judge || ''; R.bad = a.note ? { ans: a.note } : null; R.exec = a.exec;
  return R;
}
const mean = xs => xs.reduce((a, b) => a + b, 0) / xs.length;
export function measure(set) {
  const T = {}, lost = [];
  for (const sc of list) for (const [tier, a] of Object.entries(set[sc.id] || {})) {
    const s = score(sc, roundOf(sc, a)), f = blend(s, null, sc).fin, row = Object.fromEntries(CARDS.map(c => [c, f[c]]));
    if (s.push) row.hold = s.push.score; if (s.bad) row.note = s.bad.score;
    for (const [k, v] of Object.entries(row)) ((T[k] ??= {})[tier] ??= []).push(v);
    if (/own|pro|strong|mid/.test(tier)) for (const d of s.sense.dropped) lost.push(`${sc.id} ${tier} ${d.where} (${d.why})`);
    if (set === SETS.tuning && show[0] in row && tier === show[1]) console.log(sc.id.padEnd(16), row[show[0]], s.gap[show[0]] || '');
  }
  return { T, lost };
}
if (import.meta.url === `file://${process.argv[1]}`) {
  // [strong at least, mid at most, weak and lazy at most], a little under what each card scored when this was written.
  const BAR = { problem: [3.6, 3.6, 2.5], plan: [3.5, 3.4, 2.4], design: [3.35, 3, 2], evals: [2.95, 2.4, 2], exec: [3.5, 3.1, 2.1], hold: [3.35, 3.2, 2.1], note: [3.4, 2.8, 1.7] };
  for (const [name, set] of Object.entries(SETS)) {
    const { T, lost } = measure(set), tiers = Object.keys(T.plan);
    console.log(`\n${name.padEnd(10)}${tiers.map(t => t.padStart(8)).join('')}`);
    for (const [k, v] of Object.entries(T)) {
      console.log(k.padEnd(10) + tiers.map(t => (v[t] ? mean(v[t]).toFixed(2) : '').padStart(8)).join(''));
      for (const t of tiers) {
        const m = mean(v[t]), [hi, mid, lo] = BAR[k];
        if (/own|pro|strong/.test(t)) check(m >= hi, `${name}: ${t} ${k} averages ${m.toFixed(2)}, at least ${hi}`);
        else check(m <= (t === 'mid' ? mid : lo), `${name}: ${t} ${k} averages ${m.toFixed(2)}, at most ${t === 'mid' ? mid : lo}`);
      }
    }
    check(lost.length <= (name === 'heldout' ? 2 : 0), `${name}: real answers aren't thrown out: ${name === 'heldout' ? lost.length : lost.join('; ')}`);
  }
  console.log(bad ? `\nwide: ${bad} failed` : '\nwide: ok');
  process.exit(bad ? 1 : 0);
}
