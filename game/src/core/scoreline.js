// Your scores over your rounds, for the five skills an engagement is graded on, and whether they are going up. No DOM.
// Everything here comes straight from the debrief scores: no hidden weights, and a bad round pulls every number down.
import { PRO } from './progress.js';

// Debrief score, short name, the skill on the skill map, what it means in a line, the lesson that teaches it.
export const FIVE = [
  { k: 'discovery', label: 'Discovery', skill: 'discovery', lesson: 'discovery', what: 'Asking the right people the right questions' },
  { k: 'problem', label: 'Scoping', skill: 'framing', lesson: 'problem', what: 'Naming the real problem and how you will measure it' },
  { k: 'plan', label: 'Decomposition', skill: 'decomp', lesson: 'plan', what: 'Breaking the work into parts and a first slice' },
  { k: 'design', label: 'System design', skill: 'design', lesson: 'design', what: 'Choosing a shape that holds up, and its cost' },
  { k: 'evals', label: 'Evals', skill: 'evaldesign', lesson: 'evals', what: 'Proving that it works before and after launch' },
];
export const STEADY = 0.15; // a change smaller than this is noise, so it reads as steady
export const HIRE = 3.25;
const mean = a => a.reduce((s, v) => s + v, 0) / a.length, r2 = v => Math.round(v * 100) / 100;
const real = v => v != null && v !== '' && Number.isFinite(+v);

// The latest scores against the ones just before: three and three once there are six, fewer until then.
export function compare(vals) {
  const n = vals.length; if (!n) return { now: null, before: null, change: null, last: 0, was: 0, n };
  const k = n === 1 ? 1 : Math.min(3, Math.ceil(n / 2)), was = Math.min(3, n - k), now = mean(vals.slice(-k)), before = was ? mean(vals.slice(n - k - was, n - k)) : null;
  return { now: r2(now), before: before == null ? null : r2(before), change: before == null ? null : r2(now - before), last: k, was, n };
}
export const wayOf = change => change == null ? 'new' : change >= STEADY ? 'up' : change <= -STEADY ? 'down' : 'flat';

// Rounds in the order you played them, with their place in the history so that one can be opened. A replay is drawn but
// not averaged: by then you had read the answers.
export function scoreline(hist = PRO.hist) {
  const rounds = (hist || []).map((h, i) => ({ h, i })).filter(({ h }) => h && real(h.avg))
    .map(({ h, i }) => ({ i, sid: h.sid, name: h.name || '', date: h.date || '', avg: +h.avg, verdict: h.verdict || '', af: +h.af > 0, rep: !!h.rep, fin: h.fin && typeof h.fin === 'object' ? h.fin : {} }));
  const first = rounds.filter(r => !r.rep), count = first.length ? first : rounds;
  const all = compare(count.map(r => r.avg)), skills = FIVE.map(f => { const c = compare(count.filter(r => real(r.fin[f.k])).map(r => +r.fin[f.k])); return { ...f, ...c, way: wayOf(c.change) }; });
  const seen = skills.filter(s => s.now != null);
  // The lowest recent score. When two are level, the one that is falling, then the earlier step of an engagement.
  const weakest = seen.length ? seen.reduce((a, s) => (s.now < a.now || (s.now === a.now && (s.change ?? 0) < (a.change ?? 0)) ? s : a)) : null;
  return { rounds, counted: count.length, replays: rounds.length - first.length, all: { ...all, way: wayOf(all.change) }, skills, weakest,
    weak: !!weakest && weakest.now < HIRE, // a lowest score at Hire level isn't a weakness, so it isn't called one
    level: seen.every(s => s.now === seen[0].now) }; // all the same: there is no lowest either
}
// The same scores a month at a time, oldest first, for a history too long to read round by round. A month's average leaves
// replays out; a month of nothing but replays is marked, so it is drawn like one.
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const monthName = key => { const [y, m] = String(key).split('-'); return MONTHS[+m - 1] ? `${MONTHS[+m - 1]} ${y}` : 'No date'; };
export const monthOf = date => (/^\d{4}-(0[1-9]|1[0-2])-/.test(date || '') ? date.slice(0, 7) : '');
export function byMonth(rounds = scoreline().rounds) {
  const by = new Map(); for (const r of rounds) { const k = monthOf(r.date); by.set(k, [...(by.get(k) || []), r]); }
  return [...by].sort((a, b) => a[0].localeCompare(b[0])).map(([key, list]) => {
    const first = list.filter(r => !r.rep), count = first.length ? first : list, of = k => count.map(r => r.fin[k]).filter(real).map(Number);
    return { key, label: monthName(key), n: list.length, counted: count.length, rep: !first.length, avg: r2(mean(count.map(r => r.avg))), fin: Object.fromEntries(FIVE.map(f => [f.k, of(f.k).length ? r2(mean(of(f.k))) : null])) };
  });
}
// What your debriefs said about one skill, newest first: the note that keeps coming back is the one to fix.
export function notesOn(k, hist = PRO.hist) {
  return (hist || []).map((h, i) => ({ h, i })).filter(({ h }) => h && h.fin && real(h.fin[k])).reverse().map(({ h, i }) => {
    const gap = h.dbf && h.dbf.gap && h.dbf.gap[k];
    return { i, sid: h.sid, name: h.name || '', date: h.date || '', v: +h.fin[k], rep: !!h.rep, note: typeof gap === 'string' ? gap.trim() : '' };
  });
}
const f2 = v => v.toFixed(2);
// The answer to "am I getting better?", in a few words and one sentence with its numbers.
export function verdictLine(s = scoreline()) {
  const a = s.all; if (!a.n) return { head: 'No scores yet', text: 'Your first round puts the first column here.' };
  if (a.before == null) return { head: 'One round in', text: `You scored ${f2(a.now)} of 4. One more round shows which way you're heading.` };
  const head = { up: 'Getting better', down: 'Slipping', flat: 'Holding steady' }[a.way], last = a.last === 1 ? 'Your latest round scored' : `Your last ${a.last} rounds average`, was = a.was === 1 ? 'The one before was' : `The ${a.was} before averaged`;
  return { head, text: `${last} ${f2(a.now)} of 4. ${was} ${f2(a.before)}.` };
}
