// Sam's questions about the player's own work: a piece on their board, a pile in their test set, the call they made. They
// quote the player's own words and numbers, ask, and never say what would be right. Pure logic, no DOM. The questions stay
// plain strings (R.probes); what each one points at is worked out from its words when it is drawn (probeAt).
import { workOf } from './steps/work.js';
import { drawn, touches, reach } from './steps/board.js';
import { CHECKS, knownCases, runCase } from './steps/cases.js';
import { named, total, range } from './steps/evalset.js';
import { cleanRound, senseOf, JOIN } from './sense.js';
import { seededOrder } from './shuffle.js';
import { cw } from './text.js';

// The opening words of what they wrote, as they wrote them, or '' when it says nothing worth reading back.
export function ownWords(t, sc, max = 7) {
  const c = String(t || '').trim().split(/[;:()"“”\n—–]|[.!?](?:\s|$)|\s-+\s/)[0].split(','); let first = c[0]; for (let i = 1; i < c.length && first.trim().split(/\s+/).length < 3; i++) first += ',' + c[i]; // "Same day" alone says too little, so the next part comes too
  const w = first.trim().split(/\s+/); let l = w.slice(0, max);
  // Cut short, it ends where a phrase does: back to the last joining word near the end, and never on one.
  const join = x => JOIN.has(x.toLowerCase()) || /['’]s$|^(against|across|within|during|without)$/i.test(x);
  if (w.length > max) { const k = l.map(join).lastIndexOf(true); if (k >= 3 && k >= l.length - 4) l = l.slice(0, k); while (l.length > 2 && join(l[l.length - 1])) l.pop(); }
  const q = l.join(' ').replace(/,$/, ''); return q && q.length <= 70 && senseOf(q, 'short', { sc }).ok ? q : '';
}
const pick = (sc, R, key, l) => l[seededOrder(l.length, `${sc.id}:${R.started}:sam:${key}`)[0]];

// The round with noise taken out, and which halves of it can be read back to the player.
export function ownWork(sc, R) {
  if (!R.work || typeof R.work !== 'object') return { board: null, evals: null };
  const C = cleanRound(sc, R), w = workOf(C), gone = f => C.sense.dropped.some(x => f(x.where) && /offtopic|shuffled|number/.test(x.why)), rough = k => (C.sense.share[k] || {}).hand < 0.5;
  return { w, board: (w.done.design && drawn(w.board) && !gone(x => x === 'design') && !rough('design')) ? w.board : null, evals: w.done.evals && named(w.evals).length && !gone(x => x === 'design.evals') && !rough('evals') ? w.evals : null };
}

/* ---------- the board ---------- */
// What stands out on their board, most serious first: { k, q }. Reading order, so the first piece is the one work meets first.
export function boardQs(sc, R, b) {
  if (!b) return [];
  const say = n => (n ? ownWords(n.t, sc) : ''), order = [...reach(b, null, { fails: true })], all = [...order, ...b.nodes.filter(n => !order.includes(n))], out = [], add = (k, l) => out.push({ k, q: pick(sc, R, k, l) });
  const steps = all.filter(n => n.k === 'step' && say(n)), models = steps.filter(n => n.who === 'model'), people = steps.filter(n => n.who === 'person');
  const loose = CHECKS.person(b, {}, { at: 'write' }), by = !loose.ok && loose.word && all.find(n => n.id === loose.at), to = by && touches(b, by.id, 'writes').map(e => b.nodes.find(n => n.id === e.b)).find(n => n.t === loose.word);
  if (say(by) && say(to)) add('write', [`"${say(by)}" writes straight into "${say(to)}". What's the worst thing one wrong answer could do there?`, `"${say(by)}" can change "${say(to)}" on its own. What's the worst thing it could do before anyone notices?`]);
  const bare = models.find(n => !String(n.fail || '').trim() && !b.edges.some(e => e.a === n.id && e.f)), endless = models.find(n => n.loop && !n.max);
  if (bare) add('fail', [`It's Monday morning and "${say(bare)}" isn't answering. What happens to the work waiting on it?`, `"${say(bare)}" gives up halfway through a case. What happens to that case, and who finds out?`]);
  if (endless) add('loop', [`"${say(endless)}" picks its own next step. What happens when it never finds what it's looking for?`]);
  if (people.length) { const p = people[seededOrder(people.length, `${sc.id}:${R.started}:sam:who`)[0]]; add('person', [`"${say(p)}": who does that at 6 pm on a Friday, and what happens if they've gone home?`, `"${say(p)}": what happens to that step when the pile is three times as big?`]); }
  if (models.length) add('wrong', [`"${say(models[0])}" gets one wrong and it looks fine. Where on your board does that come to light?`]);
  const rule = steps.find(n => n.who === 'rules'); if (rule) add('rule', [`What does "${say(rule)}" do with a case nobody wrote a rule for?`]);
  return out;
}
// Where the scenario's own questions start on their board: the piece that shares the most words, else the first step. Never
// a person's step where there is another: who does it is often what the question asks.
export function startAt(sc, b, q) {
  if (!b) return ''; const Q = new Set(cw(q)), l0 = reach(b, null, { fails: true }).filter(n => n.k === 'step' && ownWords(n.t, sc)), l1 = l0.filter(n => n.who !== 'person'), l = l1.length ? l1 : l0; let best = l[0], top = 1;
  for (const n of l) { const s = new Set(cw(`${n.t} ${n.fail || ''}`).filter(x => Q.has(x))).size; if (s > top) { top = s; best = n; } } return best ? ownWords(best.t, sc) : '';
}
// The first case they have heard of that their board breaks on, asked from the first step it meets.
export function brokenCase(sc, R, b) {
  const w = R.work && workOf(R); if (!w || !w.done.design || !w.board.nodes.length) return '';
  for (const c of knownCases(sc, R)) { const r = runCase(w.board, c, { claims: w.claims, reads: w.reads }); if (r.ok) continue;
    const n = b && r.path.map(id => b.nodes.find(x => x.id === id)).find(x => x && x.k === 'step' && ownWords(x.t, sc)); return `${c.item} What does your board do with that${n ? `, starting at "${ownWords(n.t, sc)}"` : ''}?`; }
  return '';
}

/* ---------- the test set and the call ---------- */
const rowsOf = e => { const l = named(e), r = e.result && Array.isArray(e.result.rows) ? e.result.rows : null; return l.map((s, k) => ({ t: s.t, n: +s.n, out: !!s.out, k, ...(r && r[k] ? { n: +r[k].n, ok: +r[k].ok } : {}) })); };
const ran = r => r.ok !== undefined && r.n > 0;
export function evalQ(sc, R, e) {
  if (!e) return ''; const rows = rowsOf(e).map(r => ({ ...r, q: ownWords(r.t, sc, 9) })), on = rows.filter(r => !r.out), N = total(e), bar = +e.bar.pct || 0; if (!rows.some(r => r.q)) return '';
  const kept = rows.find(r => r.out && r.q), P = (k, l) => pick(sc, R, 'ev' + k, l);
  if (kept) return P('out', [`You kept "${kept.q}" with people. How does the system know one when it comes in?`, `"${kept.q}" stays with people for now. What happens when one of those slips through looking ordinary?`]);
  // The pile the call is about: the one their reason names, else the one that came out lowest.
  const done = on.filter(r => ran(r) && r.q), why = new Set(cw(e.why)), low = done.slice().sort((a, b) => a.ok / a.n - b.ok / b.n)[0], about = done.find(r => { const t = cw(r.t); return t.length && t.filter(x => why.has(x)).length * 2 >= t.length; }) || low;
  const judged = e.grader === 'model' && !(+e.check > 0) ? [`A model marks "${(low || rows.find(r => r.q)).q}" and nobody checks its marking. How would you find out it was wrong?`] : [];
  if (!low) return P('set', [...judged, ...(rows.length > 1 && rows[0].q ? [`"${rows[0].q}" is ${rows[0].n} of your ${N} cases. Why that many?`] : [`Your whole set is "${rows.find(r => r.q).q}". What kind of case isn't in it?`])]);
  const at = r => `"${r.q}" at ${r.ok} of ${r.n}`;
  if (e.call === 'ship') return P('ship', [...judged, ...(low.ok < low.n ? [`You called it ready to ship with ${at(low)}. Who gets the wrong ones, and what happens next?`, `You're shipping with ${at(low)}. How will you hear about the wrong ones once it's live?`] : [`You called it ready to ship with ${at(low)}. What kind of case isn't in there?`]), ...(bar && range(N, N)[0] < bar ? [`Your bar is ${bar}% and your set is ${N} cases, "${low.q}" among them. How different could a second run come out?`] : [])]);
  if (e.call === 'hold') return P('hold', [...judged, `You're holding it back with ${at(about)}. What would have to change before you'd say yes?`, `You're holding it back over ${at(about)}. What do you tell the customer they get in the meantime?`]);
  if (e.call === 'more') return P('more', [...judged, `You want to label more first, with ${at(about)}. How many more cases, and what result would settle it?`, `You want more cases before you decide. "${about.q}" stands at ${about.ok} of ${about.n}. What number would change your mind either way?`]);
  return P('none', [...judged, `"${low.q}" came out ${low.ok} of ${low.n}. What did the wrong ones have in common?`]);
}

/* ---------- what a question points at ---------- */
export const quotes = q => [...String(q || '').matchAll(/["“]([^"“”]+)["”]/g)].map(m => m[1].trim()).filter(Boolean);
const EVQ = /\bat \d+ of \d+|\d+ of (your )?\d+|\b(your (test )?set|eval|examples?|label\w*|marks|marking|your bar|holding it back|ready to ship|shipping|with people)\b/i;
// { node } a piece on their board, { evals: true, k } a pile in their set (k null: the whole of it), each with the words it
// quoted, or null. Worked out from the question, so a saved round and one from the server point the same way.
export function probeAt(R, q) {
  const w = R.work && typeof R.work === 'object' ? workOf(R) : null; if (!w) return null; const l = quotes(q), ev = EVQ.test(q), low = t => String(t || '').trim().replace(/\s+/g, ' ').toLowerCase();
  const node = () => { for (const x of l) { const n = drawn(w.board) && (w.board.nodes.find(n => low(n.t) === low(x)) || (x.length > 3 && w.board.nodes.find(n => low(n.t).startsWith(low(x))))); if (n) return { node: n.id, said: x }; } return null; };
  const pile = () => { const s = named(w.evals); for (const x of l) { const k = s.findIndex(p => low(p.t) === low(x) || (x.length > 3 && low(p.t).startsWith(low(x)))); if (k >= 0) return { evals: true, k, said: x }; } return null; };
  return (ev ? pile() || node() : node() || pile()) || (ev && w.done.evals && named(w.evals).length ? { evals: true, k: null } : null);
}
// The piece a question names, in full: its own card shows it, since the board scrolls away above the answer.
export const pieceShown = (R, at) => { const n = at && at.node && at.said && workOf(R).board.nodes.find(x => x.id === at.node); return n ? { t: n.t, k: n.k, who: n.who || null, fail: String(n.fail || '').trim() } : null; };
// The row of numbers a question about the set shows: { t, n, ok, bar, call } (ok missing until version one has run).
export function exhibit(R, at) {
  if (!at || !at.evals) return null; const e = workOf(R).evals, rows = rowsOf(e), r = rows[at.k], sum = f => rows.reduce((a, x) => a + (f(x) || 0), 0);
  const one = r || { t: 'All of it', n: sum(x => x.n), ...(rows.length && rows.every(ran) ? { ok: sum(x => x.ok) } : {}) }; return one.n ? { ...one, bar: +e.bar.pct || null, call: e.result ? e.call : null, sum: !r } : null;
}
// Sam's first line: what they see on the board, and the call.
export function samOpens(R, judge) {
  const w = R.work && typeof R.work === 'object' ? workOf(R) : null, n = w && drawn(w.board) ? w.board.nodes.length : 0, m = n ? w.board.nodes.filter(x => x.who === 'model').length : 0, p = n ? w.board.nodes.filter(x => x.who === 'person').length : 0;
  const num = x => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'][x] || String(x), cap = s => s[0].toUpperCase() + s.slice(1), call = w && w.evals.result ? { ship: 'you called it ready to ship', more: 'you want more labels first', hold: "you're holding it back" }[w.evals.call] : '';
  const seen = n ? `${cap(num(n))} piece${n === 1 ? '' : 's'} on your board, ${num(m)} for a model and ${num(p)} for a person${call ? `, and ${call}` : ''}. ` : call ? `${cap(call)}. ` : '', q = (R.probes || []).length;
  return `${seen}${seen ? '' : 'Before you walk this into the room, '}${seen ? cap(num(q)) : num(q)} question${q === 1 ? '' : 's'}${judge ? ' and one about the judge' : ''}${seen ? ' before you walk it into the room' : ''}. Answer like you would to the customer.`;
}
