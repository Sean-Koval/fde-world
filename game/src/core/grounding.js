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
// Per dimension: { score, need, ok, empty, list }. A keyword-list card is not ok whatever its terms. A scenario compiled before grounding existed (no `ground`) passes.
export function groundCheck(sc, R) {
  const t = cardTexts(R), out = {};
  for (const k of GROUND_DIMS) {
    const empty = !t[k].trim(), g = grounding(sc, t[k]), list = !empty && keywordList(t[k]);
    out[k] = { score: g.score, need: GROUND_NEED[k], empty, list, ok: !list && (!sc.ground || empty || g.score >= GROUND_NEED[k]) };
  }
  return out;
}
export const groundGap = (k, list) => list
  ? `This card reads as a list of keywords, not a plan. Write it in sentences: say what happens, who does it and why, using ${GROUND_HINT[k]}.`
  : `This card could be pasted into any engagement. Name what you learned here: ${GROUND_HINT[k]}.`;

// Keyword-list check: a card stuffed with the right vocabulary but no sentences. Real answers, even terse notes, break
// every 30 words or so with punctuation and keep about a sixth of their words as small joining words (the, to, we,
// who, before). A keyword list runs on for 40+ words with almost none, or is under an eighth joining words overall.
// Calibrated in tests/round/grading.test.mjs: answer-key, middling and playtesters' own words (short notes too) pass.
const JOIN = new Set('a an the and or but if then than so to of in on at by for with from into onto as is are was were be been being it its this that these those we our us you your they their them he she his her i me my not no do does did done can could will would should may might must has have had per each every any all some only also just still before after when while where which who whom what how why there here up out over under about between through until because'.split(' '));
const joinShare = ws => ws.length ? ws.filter(w => JOIN.has(w)).length / ws.length : 1;
const words = t => String(t || '').toLowerCase().match(/[a-z']+/g) || [];
export const LIST_RUN = 40, LIST_RUN_SHARE = 0.25, LIST_MIN = 30, LIST_SHARE = 0.12;
export function keywordList(text) {
  const all = words(text);
  if (all.length >= LIST_MIN && joinShare(all) < LIST_SHARE) return true;
  return String(text || '').split(/[.,;:!?()\n—–]+|\s-\s/).some(seg => { const w = words(seg); return w.length >= LIST_RUN && joinShare(w) < LIST_RUN_SHARE; });
}
