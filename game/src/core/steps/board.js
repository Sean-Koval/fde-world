// The design board: what a player draws on the whiteboard, and what the drawing means. Pure logic, no DOM, so the
// round, Blueprint Works, the server and node tests share one model. See docs/DESIGN_BOARD.md.
//
// Board = { v: 1, nodes: [node], edges: [edge], never: [text], trade: 'what was given up, and for what', n: next id }
//   node: { id, k, t, x, y, tx, ty, ... }   x, y are board units (BW x BH); tx, ty the same piece on a phone held upright
//     (TW wide, as tall as it needs); t is the player's own words
//     k 'in'    where work arrives           k 'out'  where a result leaves (a reply, a decision, a hand-off)
//     k 'sys'   a system or store of theirs  k 'step' something happens here
//     step only: who 'rules' | 'model' | 'person' | null (null until the player says), fail (what happens when it breaks)
//     out only: by (how soon it has to get there, in the player's words)
//     model only: size 'small' | 'mid' | 'large' | null, loop true (it picks its own next look-up) with max (step limit),
//                 calls (a month), tin, tout (tokens in and out per call), same (of tin, how many are the same every call,
//                 so cached), batch (nobody waits, half price)
//   edge: { id, a, b, v, l, f }     a and b are node ids; v 'reads' | 'writes' only when b is a system (null until the
//     player says); l the arrow's words ("if something is missing"); f true: the way out when a fails
export const BW = 1240, BH = 640, NW = 164, NH = 66, TW = 362;
export const KINDS = { in: 'Comes in', step: 'Step', sys: 'Their system', out: 'Goes out' };
export const WHOS = { rules: 'Rules or code', model: 'Model', person: 'Person' };
export const MAX_NODES = 16, MAX_NEVER = 4;
export const PRICE = { small: [0.8, 4], mid: [3, 15], large: [15, 75] }; // dollars per million tokens, in and out

export const emptyBoard = () => ({ v: 1, nodes: [], edges: [], never: [], n: 1 });
const str = (v, n = 240) => (typeof v === 'string' ? v.slice(0, n) : '');
const num = v => { const n = Math.round(+v); return Number.isFinite(n) && n > 0 ? Math.min(n, 1e9) : null; };
// Any saved, uploaded or written board, made safe: known kinds, unique ids, arrows between pieces that exist.
export function cleanBoard(b) {
  const out = emptyBoard(), ids = new Set(); if (!b || !Array.isArray(b.nodes)) return out;
  for (const q of b.nodes.slice(0, MAX_NODES)) {
    if (!q || !KINDS[q.k] || !q.id || ids.has(String(q.id))) continue;
    const n = { id: String(q.id).slice(0, 12), k: q.k, t: str(q.t), x: +q.x || 0, y: +q.y || 0 }; if (Number.isFinite(+q.tx) && Number.isFinite(+q.ty)) { n.tx = +q.tx; n.ty = +q.ty; } ids.add(n.id);
    if (q.k === 'step') {
      n.who = WHOS[q.who] ? q.who : null; n.fail = str(q.fail);
      if (n.who === 'model') { n.size = PRICE[q.size] ? q.size : null; n.loop = !!q.loop; n.max = num(q.max); n.calls = num(q.calls); n.tin = num(q.tin); n.tout = num(q.tout); n.same = num(q.same); n.batch = !!q.batch; }
    }
    if (q.k === 'out') n.by = str(q.by, 80);
    out.nodes.push(n);
  }
  let k = 1; const seen = new Set();
  for (const e of Array.isArray(b.edges) ? b.edges.slice(0, 40) : []) {
    const a = String(e.a), c = String(e.b); if (!ids.has(a) || !ids.has(c) || a === c || seen.has(`${a}>${c}>${!!e.f}`)) continue; seen.add(`${a}>${c}>${!!e.f}`); // one ordinary arrow and one for when it breaks
    const sys = out.nodes.find(n => n.id === c).k === 'sys';
    out.edges.push({ id: String(e.id || 'e' + k++), a, b: c, v: sys && ['reads', 'writes'].includes(e.v) ? e.v : null, l: str(e.l, 80), f: !!e.f });
  }
  if (typeof b.trade === 'string') out.trade = str(b.trade, 300); if (b.src) out.src = String(b.src).slice(0, 12);
  out.never = (Array.isArray(b.never) ? b.never : []).slice(0, MAX_NEVER).map(t => str(t));
  out.n = Math.max(+b.n || 1, ...out.nodes.concat(out.edges).map(q => (+String(q.id).replace(/\D/g, '') || 0) + 1));
  return out;
}
export const nodeOf = (b, id) => b.nodes.find(n => n.id === id) || null;
export const drawn = b => !!b && Array.isArray(b.nodes) && b.nodes.length > 0;

/* ---------- edits (each returns the piece it touched) ---------- */
export function addNode(b, k, p = {}) {
  if (b.nodes.length >= MAX_NODES || !KINDS[k]) return null;
  const n = { id: 'n' + b.n++, k, t: '', ...freeSpot(b, p.after), ...(k === 'step' ? { who: null, fail: '' } : {}), ...p }; delete n.after;
  if (n.k === 'step' && n.who === 'model') Object.assign(n, { size: null, loop: false, max: null, calls: null, tin: null, tout: null, same: null, batch: false, ...n });
  b.nodes.push(n); return n;
}
export function setWho(n, who) {
  if (!n || n.k !== 'step' || !WHOS[who]) return; n.who = who;
  if (who === 'model') for (const [k, v] of Object.entries({ size: null, loop: false, max: null, calls: null, tin: null, tout: null, same: null, batch: false })) if (n[k] === undefined) n[k] = v;
}
export function addEdge(b, a, c, p = {}) {
  const A = nodeOf(b, a), B = nodeOf(b, c); if (!A || !B || a === c || A.k === 'out') return null;
  if (A.k === 'sys' && B.k !== 'sys') return addEdge(b, c, a, { v: 'reads', ...p }); // an arrow out of a system is a read
  if (B.k === 'in') return null;
  const all = b.edges.filter(e => e.a === a && e.b === c), was = 'f' in p ? all.find(e => e.f === !!p.f) : all[0];
  if (was && ('f' in p || 'v' in p || A.k !== 'step' || B.k === 'sys' || all.length > 1)) { Object.assign(was, p); return was; }
  if (was) p = { ...p, f: !was.f }; // a second arrow between the same two pieces is the way it goes when the first one breaks
  const e = { id: 'e' + b.n++, a, b: c, v: null, l: '', f: false, ...p }; b.edges.push(e); return e;
}
export function removePiece(b, id) {
  b.nodes = b.nodes.filter(n => n.id !== id); b.edges = b.edges.filter(e => e.id !== id && e.a !== id && e.b !== id);
}
// The first open spot: right of the last piece, else the next free cell.
const CX = 257, CY = 116, hit = (b, x, y, id) => b.nodes.some(n => n.id !== id && Math.abs(n.x - x) < NW + 8 && Math.abs(n.y - y) < NH + 8);
export function freeSpot(b, after) {
  const A = after && nodeOf(b, after), t = [];
  if (A) t.push([A.x + CX, A.y], [A.x + CX, A.y + CY], [A.x + CX, A.y - CY], [A.x, A.y + CY], [A.x, A.y - CY]);
  for (let y = 40; y <= BH - NH; y += CY) for (let x = 24; x <= BW - NW; x += CX) t.push([x, y]);
  const p = t.find(([x, y]) => x >= 0 && y >= 0 && x <= BW - NW && y <= BH - NH && !hit(b, x, y));
  return p ? { x: p[0], y: p[1] } : { x: 24, y: 40 };
}
const TROW = 112; // a phone's row: a piece and room for the words on an arrow
// Lay the pieces out by how far each is from where work comes in. tall: for a phone held upright.
export function tidy(b, tall = false) {
  const rank = {}, q = b.nodes.filter(n => n.k === 'in').map(n => n.id); q.forEach(id => { rank[id] = 0; });
  if (!q.length && b.nodes.length) { const f = b.nodes.find(n => n.k !== 'sys') || b.nodes[0]; q.push(f.id); rank[f.id] = 0; }
  while (q.length) { const id = q.shift(); for (const e of b.edges) if (e.a === id && rank[e.b] === undefined && nodeOf(b, e.b).k !== 'sys') { rank[e.b] = rank[id] + 1; q.push(e.b); } }
  let max = Math.max(0, ...Object.values(rank));
  for (const n of b.nodes) if (rank[n.id] === undefined && n.k !== 'sys') rank[n.id] = ++max;
  const rows = {}, main = b.nodes.filter(n => n.k !== 'sys').sort((p, r) => rank[p.id] - rank[r.id] || p.y - r.y), sys = b.nodes.filter(n => n.k === 'sys');
  if (tall) {
    let y = 34; const byRank = {}; main.forEach(n => { (byRank[rank[n.id]] = byRank[rank[n.id]] || []).push(n); });
    for (const r of Object.keys(byRank).map(Number).sort((p, s) => p - s)) { const l = byRank[r]; for (let i = 0; i < l.length; i += 2) { l.slice(i, i + 2).forEach((n, k) => { n.tx = 10 + k * 178; n.ty = y; }); y += TROW; } }
    sys.forEach((n, k) => { n.tx = 10 + (k % 2) * 178; n.ty = y + 12 + Math.floor(k / 2) * 92; });
    return b;
  }
  const PER = 5; main.forEach((n, k) => { // a snake: five to a row, the next row starts again at the left
    const r = rank[n.id]; rows[r] = rows[r] || []; rows[r].push(n); void k; });
  const cols = Object.keys(rows).map(Number).sort((p, r) => p - r), wrap = cols.length > PER, deep = Math.max(1, ...Object.values(rows).map(l => l.length));
  cols.forEach((r, c) => rows[r].forEach((n, k) => { const line = Math.floor(c / PER); n.x = 24 + (c % PER) * CX; n.y = 40 + (wrap ? line * Math.min(deep, 2) + k : k) * CY; }));
  let bottom = Math.max(40, ...main.map(n => n.y)) + CY + 10; if (bottom > BH - NH) bottom = BH - NH;
  const taken = new Set(); // each system sits under the first piece that uses it, or in the nearest gap beside that
  sys.forEach(n => { const by = b.edges.find(e => e.b === n.id), c0 = by ? Math.round((nodeOf(b, by.a).x - 24) / CX) : 0, c = [0, 1, -1, 2, -2, 3, -3, 4, -4].map(d => c0 + d).find(c => c >= 0 && c < PER && !taken.has(c)) ?? 0; taken.add(c); n.x = 24 + c * CX; n.y = bottom; });
  return b;
}

// A phone's open spot: under the last piece, or in the first gap.
export function tallSpot(b, after) {
  const free = (x, y) => !b.nodes.some(n => Math.abs((n.tx ?? -999) - x) < NW + 4 && Math.abs((n.ty ?? -999) - y) < NH + 10), A = after && nodeOf(b, after), t = [];
  if (A && A.ty !== undefined) t.push([10, A.ty + TROW], [188, A.ty + TROW], [188, A.ty]);
  for (let y = 34; y < 2400; y += TROW) t.push([10, y], [188, y]);
  const p = t.find(([x, y]) => free(x, y)) || [10, 34]; return { tx: p[0], ty: p[1] };
}

/* ---------- reading the drawing ---------- */
export const outs = (b, id) => b.edges.filter(e => e.a === id && nodeOf(b, e.b).k !== 'sys');
export const touches = (b, id, v) => b.edges.filter(e => e.a === id && nodeOf(b, e.b).k === 'sys' && (!v || e.v === v));
// Pieces work can reach from where it comes in, in order, following arrows (fail arrows too when asked).
export function reach(b, from, { fails = false, stop = null } = {}) {
  const start = from ? [from] : b.nodes.filter(n => n.k === 'in').map(n => n.id), seen = [], q = start.slice();
  while (q.length) { const id = q.shift(); if (seen.includes(id)) continue; seen.push(id); if (stop && !start.includes(id) && stop(nodeOf(b, id))) continue; for (const e of outs(b, id)) if (fails || !e.f) q.push(e.b); }
  return seen.map(id => nodeOf(b, id)).filter(Boolean);
}
// Every route from a way in to an end (an out, or a piece with nowhere further to go), at most 24.
export function routes(b, { fails = false } = {}) {
  const out = [], walk = (id, path) => {
    if (out.length >= 24 || path.includes(id)) { if (path.length && out.length < 24) out.push(path); return; }
    const p = [...path, id], next = outs(b, id).filter(e => fails || !e.f);
    if (!next.length) { out.push(p); return; } next.forEach(e => walk(e.b, p));
  };
  b.nodes.filter(n => n.k === 'in').forEach(n => walk(n.id, []));
  return out.map(p => p.map(id => nodeOf(b, id)));
}
const steps = (b, who) => b.nodes.filter(n => n.k === 'step' && (!who || n.who === who));
// The shape a drawing has, in the names the grader uses (core/shape.js). '' until there is something to name.
export function shapeName(b) {
  const s = steps(b).filter(n => n.who), m = steps(b, 'model'), loops = m.filter(n => n.loop); if (!s.length) return '';
  if (loops.length) return s.length > loops.length && loops.length === 1 ? 'Workflow with one agent step' : 'Agent with tools';
  if (m.length === 1 && s.length === 1) return 'Single model call';
  if (m.length === 1 && s.length === 2 && steps(b, 'person').length === 1) return 'Human with a drafting assist';
  return 'Fixed workflow';
}
// Other names a reviewer could fairly give the same drawing. One model call with rules or people round it is still one model
// call. A person who gets the work itself, with a model's draft beside it, is a person with an assistant, whatever else is drawn.
export function alsoShapes(b) {
  const m = steps(b, 'model'); if (!m.length || m.some(n => n.loop)) return [];
  const raw = id => b.edges.some(e => e.b === id && nodeOf(b, e.a).k === 'in');
  const helped = m.some(n => { const next = outs(b, n.id).filter(e => !e.f).map(e => nodeOf(b, e.b)); return next.length && next.every(q => q.who === 'person' && raw(q.id)); });
  return [m.length === 1 && 'Single model call', helped && 'Human with a drafting assist'].filter(x => x && x !== shapeName(b));
}
// Dollars a month from the player's own numbers; null until a model step has all of them.
export function costOf(b) {
  const rows = steps(b, 'model').map(n => {
    const p = n.size && PRICE[n.size], same = Math.min(n.same || 0, n.tin || 0), cut = n.batch ? 0.5 : 1; if (!p || !n.calls || !n.tin || !n.tout) return { id: n.id, t: n.t, usd: null, inUsd: null };
    const inUsd = n.calls * ((n.tin - same) + same * 0.1) * p[0] / 1e6 * cut; return { id: n.id, t: n.t, inUsd, usd: inUsd + n.calls * n.tout * p[1] / 1e6 * cut };
  });
  const ready = rows.filter(r => r.usd !== null), total = ready.reduce((s, r) => s + r.usd, 0);
  return { rows, total: ready.length ? total : null, missing: rows.length - ready.length, top: ready.slice().sort((p, r) => r.usd - p.usd)[0] || null, inShare: total ? ready.reduce((s, r) => s + r.inUsd, 0) / total : 0 };
}

/* ---------- the drawing in words: what the card's text fields say, and what a reviewer reads ---------- */
const brief = t => { const s = String(t || '').trim().split(/[,;:(]|\. | so | and then /)[0].trim(), w = s.split(/\s+/); return w.length > 9 ? w.slice(0, 9).join(' ') : s; }; // a piece's name where it is only mentioned
const end = t => { const s = String(t || '').trim(); return !s ? '' : /[.!?]$/.test(s) ? s : s + '.'; };
export const usd = v => '$' + (v >= 100 ? Math.round(v).toLocaleString('en-US') : v.toFixed(2));
// Only what the player drew or wrote: no claim is added that they didn't make.
export function boardText(b) {
  const order = reach(b, null, { fails: true }), rest = b.nodes.filter(n => !order.includes(n)), flow = [], tools = [];
  for (const n of [...order, ...rest]) {
    if (n.k === 'sys' || !String(n.t).trim()) continue;
    const who = n.k === 'step' && n.who ? { rules: 'Rules', model: `${n.size ? n.size.charAt(0).toUpperCase() + n.size.slice(1) + ' model' : 'Model'}${n.loop ? `, picking its own look-ups${n.max ? `, at most ${n.max} steps` : ''}` : ''}`, person: 'Person' }[n.who] + ': ' : n.k === 'in' ? 'In: ' : n.k === 'out' ? 'Out: ' : '';
    const forks = outs(b, n.id).filter(e => e.l && !e.f).map(e => `${e.l}, on to "${brief(nodeOf(b, e.b).t) || 'next'}"`);
    flow.push(end(who + n.t.trim()) + (forks.length ? ' ' + end(forks.join('; ')) : '') + (n.k === 'out' && n.by && n.by.trim() ? ' Has to get there: ' + end(n.by) : '') + (n.fail && n.fail.trim() ? ' If it breaks: ' + end(n.fail) : ''));
  }
  for (const s of b.nodes.filter(n => n.k === 'sys' && n.t.trim())) {
    const use = b.edges.filter(e => e.b === s.id && e.v); if (!use.length) { tools.push(end(s.t)); continue; }
    for (const v of ['reads', 'writes']) { const by = use.filter(e => e.v === v).map(e => brief(nodeOf(b, e.a).t)).filter(Boolean); if (by.length) tools.push(`${s.t.trim()} (${v === 'reads' ? 'read' : 'write'}): ${end(by.join(', '))}`); }
  }
  const c = costOf(b), cost = c.total !== null ? `About ${usd(c.total)} a month: ` + end(c.rows.filter(r => r.usd !== null).map(r => { const n = nodeOf(b, r.id); return `${brief(n.t) || 'model step'}, ${n.calls.toLocaleString('en-US')} times at ${n.tin} tokens in${n.same ? ` (${n.same} the same every time, cached)` : ''} and ${n.tout} out on a ${n.size} model${n.batch ? ', in batches at half price' : ''}, ${usd(r.usd)}`; }).join('; ')) : '';
  if (b.trade && b.trade.trim()) flow.push('Tradeoff: ' + end(b.trade));
  return { flow: flow.join(' '), tools: tools.join(' '), safety: b.never.filter(t => t.trim()).map(t => end(/\b(no|never|not|nobody|nothing|only|can'?t|cannot|don'?t|doesn'?t)\b/i.test(t.trim().split(/\s+/).slice(0, 6).join(' ')) ? t.trim() : 'Never: ' + t.trim())).join(' '), cost, shape: shapeName(b) };
}
// Everything written on or beside the pieces, for a case that asks whether anything does a job.
export const pieceText = (b, n) => [n.t, n.fail, ...b.edges.filter(e => e.a === n.id).map(e => e.l)].filter(Boolean).join('. ');
