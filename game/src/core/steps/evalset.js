// Building an eval set by hand: spend labeling time on slices, say who labels, pick what does the grading, set the bar,
// then get results back and make the call. The numbers are drawn once, seeded by the round. No DOM.
import { rng } from '../drills.js';
import { hashStr } from '../shuffle.js';
import { rx, words } from '../text.js';
import { wilson, lowBar } from '../evals.js';

export const HOURS = 20, PER = 3, MAXN = HOURS * 60 / PER; // the customer lends 20 hours of someone's time; a case takes 3 minutes to label
// Cases count once they have a name: the clock, the range, the run and the score all use the same set.
export const named = e => e.slices.filter(s => String(s.t).trim() && +s.n > 0), unnamed = e => e.slices.some(s => !String(s.t).trim() && +s.n > 0);
// Piles a person keeps doing while the rest goes live. The player says which, after the run (slice.out).
export const keptBack = e => named(e).filter(s => s.out);
export const total = e => named(e).reduce((a, s) => a + (+s.n || 0), 0);
export const used = e => (total(e) + (e.grader === 'model' ? +e.check || 0 : 0)) * PER / 60;
export const overBy = e => Math.max(0, used(e) - HOURS); // hours past what the customer lends: naming a pile or switching the grader can add them
export const range = (ok, n) => wilson(ok, n) || [0, 100];
export const GRADERS = [['rules', 'A rule or exact match', 'Right or wrong is written down'], ['people', 'People', 'Someone reads every one'], ['model', 'A model as judge', 'Fast. Has to be checked itself']];
// The eval plan in sentences, from what the player set and wrote. Nothing is added that they left empty.
export function evalText(e) {
  const out = [], n = total(e), sl = named(e);
  if (n) out.push(`${n} past cases${e.from.trim() ? `, labeled by ${e.from.trim()}` : ''}: ${sl.map(s => `${s.n} of "${s.t.trim()}"`).join(', ')}.`); else if (e.from.trim()) out.push(`Labels from ${e.from.trim()}.`);
  if (e.extra !== undefined && sl[e.extra]) out.push(`Then ${MORE} more of "${sl[e.extra].t.trim()}", to be surer.`);
  if (e.grader === 'rules') out.push('Graded by exact match against the labels.'); if (e.grader === 'people') out.push('People grade every output.');
  if (e.grader === 'model') out.push(`A model grades${+e.check > 0 ? `, checked against people on ${e.check} cases for agreement${e.checkWho.trim() ? `: ${e.checkWho.trim()}` : ''}` : ''}.`);
  if (e.bar.pct) out.push(`Ships when ${e.bar.t.trim() || 'the score'} reaches ${e.bar.pct}%${e.read === 'low' ? ', read at the low end of its range (lower bound)' : ''}.`); else if (e.bar.t.trim()) out.push(`Bar: ${e.bar.t.trim()}.`);
  if (e.call === 'ship' && keptBack(e).length) out.push(`People keep doing ${keptBack(e).map(s => `"${s.t.trim()}"`).join(' and ')}.`);
  if (+e.reps > 1) out.push(`Run the set ${e.reps} times.`); if (e.after.trim()) out.push(`After launch: ${e.after.trim().replace(/[.]*$/, '.')}`);
  return out.join(' ');
}
// "No clinical content", "without symptoms": what a pile leaves out says nothing about what is in it.
// ("No transcript" is different: there the words need their "no" to mean anything, so they stay.)
const LEFT_OUT = /\b(?:no|non|not|without|excluding|except(?: for)?|minus|never)\b[- ]*([^,;.()]*)/gi;
const has = (re, t) => rx(re).test(String(t || '').replace(LEFT_OUT, (all, rest) => (rx(re).test(rest) ? ' ' : all)));
// The piles that hold only something else: every scenario's weak words include loose ones ("mixed", "two things") that fit them too.
const isWeak = (sc, t0) => { const w = sc.steps && sc.steps.results && sc.steps.results.weak, t = t0; if (w && w.not && has(w.not, t) && !(w.core && has(w.core, t))) return false; return !!(w && !/^\W*(ordinary|everyday|normal|clean|simple|easy|typical|routine|plain|common|usual|standard|complete|clear)\b/i.test(t || '') && has(w.re, t)); }; // the easy pile is never the hard one, whatever else its name says
// Version one on the player's set: [{ t, n, ok }]. The same set in the same round always comes back the same.
// Why it missed is said only for a pile whose name holds what the sentence is about; any other pile gets its counts alone.
const fits = (sc, t) => { const w = sc.steps.results.weak; return has(w.core || w.re, t); };
export function results(sc, R, e) {
  if (overBy(e) > 0) return null;
  const r = (sc.steps && sc.steps.results) || { overall: 0.92, weak: { rate: 0.6, re: '$^' } };
  return { rows: named(e).map((s, k) => { const g = rng(hashStr(`${sc.id}:${R.started}:${k}:${s.t}:${s.n}`)), p = isWeak(sc, s.t) ? r.weak.rate : r.overall; let ok = 0; for (let i = 0; i < s.n; i++) if (g() < p) ok++; const miss = isWeak(sc, s.t) && fits(sc, s.t) && s.n - ok >= 3 && r.miss; return { t: s.t, n: +s.n, ok, ...(miss ? { miss } : {}) }; }) };
}
// One more batch, once: the customer lends ten more hours and the player says which pile gets the cases. The new ones are
// added to that pile's row, so its range narrows. The size of the set they planned (slice.n) stays what it was.
export const MORE = 10 * 60 / PER;
export function moreResults(sc, R, e, k) {
  const s = named(e)[k], rows = e.result && e.result.rows; if (!s || !rows || !rows[k] || e.extra !== undefined) return null;
  const r = (sc.steps && sc.steps.results) || { overall: 0.92, weak: { rate: 0.6, re: '$^' } }, g = rng(hashStr(`${sc.id}:${R.started}:${k}:${s.t}:more`)), hard = isWeak(sc, s.t), p = hard ? r.weak.rate : r.overall; let ok = 0; for (let i = 0; i < MORE; i++) if (g() < p) ok++;
  return { rows: rows.map((x, i) => (i === k ? { ...x, n: x.n + MORE, ok: x.ok + ok, ...(hard && r.miss && fits(sc, s.t) ? { miss: r.miss } : {}) } : x)) };
}
// What the results support, by the player's own bar: 'ship', 'more' (too few cases to tell) or 'hold'.
// A call to ship or to label more is about the piles that would go live; a call to hold is about the whole set. `part` is
// true when the whole set misses the bar and the piles that don't sit under it clear it alone: they could have gone live.
export function supports(e, res) {
  const rows = res && res.rows; if (!rows || !rows.length) return null; const live = liveRows(e, rows), all = readRows(e, rows); if (e.call !== 'hold' && live.length && live.length < rows.length) return readRows(e, live);
  const rest = all.low.length ? rows.filter(r => !under(e, r)) : []; return { ...all, part: rest.length > 0 && readRows(e, rest).call === 'ship' };
}
export const liveRows = (e, rows) => { const l = named(e); return rows.filter((_, k) => !(l[k] && l[k].out)); };
const barOf = e => +e.bar.pct || 90, under = (e, r) => r.n >= 8 && range(r.ok, r.n)[1] < barOf(e);
function readRows(e, rows) {
  const n = rows.reduce((a, r) => a + r.n, 0), ok = rows.reduce((a, r) => a + r.ok, 0), bar = barOf(e);
  const low = rows.filter(r => under(e, r)), pt = 100 * ok / n, lo = range(ok, n)[0];
  if (low.length || pt < bar) return { call: 'hold', low: low.map(r => r.t), pt, lo, bar, n }; return { call: lo >= bar ? 'ship' : 'more', low: [], pt, lo, bar, n };
}
export function callOk(e, res) { const s = supports(e, res); if (!s || !e.call || (e.call === 'ship' && !liveRows(e, res.rows).length)) return 0; if (s.call === e.call) return s.part ? 0.85 : 1; if (s.call === 'hold' && e.call === 'more') return 0.5; if (s.call === 'more') return e.call === 'hold' ? 0.7 : 0; if (s.call === 'ship') return 0.4; return 0; }
export function readEvals(sc, R, w) {
  const e = w.evals; if (!w.done.evals) return null; const n = total(e), sl = named(e), weak = sl.some(s => s.n >= 20 && isWeak(sc, s.t)), hard = sl.length >= 2, most = Math.max(0, ...sl.map(s => s.n));
  const set = (n >= 100 ? 1 : n >= 40 ? 0.6 : n ? 0.25 : 0) * (hard || weak ? 1 : 0.4), mix = hard ? (weak ? 1 : 0.3) * (most / Math.max(1, n) > 0.9 ? 0.6 : 1) : weak ? 0.5 : 0.1;
  const grade = !e.grader ? 0 : e.grader === 'model' ? (+e.check >= 50 ? 1 : +e.check >= 20 ? 0.6 : 0.1) : (e.grader === 'people' && n > 250 ? 0.7 : 1) * (e.grader === 'people' && words(e.from) < 2 ? 0.5 : 1);
  // A bar nearly anything clears isn't one: half the credit for naming it, none for being able to show it, and calling "ship"
  // on it is no judgment.
  const low = lowBar(sc, e.bar.pct), bar = e.bar.pct ? (words(e.bar.t) >= 2 ? 0.6 : 0.3) * (low ? 0.5 : 1) + (!low && range(n, n)[0] >= e.bar.pct ? 0.4 : 0) : 0, call = (low && e.call === 'ship' ? 0.3 : 1) * callOk(e, e.result) * (words(e.why) >= 5 ? 1 : 0.6) * (weak ? 1 : 0.5); // a call on a set that never looked at the hard cases is half a call
  return { parts: [['a set big enough to say something', set], ['slices that find the hard cases', mix], ['who or what grades, and who checks the grader', grade], ['a bar this set can show', bar], ['the call on the results', call], ['looking again after launch', words(e.after) >= 4 && /\d|week|day|month|daily|every|each|sample/i.test(e.after) ? 1 : 0]], weak };
}
