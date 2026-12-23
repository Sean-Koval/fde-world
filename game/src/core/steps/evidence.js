// The evidence wall: everything the player heard, as cards to sort before framing the problem. No DOM.
//   solid      somebody counted it, or does it every day
//   unchecked  somebody believes it, or it was said in general
//   beside     true, but not what this is about
// The sort is never marked on screen. A card shows only what was said and by whom, so nothing on it says which pile it's for.
import { factOf } from '../round-state.js';

export const BINS = [['solid', 'Solid', 'Counted, or somebody lives it every day'], ['unchecked', 'Unchecked', 'Somebody believes it. Nobody has shown it'], ['beside', 'Beside the point', 'May be true. Not what this is about']];
const clip = (t, n = 190) => { const s = String(t || '').replace(/\s+/g, ' ').trim(); if (s.length <= n) return s; const h = s.slice(0, n), e = Math.max(h.lastIndexOf('. '), h.lastIndexOf('? ')); return e > n * 0.45 ? h.slice(0, e + 1) : h.replace(/\s+\S*$/, '') + '…'; };
const KEEP = ['fact', 'follow', 'herring', 'partial', 'broad', 'shift'];
// Cards in the order the player heard them: [{ id, who, t, src }]. who null means the brief.
export function evidenceCards(sc, R) {
  const out = [], seen = new Set(), put = (id, who, t, l) => { const k = String(t).slice(0, 60); if (!t || seen.has(k)) return; seen.add(k); out.push({ id, who, t: clip(t), ...(l ? { i: l.i } : {}) }); };
  ((sc.brief && sc.brief.public_numbers) || []).forEach((n, k) => put('n' + k, null, n));
  // a finding heard again is the same card
  let soft = 0; const told = new Set(); for (const l of R.log || []) { if (!KEEP.includes(l.kind)) continue; if (l.id && ['fact', 'follow', 'herring'].includes(l.kind)) { const k = l.kind + ':' + l.id; if (told.has(k)) continue; told.add(k); } if (['partial', 'broad'].includes(l.kind) && ++soft > 4) continue; put('l' + l.i, l.to, l.a, l); }
  return out.slice(0, 18);
}
// How much each pile is worth for a card, 0 to 1, and how far a card backs a problem statement.
function truth(sc, R, c) {
  if (c.who === null) return { solid: 1, beside: 0.7, unchecked: 0.2, pin: 0.4 };
  const l = (R.log || []).find(x => x.i === c.i) || {}, f = l.id ? factOf(sc, String(l.id)) : (l.hits || [])[0] ? factOf(sc, l.hits[0]) : null;
  if (l.kind === 'herring') return { solid: 0.4, beside: 1, unchecked: 0.4, pin: 0 };
  if (l.kind === 'partial' || l.kind === 'broad') return { solid: 0, beside: 0.6, unchecked: 1, pin: 0 };
  if (l.kind === 'shift') return { solid: 1, beside: 0.3, unchecked: 0.5, pin: 0.5 };
  const k = f && f.kind; if (k === 'misbelief') return { solid: 0, beside: 0.4, unchecked: 1, pin: 0 };
  return { solid: 1, beside: k === 'bonus' ? 0.8 : k === 'important' ? 0.4 : 0.1, unchecked: 0.2, pin: k === 'critical' ? 1 : k === 'important' ? 0.7 : k === 'trap' ? 0.5 : 0.3 };
}
// { sort, pins } each 0 to 1, or null when nothing was sorted. pins is scored against the best three they had.
export function readEvidence(sc, R, w) {
  const cards = evidenceCards(sc, R), e = w.evidence, done = cards.filter(c => e.bins[c.id]); if (!done.length) return null;
  const T = Object.fromEntries(cards.map(c => [c.id, truth(sc, R, c)])), avg = l => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length);
  // Each pile counts the same, so putting everything in one pile can't score well.
  const by = {}; for (const c of done) { const t = T[c.id], best = ['solid', 'beside', 'unchecked'].reduce((a, b) => t[b] > t[a] ? b : a), was = (e.first || {})[c.id]; (by[best] = by[best] || []).push(was ? 0.7 * t[was] + 0.3 * t[e.bins[c.id]] : t[e.bins[c.id]]); } // the first go counts most: a card moved after a hint earns a little back
  const best = Object.values(T).map(t => t.pin).sort((a, b) => b - a).slice(0, 3).reduce((a, b) => a + b, 0), got = e.pins.filter(p => T[p]).reduce((a, p) => a + T[p].pin, 0);
  return { sort: avg(Object.values(by).map(avg)) * done.length / cards.length, pins: best ? Math.min(1, got / best) : e.pins.length ? 0.5 : 0, n: cards.length, wrong: done.filter(c => T[c.id][e.bins[c.id]] < 0.5).map(c => c.id) };
}
