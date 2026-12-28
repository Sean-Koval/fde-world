// What the hands need on the two boards of a round: what a drawing still wants, where a dragged piece settles, which arrow
// a dropped piece lands on, and the order of the cards on the plan. Structure only: nothing here knows what a good answer
// is, and nothing here is graded. Pure logic, no DOM.
import { nodeOf, outs, touches, reach, addNode, addEdge, tidy, NW, NH, BW, BH, KINDS } from './board.js';

const full = t => !!String(t || '').trim();
const short = (t, n = 30) => { const s = String(t || '').trim(); return s.length > n ? s.slice(0, n - 1).replace(/[\s,.;:]+\S*$/, '') + '…' : s; };
const called = n => (full(n.t) ? `"${short(n.t)}"` : 'this piece');
// The first unfinished thing on a drawing: { k, at: piece or arrow id | null, t: what to say about it }, or null when every
// piece has words and an arrow. It never says whether the drawing is right.
export function boardNext(b) {
  const ns = b.nodes; if (!ns.length) return { k: 'start', at: null, t: 'Add what comes in first, then what happens to it.' };
  const blank = ns.find(n => !full(n.t)); if (blank) return { k: 'words', at: blank.id, t: blank.k === 'in' ? 'Say what comes in, and from whom.' : blank.k === 'sys' ? 'Say which of their systems this is.' : blank.k === 'out' ? 'Say what goes out, and to whom.' : 'Say what happens at this piece.' };
  if (!ns.some(n => n.k === 'in')) return { k: 'in', at: null, t: 'Nothing starts this yet. Add what comes in.' };
  if (!ns.some(n => n.k === 'step')) return { k: 'step', at: null, t: 'Now add what happens to it.' };
  const got = reach(b, null, { fails: true }), loose = ns.find(n => (n.k === 'sys' ? !b.edges.some(e => e.b === n.id) : !got.includes(n)));
  if (loose) return { k: 'loose', at: loose.id, t: loose.k === 'sys' ? `Nothing uses ${called(loose)} yet. Draw an arrow to it.` : `Nothing leads to ${called(loose)} yet. Draw an arrow to it.` };
  const ask = b.edges.find(e => !e.v && nodeOf(b, e.b).k === 'sys'); if (ask) return { k: 'ask', at: ask.id, t: `Does this arrow read ${called(nodeOf(b, ask.b))}, or change it?` };
  const stop = got.find(n => (n.k === 'in' || (n.k === 'step' && n.who !== 'person')) && !outs(b, n.id).length && !touches(b, n.id, 'writes').length);
  return stop ? { k: 'stop', at: stop.id, t: `It stops at ${called(stop)}. What happens next?` } : null;
}

const clamp = (v, m) => Math.max(4, Math.min(m - 4, v));
// Where a piece settles while it is dragged: in line with another piece when it is close to one, else on the dots of the
// board. gx and gy are the lines to draw. free: the player holds Alt and wants it exactly there.
export function settleAt(b, id, x, y, { free = false, near = 9, X = 'x', Y = 'y', w = BW, h = BH } = {}) {
  x = clamp(x, w - NW); y = clamp(y, h - NH); if (free) return { x: Math.round(x), y: Math.round(y), gx: null, gy: null };
  const best = (v, k) => { let p = null; for (const n of b.nodes) if (n.id !== id && Math.abs(n[k] - v) <= near && (!p || Math.abs(n[k] - v) < Math.abs(p.v - v))) p = { v: n[k], n }; return p; };
  const px = best(x, X), py = best(y, Y), dot = (v, m) => clamp(Math.round(v / 12) * 12, m);
  return { x: px ? px.v : dot(x, w - NW), y: py ? py.v : dot(y, h - NH), gx: px ? px.v + NW / 2 : null, gy: py ? py.v + NH / 2 : null };
}
const covers = (b, id, x, y, X, Y) => b.nodes.some(n => n.id !== id && Math.abs(n[X] - x) < NW + 6 && Math.abs(n[Y] - y) < NH + 6);
// A piece let go on top of another slides to the nearest clear spot, so nothing is ever hidden.
export function clearSpot(b, id, x, y, { X = 'x', Y = 'y', w = BW, h = BH } = {}) {
  if (!covers(b, id, x, y, X, Y)) return { x, y }; let best = null;
  for (let r = 24; r <= 480; r += 24) { for (let a = 0; a < 16; a++) { const p = clamp(Math.round(x + r * Math.cos(a * Math.PI / 8)), w - NW), q = clamp(Math.round(y + r * Math.sin(a * Math.PI / 8)), h - NH), d = Math.hypot(p - x, q - y); if (!covers(b, id, p, q, X, Y) && (!best || d < best.d)) best = { x: p, y: q, d }; } if (best) break; }
  return best ? { x: best.x, y: best.y } : { x, y };
}
// A new piece at the end of a link that was let go on an empty spot. Returns the piece, or null.
export function linkNew(b, from, k, who, at) {
  const A = nodeOf(b, from); if (!A || A.k === 'out' || k === 'in' || !KINDS[k] || (A.k === 'sys' && k === 'sys')) return null;
  const n = addNode(b, k, { ...(who ? { who } : {}), ...at }); if (!n) return null; addEdge(b, from, n.id); return n;
}
// A piece let go on an arrow goes between its two ends: the words and the way out on failure stay on the first half.
export function splitEdge(b, eid, id) {
  const e = b.edges.find(q => q.id === eid), n = nodeOf(b, id); if (!e || !n || !['step'].includes(n.k) || nodeOf(b, e.b).k === 'sys' || e.a === id || e.b === id) return false;
  const to = e.b; e.b = id; addEdge(b, id, to); return true;
}
// Room for a piece that went between two others: everything after it moves one place along. When the board isn't wide
// enough for that, all of it is laid out again.
export function makeRoom(b, id) {
  const n = nodeOf(b, id), into = b.edges.find(e => e.b === id), on = b.edges.find(e => e.a === id); if (!n || !into || !on) return b; const A = nodeOf(b, into.a), B = nodeOf(b, on.b), STEP = 257;
  if (B.x - A.x >= 2 * NW + 60 || Math.abs(B.y - A.y) >= 2 * NH + 60 || B.x <= A.x) { Object.assign(n, clearSpot(b, id, n.x, n.y)); return b; }
  const by = A.x + 2 * STEP - B.x, late = b.nodes.filter(q => q !== n && q !== A && q.x >= B.x - 4); if (late.some(q => q.x + by > BW - NW)) return tidy(b);
  for (const q of late) q.x += by; Object.assign(n, clearSpot(b, id, Math.min(A.x + STEP, BW - NW - 4), Math.round((A.y + B.y) / 2))); return b;
}

/* ---------- the plan's cards ---------- */
// The order the player put the cards in. It is only for the eye: every other list stays by card number, so sorting cards
// can't change what they say, what they wait on or what they score.
export const cardOrder = (order, n) => { const all = [...Array(n).keys()], o = (Array.isArray(order) ? order : []).filter((k, i, l) => all.includes(k) && l.indexOf(k) === i); return [...o, ...all.filter(k => !o.includes(k))]; };
// Card k goes just before card `before`, or to the end.
export function placeCard(order, n, k, before = null) { const o = cardOrder(order, n).filter(x => x !== k), i = before === null || before === k ? -1 : o.indexOf(before); o.splice(i < 0 ? o.length : i, 0, k); return o; }
// What the card board wants next: { k, card, t } or null. Same promise as boardNext: what is unfinished, never what is wrong.
export function planNext(R, w, L, show, stopped = null) {
  const pl = R.plan, n = L.on.length, name = k => `"${short(pl.parts[k])}"`;
  if (stopped === 'mark') return { k: 'mark', card: null, t: 'First mark what the news stops, at the top of this page.' };
  if (stopped && stopped.length) return { k: 'stopped', card: stopped[0], t: `${name(stopped[0])} is stopped. Rewrite it so it can go ahead, or move it out of Now.` };
  if (!n) return { k: 'words', card: show.length ? show[0] : null, t: 'Write one piece of work on the first card.' };
  if (n < 2) return { k: 'words', card: show.find(k => !full(pl.parts[k])) ?? null, t: 'What else does it take? Write a second card.' };
  if (!L.now.length) return { k: 'now', card: null, t: 'Nothing starts yet. Move the first piece of work to Now.' };
  const bare = L.now.find(x => !x.size); if (bare) return { k: 'size', card: bare.k, t: `How long does ${name(bare.k)} take?` };
  const wait = L.on.find(x => x.st === 'Blocked' && !x.wait); if (wait) return { k: 'wait', card: wait.k, t: `Who or what is ${name(wait.k)} waiting on?` };
  return null;
}
// Lines pasted from somebody's notes: one card each, without their bullets and numbers.
export const pastedCards = t => String(t || '').split(/\r?\n/).map(l => l.replace(/^\s*(?:[-*•–]|\d{1,2}[.)])\s+/, '').trim()).filter(Boolean).map(l => l.slice(0, 220));
