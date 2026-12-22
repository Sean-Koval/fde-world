// Second draft: right after the phase scores, the player rewrites the weakest card once (about three minutes) before
// seeing what a 4 writes, and sees the scripted checks' score before and after. Trying again soon after feedback, and
// before the model answer, is where people learn most from a mistake. It is practice only: the verdict, the tier,
// the skill map and the team board keep the committee's score. DOM-free so tests can drive it.
import { score } from './scoring.js';
import { isAccess } from './badnews.js';

export const DRAFT_SECS = 180;
export const DRAFT_BELOW = 3.5; // a card at or above this isn't offered
// Cards a player can rewrite (discovery is questions already asked, so it can't be redrafted).
export const DRAFT_DIMS = ['problem', 'plan', 'design', 'evals', 'exec'];
export const DRAFT_LABEL = { problem: 'Problem card', plan: 'Plan card', design: 'Design card', evals: 'Eval plan', exec: 'Explanation to the executive' };
const PARTS = [0, 1, 2, 3, 4].map(i => [`plan.parts.${i}`, `Part ${i + 1}`, 2]);
export const DRAFT_FIELDS = {
  problem: [['problem.problem', 'Problem', 3], ['problem.metric', 'Metric', 2], ['problem.base', 'Baseline', 1], ['problem.target', 'Target', 1],
    ['problem.g1', 'Guardrail 1', 1], ['problem.g2', 'Guardrail 2', 1], ['problem.assume', 'Assumptions, and how the metric could be gamed', 2],
    ['problem.ins', 'In scope', 2], ['problem.outs', 'Out of scope', 2]],
  // Answers given outside the card but scored with it: only offered when the round has one (see draftFields).
  plan: [...PARTS, ['plan.slice', 'First slice', 2], ['plan.exit', 'Exit criteria', 2], ['push.ans', 'Your answer to the ask to add to the first slice', 3]],
  design: [['design.flow', 'Flow', 3], ['design.tools', 'Tools', 2], ['design.safety', 'Safety', 2], ['design.cost', 'Cost and speed', 2]],
  evals: [['design.evals', 'Evals', 4], ['judgeCall', 'Your call on the judge', 3]],
  exec: [['bad.ans', 'Your note about the date that slipped', 4], ['exec', 'Your answer (120 words or fewer)', 5]],
};

const getPath = (o, p) => p.split('.').reduce((v, k) => (v == null ? v : v[k]), o);
function setPath(o, p, val) { const ks = p.split('.'); let t = o; for (let i = 0; i < ks.length - 1; i++) { if (t[ks[i]] == null || typeof t[ks[i]] !== 'object') t[ks[i]] = {}; t = t[ks[i]]; } t[ks[ks.length - 1]] = val; }

// Which card to offer: the lowest committee score among the rewritable cards, if it is below DRAFT_BELOW.
// Needs the full scenario (a server round has it once scored). Returns a dimension key or null.
export function draftCard(sc, R) {
  const fin = R && R.res && R.res.fin; if (!fin || !sc || !Array.isArray(sc.facts)) return null;
  let best = null;
  for (const k of DRAFT_DIMS) { const v = fin[k]; if (typeof v !== 'number' || v >= DRAFT_BELOW) continue; if (best === null || v < fin[best]) best = k; }
  return best;
}
// Answers a round may not have: the note about a slipped date, the answer to a scope push, the call on the judge.
const MAYBE = { 'bad.ans': R => !!(R && R.bad), 'push.ans': R => !!(R && R.push), judgeCall: R => typeof (R && R.judgeCall) === 'string' && !!R.judgeCall.trim() };
// What the customer said that the answer replies to, shown above its box (these questions are long gone by the debrief).
const ASKED = { 'bad.ans': sc => sc.bad_news && sc.bad_news.text, 'push.ans': sc => sc.scope_push && sc.scope_push.text };
// The card's current text, field by field: [{path, label, rows, value, asked}].
export const draftFields = (k, R, sc) => (DRAFT_FIELDS[k] || []).filter(([path]) => !MAYBE[path] || MAYBE[path](R))
  .map(([path, label, rows]) => ({ path, label: path === 'bad.ans' && isAccess(sc) ? 'Your note about the access security turned down' : label, rows, value: String(getPath(R, path) ?? ''), asked: (sc && ASKED[path] && ASKED[path](sc)) || '' }));
// A copy of the round with the rewritten fields in place (the real round is never changed).
export function withDraft(R, k, vals) {
  const R2 = JSON.parse(JSON.stringify(R));
  for (const { path } of draftFields(k, R)) if (vals && typeof vals[path] === 'string') setPath(R2, path, vals[path]);
  return R2;
}
const q4 = v => Math.round(v * 4) / 4;
// Scripted checks on the card before and after, on the same scale, so the change is apples to apples.
export function scoreDraft(sc, R, k, vals) {
  const before = score(sc, R).out[k], R2 = withDraft(R, k, vals), s2 = score(sc, R2), after = s2.out[k];
  return { k, before: q4(before), after: q4(after), delta: q4(after) - q4(before), gap: (s2.gap || {})[k] || '' };
}
// What a finished second draft says, in one line.
export function draftLine(d) {
  if (!d || typeof d.before !== 'number') return '';
  const f = v => v.toFixed(2);
  if (d.after > d.before) return `Your second draft moved the scripted checks from ${f(d.before)} to ${f(d.after)}.`;
  if (d.after === d.before) return `Your second draft held at ${f(d.before)} on the scripted checks. The line below says what would move it.`;
  return `Your second draft scored ${f(d.after)} on the scripted checks, below the first at ${f(d.before)}.`;
}
