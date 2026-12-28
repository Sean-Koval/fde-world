// A floor after dark, as two pictures laid over it: the shade (multiplied) and the lamps' light (added). Light stays in the
// room it is in: it reaches the walls round it, goes through an open plan, stops at a wall and at a doorway. No Phaser here.
//   nightLight(g, { dark, lamps: [[x, y, r, strength, 'warm'|'cool'|'room', rx?]], out }) -> { shade, glow, scale }
// g is the parsed plan (bake.js). Positions are world units, 16 to a tile. out(k): is this room under the sky?
import { makeCanvas } from './kit.js';

const U = 16, Q = 4;                       // the shade is drawn at 1 px to 4 units
const COL = { warm: '255,190,104', cool: '132,176,255', room: '255,208,150' };

// A gap in a wall between two rooms: light falls in it but doesn't go on.
function doorway(g, x, y) {
  const back = (a, b) => g.wall(a, b) && !g.isV(a, b), reach = (dx, dy, test) => { for (let k = 1; k <= 4; k++) if (test(x + dx * k, y + dy * k)) return true; return false; };
  return (reach(-1, 0, back) && reach(1, 0, back)) || (reach(0, -1, (a, b) => g.isV(a, b)) && reach(0, 1, (a, b) => g.isV(a, b)) && g.open(x - 1, y) && g.open(x + 1, y) && g.at(x - 1, y) !== g.at(x + 1, y));
}
// Everything the light at this tile can fall on, walls included. Off the plan it is the open ground round about.
export function litTiles(g, x0, y0) {
  const seen = new Set(), key = (x, y) => (y + 8) * 4096 + x + 64, inside = g.open(x0, y0), todo = [x0, y0]; // a tile is one number: see tileOf
  if (!inside && g.wall(x0, y0)) { for (const [a, b] of [[0, 1], [0, 2], [0, 3], [-1, 0], [1, 0]]) if (g.open(x0 + a, y0 + b)) return litTiles(g, x0 + a, y0 + b); return seen; }
  while (todo.length) {
    const y = todo.pop(), x = todo.pop(), k = key(x, y); if (seen.has(k) || x < -8 || y < -3 || x > g.W + 8 || y > g.H + 5) continue;
    if (inside ? !g.open(x, y) : g.at(x, y) !== ' ') { if (g.wall(x, y) && inside) { seen.add(k); if (!g.isV(x, y) && g.wall(x, y - 1) && !g.isV(x, y - 1)) seen.add(key(x, y - 1)); } continue; }
    seen.add(k); if (inside && doorway(g, x, y) && !(x === x0 && y === y0)) continue;
    todo.push(x + 1, y, x - 1, y, x, y + 1, x, y - 1);
  }
  return seen;
}
export const tileOf = k => [k % 4096 - 64, Math.floor(k / 4096) - 8];
export function nightLight(g, { dark = 0, lamps = [], out = () => false }) {
  const pad = 8, W = (g.W + 2 * pad) * U, H = (g.H + 2 * pad) * U;
  // shade: indoors only. The ground outside and the rooms with no roof were painted in night colours already.
  const [sc, s] = makeCanvas((g.W + 2 * pad) * Q, (g.H + 2 * pad) * Q); const eve = Math.max(0, Math.min(1, (dark - 0.25) / 0.45)), at = (a, b) => Math.round(a + (b - a) * eve); // a warm dimness at dusk, blue by night
  s.fillStyle = `rgba(${at(128, 58)},${at(96, 63)},${at(120, 122)},${0.16 + dark * 0.36})`;
  for (let y = 0; y < g.H; y++) for (let x = 0; x < g.W; x++) { const k = g.at(x, y); if (k === ' ' || (k !== '#' && out(k))) continue; s.fillRect((x + pad) * Q, (y + pad) * Q, Q, Q); if (k === '#' && !g.wall(x, y - 1) && (g.at(x, y - 1) === ' ' || out(g.at(x, y - 1)))) s.fillRect((x + pad) * Q, (y + pad) * Q - 2, Q, 2); if (k === '#' && g.at(x, y + 1) === ' ') s.fillRect((x + pad) * Q, (y + pad + 1) * Q, Q, 1); }
  const [gc, c] = makeCanvas(W / 2, H / 2), reach = new Map(); c.scale(0.5, 0.5); c.translate(pad * U, pad * U); c.globalCompositeOperation = 'lighter';
  for (const [x, y, r, a, kind = 'warm', ry = r] of lamps) {
    const tx = Math.floor(x / U), ty = Math.floor(y / U), k = tx + ',' + ty; if (!reach.has(k)) reach.set(k, litTiles(g, tx, ty)); const tiles = reach.get(k); if (!tiles.size) continue;
    c.save(); c.beginPath(); for (const t of tiles) { const a1 = t % 4096 - 64, b1 = Math.floor(t / 4096) - 8; if (Math.abs(a1 * U + 8 - x) < r + 24 && Math.abs(b1 * U + 8 - y) < ry + 24) c.rect(a1 * U, b1 * U, U, U); } c.clip();
    c.translate(x, y); c.scale(1, ry / r); const q = c.createRadialGradient(0, 0, 0, 0, 0, r), col = COL[kind]; q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(0.35, `rgba(${col},${a * 0.5})`); q.addColorStop(0.7, `rgba(${col},${a * 0.14})`); q.addColorStop(1, `rgba(${col},0)`);
    c.fillStyle = q; c.fillRect(-r, -r, 2 * r, 2 * r); c.restore();
  }
  return { shade: sc, glow: gc, shadeScale: U / Q, glowScale: 2, x: -pad * U, y: -pad * U };
}
