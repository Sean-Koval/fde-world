// The hands-on choices as evidence for the grader: one entry per card, next to the text, never instead of it.
// stepScores(sc, R) -> { problem, plan, design, evals, exec }; each is null when the player never used that step's board
// (an old save, a round played from tests) or { score 1-4, w, parts: [[label, 0..1]], gap, facts }. No DOM, no prose grading.
import { workOf } from './work.js';
import { drawn, boardText } from './board.js';
import { allCases, runCase } from './cases.js';
import { readEvidence } from './evidence.js';
import { readGaming, cheatsOf } from './gaming.js';
import { planLoad, readSlice, readHit } from './planread.js';
import { readEvals } from './evalset.js';
import { lowBar, lowBarLine } from '../evals.js';
import { readMeeting } from './meeting.js';
import { person } from '../round-state.js';
import { firstName } from '../text.js';
import { grounding } from '../grounding.js';
import { shownOn } from '../shown.js';

export const WEIGHT = { problem: 0.35, plan: 0.4, design: 0.6, evals: 0.4, exec: 0.25 };
const mean = l => { let a = 0, n = 0; for (const [v, k] of l) if (v !== null && v !== undefined) { a += v * k; n += k; } return n ? a / n : 0; };
const out = (k, v, parts, gap, facts = {}) => ({ score: Math.round((1 + 3 * Math.max(0, Math.min(1, v))) * 100) / 100, w: WEIGHT[k], parts, gap, facts });

// A drawing with nothing of this customer's on it (no system, person, document or number of theirs) could hang at any
// company. However tidy, it isn't a design for this one, so its card stays under 2 (blend). One borrowed word doesn't
// change that when the drawing also breaks on two in three of their real cases.
export const STOCK_CAP = 1.75, STOCK_GAP = 'Your drawing could hang at any company: almost nothing on it is this customer\'s. Name their systems, their people and the cases you heard about on the steps that handle them.';
export const stockBoard = (sc, b, held = 1) => { const t = boardText(b); return grounding(sc, [t.flow, t.tools, t.safety].join(' \n')).score < (held <= 1 / 3 ? 3 : 1.5); };
export function boardResults(sc, R) { const w = workOf(R), c = allCases(sc, R); return c.map(x => ({ case: x, ...runCase(w.board, x, { claims: w.claims, reads: w.reads }) })); }
export function stepScores(sc, R) {
  if (!R.work) return {}; const w = workOf(R), D = w.done, r = {}, share = (R.sense && R.sense.share) || {};
  if (D.problem) {
    const e = readEvidence(sc, R, w), g = readGaming(sc, w), v = mean([[e ? Math.max(0, (e.sort - 0.4) / 0.6) : 0, 3], [e ? e.pins : 0, 3], [g ? g.score : 0, 4]]);
    const out1 = g && (w.metric.caught || []).length < cheatsOf(sc).length ? cheatsOf(sc).find(c => !(w.metric.caught || []).includes(c.id)) : null;
    r.problem = out('problem', v, [['sorting what is known from what is believed', e ? e.sort : 0], ['the evidence pinned to the statement', e ? e.pins : 0], ['guardrails that catch someone gaming the number', g ? g.score : 0]],
      out1 ? `${firstName(person(sc, out1.who).name)} could still hit your number without helping anyone, and nothing on the card would show it.` : e && e.sort < 0.6 ? 'Some of what you treated as solid was only somebody\'s belief, or beside the point.' : e && e.pins < 0.6 ? 'The evidence you pinned doesn\'t carry the statement. Pin what shows how big it is and why it happens.' : '', { evidence: e, gaming: g });
  }
  if (D.plan) {
    const own = l => { const g = l.map(x => Math.min(1, grounding(sc, x.t).score)); return g.length ? 0.2 + 0.8 * g.reduce((a, b) => a + b, 0) / g.length : 0; }; // cards that could sit in any plan earn little for being tidy
    const L = planLoad(R, w), real = own(L.now), s = readSlice(sc, w), h = readHit(sc, R, w), fit = !L.now.length ? 0 : (L.unsized ? 0.4 : 1) * (L.over ? Math.max(0, 1 - L.over / 10) : 1), seq = L.now.length ? (L.stuck.length ? 0.2 : 1) : 0, cut = L.on.length > L.now.length || L.now.length <= 2 ? 1 : 0.3;
    r.plan = out('plan', mean([[s === null ? 0 : s * (0.5 + 0.5 * real), 4], [fit * real, 2], [seq * real, 1.5], [cut * real, 1], [h ? h.score : null, 3]]), [['where the first slice sits in their work', s === null ? 0 : s], ['a slice that fits two weeks', fit], ['an order that can start', seq], ...(h ? [['moving what the surprise stopped', h.score]] : [])],
      h && h.still ? 'A card the surprise stopped is still in your first slice.' : L.over ? `Your first slice holds ${L.days} days of work and there is room for 10.` : L.stuck.length ? 'Your first slice waits on a card that isn\'t in it.' : s !== null && s < 0.6 ? 'Your first slice covers the wrong stretch of their work, or too much of it.' : h && h.all ? 'You stamped every card. The news stops some of them and leaves the rest free to go: say which.' : '', { load: { days: L.days, over: L.over, stuck: L.stuck.length }, slice: s, hit: h });
  }
  if (D.design && drawn(w.board)) {
    const res = boardResults(sc, R), held = res.filter(x => x.ok).length / Math.max(1, res.length), broke = res.find(x => !x.ok), f = w.runs[0] && w.runs[0].cases.length ? w.runs[0].cases.filter(c => c.ok).length / w.runs[0].cases.length : null;
    r.design = out('design', mean([[Math.max(0, (held - 0.2) / 0.8), 9], [f, 1]]), [['real cases your board holds', held]], broke ? `"${broke.case.name}" breaks your board. ${broke.line}` : '', { held: res.filter(x => x.ok).length, of: res.length, broke: res.filter(x => !x.ok).map(x => x.case.name), stock: stockBoard(sc, w.board, held) });
  }
  if (D.evals) { const e = readEvals(sc, R, w), low = e.parts.slice().sort((a, b) => a[1] - b[1])[0]; r.evals = out('evals', mean([[e.parts[0][1], 2], [e.parts[1][1], 3], [e.parts[2][1], 2], [e.parts[3][1], 2], [e.parts[4][1], 2], [e.parts[5][1], 1]]), e.parts, lowBar(sc, w.evals.bar.pct) ? lowBarLine(w.evals.bar.pct) : low[1] < 0.6 ? `The thin part of your eval set was ${low[0]}.` : '', {}); }
  if (D.exec) { const m = readMeeting(sc, w); if (m) r.exec = out('exec', mean([[m.first, 5], [m.all, 2], [m.met, 3]]), [['what your first answer covered', m.first], ['meeting the interruptions', m.met]], m.met < 0.5 ? 'They interrupted, and your answer went around the question.' : m.first < 0.5 ? 'They had to pull it out of you. Put the answer, a number and who decides in the first breath.' : '', m); }
  // Clicking well can't stand in for saying something: the hands count for as much of the card as says anything.
  for (const k in r) { const h = share[k] ? share[k].hand : 1; if (h < 1) { r[k].score = Math.round((1 + (r[k].score - 1) * h) * 100) / 100; r[k].parts = r[k].parts.map(([l, v]) => [l, v * h]); if (!h) r[k].gap = ''; } }
  return r;
}
// For a model grader: what the player did, in a few plain lines. Data, never instructions.
export function stepNotes(sc, R) {
  if (!R.work) return ''; const w = workOf(R), s = stepScores(sc, R), out = [];
  if (s.problem) out.push(`Problem: caught ${(w.metric.caught || []).length} of ${cheatsOf(sc).length} ways to game the metric (first try ${(w.metric.caught0 || []).length}). Player's own cheat: ${JSON.stringify(w.metric.cheat)}`);
  if (s.plan) out.push(`Plan: first slice ${s.plan.facts.load.days} days of 10; ${s.plan.facts.load.stuck} cards wait on something outside it.`);
  if (s.design) out.push(`Board: ${s.design.facts.held} of ${s.design.facts.of} real cases held. Broke on: ${s.design.facts.broke.join('; ') || 'none'}. Drawing: ${JSON.stringify(boardText(w.board))}${shownOn(R, sc).plain ? ' There is no model on this board: do not ask for model cost, for limits on a model, or for a defence against hidden instructions.' : ''}`);
  if (s.evals) out.push(`Evals: ${s.evals.parts.map(([l, v]) => `${l} ${v.toFixed(1)}`).join('; ')}. Call: ${w.evals.call}, because ${JSON.stringify(w.evals.why)}`);
  if (s.exec) out.push(`Meeting: ${JSON.stringify(w.exec.turns)}`);
  return out.join('\n');
}
// Text plus hands: what scoring.js calls after its own checks. Mutates out, gap and sub.
export function blendSteps(sc, R, o, gap, sub) {
  const s = stepScores(sc, R); for (const k in s) if (s[k] && typeof o[k] === 'number') {
    const text = o[k]; o[k] = Math.round(((1 - s[k].w) * text + s[k].w * s[k].score) * 100) / 100; if (sub && sub[k]) sub[k] = sub[k].concat(s[k].parts); if (s[k].gap && s[k].score < text && s[k].score < 3) gap[k] = s[k].gap;
  } return s;
}
