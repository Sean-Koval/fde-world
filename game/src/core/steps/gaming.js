// Playing the person who games your number. Three people at this customer each have a way to hit it without helping
// anyone; a guardrail, a wider way of counting or a named assumption catches it. No DOM.
import { rx, words } from '../text.js';

export const guardText = (p, w) => [p.g1, p.g2, p.assume, p.how, p.outs].filter(x => String(x || '').trim()).join('. ') + (w ? '' : '');
const PLAIN = [{ id: 'g0', who: null, t: 'I would count only the easy ones. The hard ones can wait outside the number.', caught_re: 'every|\\ball\\b|total|hard|exclu|count' }];
export const cheatsOf = sc => (sc.steps && sc.steps.cheats) || PLAIN.map(c => ({ ...c, who: sc.cast[0].id }));
// How many different people make those tries: one person can have two of the ideas.
const N = ['no', 'one', 'two', 'three', 'four', 'five'];
export const triers = (sc, cap = false) => { const n = new Set(cheatsOf(sc).map(c => c.who)).size, t = `${N[n] || n} ${n === 1 ? 'person' : 'people'}`; return cap ? t[0].toUpperCase() + t.slice(1) : t; };
// Who gets caught by what is on the card now. reads: ids a model says are caught.
export function catches(sc, p, reads = []) {
  const t = guardText(p); return cheatsOf(sc).filter(c => reads.includes(c.id) || (words(t) >= 2 && rx(c.caught_re).test(t))).map(c => c.id);
}
// Did the player's own cheat name something real: more than a few words, and not a copy of the metric.
export const cheatSaid = (p, w) => { const c = String(w.metric.cheat || '').trim(); return words(c) >= 5 && c.toLowerCase() !== String(p.metric || '').trim().toLowerCase(); };
export function readGaming(sc, w) {
  const m = w.metric, n = cheatsOf(sc).length; if (!m.tries || !Array.isArray(m.caught0)) return null;
  const c0 = m.caught0.length / n, c1 = (m.caught || m.caught0).length / n;
  return { first: c0, last: c1, score: Math.min(1, 0.65 * c0 + 0.35 * c1) };
}
