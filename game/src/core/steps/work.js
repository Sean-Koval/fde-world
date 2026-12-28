// What a player does with their hands in a round (R.work), next to what they write. Plain JSON, saved with the round.
// See docs/ENGAGEMENT_STEPS.md. No DOM.
import { alsoShapes, cleanBoard, emptyBoard, boardText, drawn, tidy, addNode, setWho, addEdge } from './board.js';
import { evalText } from './evalset.js';
import { flowMap } from '../flowmap.js';
import { cleanNotes } from './notes.js';

export const RUNS = 3; // dry runs of the cases before the design locks, and one more after a new requirement
const clone = v => JSON.parse(JSON.stringify(v));
const S = (v, n = 600) => (typeof v === 'string' ? v.slice(0, n) : ''), L = (v, n) => (Array.isArray(v) ? v.slice(0, n) : []), O = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
export const newWork = () => ({
  v: 1, done: {}, brief: { flags: [], hunch: '' }, notes: { items: {}, asks: [], ok: [] }, evidence: { bins: {}, pins: [] }, metric: { cheat: '', caught0: null, caught: null, tries: 0, seen: [] },
  plan: { size: [], wait: [], from: null, to: null, hit: [], move: { ask: null, out: null }, stamped: false }, shown: [0, 1], board: emptyBoard(), runs: [], claims: {},
  evals: { slices: [], from: '', grader: null, check: 0, checkWho: '', read: null, reps: 0, bar: { t: '', pct: null }, after: '', result: null, call: null, why: '' },
  exec: { turns: [], ask: null }, bad: { ask: '', say: '' }, fix: null,
});
// The round's work, with every missing part filled in (an old save has none).
export function workOf(R) {
  const n = newWork(); if (!R.work || typeof R.work !== 'object') { R.work = n; return n; }
  const fill = (a, b) => { for (const k in b) { if (a[k] === undefined || (a[k] === null && b[k] && typeof b[k] === 'object')) a[k] = clone(b[k]); else if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && k !== 'board') fill(a[k], b[k]); } return a; };
  return fill(R.work, n);
}
// Work from outside this page (an upload, a pasted save): the right types and sizes, nothing else.
export function cleanWork(w) {
  if (!w || typeof w !== 'object') return undefined; const n = newWork(), e = O(w.evidence), m = O(w.metric), p = O(w.plan), v = O(w.evals), num = (x, hi) => { const y = Math.round(+x); return Number.isFinite(y) ? Math.max(0, Math.min(hi, y)) : 0; };
  n.done = Object.fromEntries(Object.entries(O(w.done)).slice(0, 10).map(([k, x]) => [k.slice(0, 12), !!x]));
  n.brief = { flags: L(O(w.brief).flags, 12).map(x => S(x, 12)), hunch: S(O(w.brief).hunch, 300) }; n.notes = cleanNotes(w.notes);
  const binsOf = o => Object.fromEntries(Object.entries(O(o)).slice(0, 40).filter(([, x]) => ['solid', 'unchecked', 'beside'].includes(x)).map(([k, x]) => [k.slice(0, 12), x]));
  n.evidence = { bins: binsOf(e.bins), ...(e.first ? { first: binsOf(e.first) } : {}), pins: L(e.pins, 3).map(x => S(x, 12)) };
  n.metric = { cheat: S(m.cheat), caught0: Array.isArray(m.caught0) ? L(m.caught0, 5).map(x => S(x, 12)) : null, caught: Array.isArray(m.caught) ? L(m.caught, 5).map(x => S(x, 12)) : null, tries: num(m.tries, 9), ...(m.card ? { card: String(m.card).slice(0, 1200) } : {}), seen: [] };
  n.plan = { ...(Array.isArray(p.order) ? { order: L(p.order, 6).filter(x => Number.isInteger(x) && x >= 0 && x < 6) } : {}), size: L(p.size, 6).map(x => [1, 3, 5].includes(x) ? x : null), wait: L(p.wait, 6).map(x => S(x, 24)), from: p.from ? S(p.from, 12) : null, to: p.to ? S(p.to, 12) : null, hit: L(p.hit, 6).map(x => num(x, 9)), move: { ask: ['later', 'trade', 'in'].includes(O(p.move).ask) ? p.move.ask : null, out: O(p.move).out == null ? null : num(p.move.out, 9) }, stamped: !!p.stamped, ...(p.told ? { told: S(p.told, 200), toldOk: !!p.toldOk } : {}) };
  n.board = cleanBoard(w.board);
  n.runs = L(w.runs, RUNS + 1).map(r => ({ cases: L(O(r).cases, 12).map(c => ({ id: S(O(c).id, 12), ok: !!O(c).ok, at: O(c).at ? S(c.at, 12) : null })) }));
  n.claims = Object.fromEntries(Object.entries(O(w.claims)).slice(0, 12).map(([k, x]) => [k.slice(0, 12), { at: S(O(x).at, 12) }]));
  n.evals = { slices: L(v.slices, 5).map(x => ({ t: S(O(x).t, 120), n: num(O(x).n, 400), ...(O(x).out ? { out: true } : {}), ...(O(x).ex ? { ex: S(x.ex, 12) } : {}) })), from: S(v.from, 200), grader: ['rules', 'people', 'model'].includes(v.grader) ? v.grader : null, check: num(v.check, 400), checkWho: S(v.checkWho, 200), read: ['score', 'low'].includes(v.read) ? v.read : null, reps: num(v.reps, 5), bar: { t: S(O(v.bar).t, 200), pct: O(v.bar).pct == null ? null : num(v.bar.pct, 100) }, after: S(v.after, 300), result: v.result && typeof v.result === 'object' ? { rows: L(v.result.rows, 6).map(r => ({ t: S(O(r).t, 120), n: num(O(r).n, 600), ok: num(O(r).ok, 600), ...(O(r).miss ? { miss: S(r.miss, 240) } : {}) })) } : null, call: ['ship', 'hold', 'more'].includes(v.call) ? v.call : null, why: S(v.why, 400), ...(v.extra !== undefined && v.extra !== null ? { extra: num(v.extra, 4) } : {}) };
  n.exec = { turns: L(O(w.exec).turns, 4).map(t => ({ ask: S(O(t).ask, 300), about: S(O(t).about, 12), say: S(O(t).say, 900) })), ask: null, ...(O(w.exec).nods ? { nods: L(w.exec.nods, 4).map(x => S(x, 200)) } : {}), ...(O(w.exec).bye ? { bye: S(w.exec.bye, 200) } : {}) };
  n.bad = { ask: S(O(w.bad).ask, 300), say: S(O(w.bad).say, 900) }; n.fix = w.fix ? S(w.fix, 12) : null;
  return n;
}
// The board and the eval plan as the design card's sentences. A sample put there by the testing buttons is left alone.
export function syncDesign(R) {
  const w = workOf(R), d = R.design;
  if (drawn(w.board) && w.board.src !== 'sample') { const t = boardText(w.board); d.flow = t.flow; d.tools = t.tools; d.safety = t.safety; d.cost = t.cost; d.shape = t.shape || d.shape; d.also = alsoShapes(w.board); }
  if (!w.evals.src) { const t = evalText(w.evals); if (t || w.done.evals) d.evals = t; }
  return d;
}
// A board from a design somebody wrote as text: an old save, a sample, the debrief's reference where a company has no board.
export function boardFromText(d) {
  const b = emptyBoard(), m = flowMap(d && d.flow); if (!m.steps.length) return b;
  let prev = addNode(b, 'in', { t: 'Work arrives' });
  for (const s of m.steps.slice(0, 9)) { const n = addNode(b, 'step', { t: s.t.slice(0, 140), after: prev.id }); setWho(n, s.who); addEdge(b, prev.id, n.id); prev = n; }
  const o = addNode(b, 'out', { t: 'Result', after: prev.id }); if (o) addEdge(b, prev.id, o.id);
  b.never = String((d && d.safety) || '').split(/(?<=[.!?])\s+/).filter(x => /\b(no|never|not|can'?t|cannot|only)\b/i.test(x)).slice(0, 3);
  return tidy(b);
}
