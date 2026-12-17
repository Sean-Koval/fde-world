// Grounding check: does a card use what this engagement is about, or could it be pasted into any engagement?
// Each scenario carries `ground` (built by tools/compile_scenarios.py): stems and numbers from its brief, cast, facts,
// news, curveballs and answer key that few other scenarios use, weighted by how rare they are (1, 0.6 or 0.3).
// A card's grounding is the weight of the distinct terms it uses, numbers counting double. Under the bar for its
// dimension the card is capped (scoring.js). Pure logic, no DOM. Never names an answer-key term to the player.
import { gstems, gnums } from './text.js';

export const GROUND_DIMS = ['problem', 'plan', 'design', 'evals', 'exec'];
// The bar for each dimension, calibrated on every scenario (tests/round/grading.test.mjs): answer-key samples, the
// middling samples and playtesters' own words clear it; one template pasted into every engagement doesn't.
export const GROUND_NEED = { problem: 2.5, plan: 1.2, design: 2.5, evals: 1.5, exec: 1.5 };
export const NUM_W = 2;
// When this many of the five cards are ungrounded, the round is a template and its average is capped at 2.5.
export const GROUND_ROUND = 3;
// What to name instead, per dimension. Never answer-key content.
export const GROUND_HINT = {
  problem: 'the numbers and people from discovery, and the belief behind the ask',
  plan: 'the parts of this customer\'s work you heard about, and a first slice with their numbers',
  design: 'their systems, documents and people, and the risk you heard about in discovery',
  evals: 'their own cases, and the judge\'s numbers from Sam\'s card',
  exec: 'their numbers and the thing they asked about, in their words',
};
const str = v => (typeof v === 'string' ? v : '');
export function cardTexts(R) {
  const p = R.problem || {}, pl = R.plan || {}, d = R.design || {};
  return {
    problem: Object.values(p).map(str).join(' \n'),
    plan: [...(pl.parts || []), pl.slice, pl.exit].map(str).join(' \n'),
    design: [d.flow, d.tools, d.safety, d.cost, ...(R.probeAns || [])].map(str).join(' \n'),
    evals: [d.evals, R.judgeCall].map(str).join(' \n'),
    exec: str(R.exec),
  };
}
export function grounding(sc, text) {
  const g = sc.ground || { terms: {}, nums: {} };
  let tw = 0, nw = 0, nt = 0, nn = 0;
  for (const s of gstems(text)) if (g.terms[s]) { tw += g.terms[s]; nt++; }
  // A number counts when it is one of the scenario's, or within 3% of a worked-out one ("about $640" for $643.50).
  const keys = Object.keys(g.nums), hit = new Set();
  for (const n of gnums(text)) {
    const v = +n, k = g.nums[n] ? n : keys.find(k => +k >= 100 && !Number.isInteger(+k) && Math.abs(v - +k) <= 0.03 * +k);
    if (k && !hit.has(k)) { hit.add(k); nw += g.nums[k]; nn++; }
  }
  return { score: Math.round((tw + NUM_W * nw) * 100) / 100, terms: nt, nums: nn };
}
// Per dimension: { score, need, ok, empty }. A scenario compiled before grounding existed (no `ground`) passes.
export function groundCheck(sc, R) {
  const t = cardTexts(R), out = {};
  for (const k of GROUND_DIMS) {
    const empty = !t[k].trim(), g = grounding(sc, t[k]);
    out[k] = { score: g.score, need: GROUND_NEED[k], empty, ok: !sc.ground || empty || g.score >= GROUND_NEED[k] };
  }
  return out;
}
export const groundGap = k => `This card could be pasted into any engagement. Name what you learned here: ${GROUND_HINT[k]}.`;
