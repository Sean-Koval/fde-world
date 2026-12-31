// What grows by itself outdoors: tall grass, ferns, reeds and wildflowers in drifts on the lawns, along the banks and
// under the trees, and the depth of the forest behind the border trees. Pure, so tests/world/greenery.test.mjs can check
// it. Nothing here blocks anyone: you walk through it, and it never grows on paving, by a door or on the rails.
import { rnd, noises, at } from './ground/noise.js';
import { lotBoxes, PROP_META, promTile } from './citymap.js';

const T = 16;
const lawn = (n) => !!n && n.startsWith('grass') && !n.startsWith('grass_dark');
const hard = (n) => !!n && !n.startsWith('grass') && !n.startsWith('water') && n !== 'path';

export function greenery(map) {
  const { W, H, ground: g, props = [], lots = [], ok } = map, out = [], nz = noises();
  const tile = (x, y) => g[Math.max(0, Math.min(H - 1, y))][Math.max(0, Math.min(W - 1, x))];
  const boxes = props.map((p) => { const m = PROP_META[p.name]; if (!m) return { x: p.x - 10, y: p.y - 10, w: 20, h: 12 }; return { x: p.x - m.a[0] * m.w + m.c[0], y: p.y - m.a[1] * m.h + m.c[1], w: m.c[2], h: m.c[3] }; });
  for (const l of lots) { const b = lotBoxes(l); if (b) boxes.push(b.footprint, b.apron, { x: b.sprite.x, y: b.footprint.y, w: b.sprite.w, h: b.sprite.y + b.sprite.h - b.footprint.y }); }
  const clear = (x, y, near) => !boxes.some((b) => x > b.x - (near ? 5 : 7) && x < b.x + b.w + (near ? 5 : 7) && y > b.y - (near ? 0 : 3) && y < b.y + b.h + (near ? 2 : 9));
  const beds = new Set(); for (const p of map.promenades || []) for (const [a, b] of p.runs) for (let t = a; t <= b; t++) beds.add(promTile(p, t, 1).join());
  for (const b of [...(map.borders || []), ...(map.wideBeds || [])]) beds.add(b.join());   // and so have the garden borders
  const add = (kind, x, y, near) => { if (clear(x, y, near)) out.push({ name: 'wild_' + kind, x: Math.round(x), y: Math.round(y) }); };
  // how far a lawn tile is from anything: wide open grass gets more growing in it, so no part of a green lies bare
  const lone = (x, y) => { for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (!lawn(tile(x + a, y + b))) return false; const px = x * T + 8, py = y * T + 8; return !boxes.some((b) => px > b.x - 26 && px < b.x + b.w + 26 && py > b.y - 26 && py < b.y + b.h + 26); };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const n = tile(x, y), r = (k) => rnd(x, y, 300 + k), px = x * T, py = y * T;
    if (ok && !ok(x, y)) continue;
    if (beds.has(`${x},${y}`)) {                               // the planting strips: a border of low flowers, one kind to a bed
      if (!lawn(n)) continue;
      const kind = 'border_' + 'abc'[Math.floor(rnd(x >> 3, y >> 2, 8) * 3)];
      const bed = (a, b) => beds.has(`${x + a},${y + b}`), [w, e, u, d] = [bed(-1, 0), bed(1, 0), bed(0, -1), bed(0, 1)]; // a bed narrows to its ends: stay off the kerb there
      for (const [k, dx, dy] of [[0, 4, 8], [1, 12, 11], [2, 7, 14]]) {
        const x0 = w ? 0 : 6, x1 = e ? 16 : 10, y0 = u ? 2 : 6, y1 = d ? 16 : 14;
        if (r(40 + k) < 0.88) add(kind, px + x0 + (x1 - x0) * dx / 16 + r(43 + k) * 2 - 1, py + y0 + (y1 - y0) * dy / 16 + r(46 + k) * 2 - 1, 1);
      }
      continue;
    }
    const wet = [[0, 1], [0, -1], [1, 0], [-1, 0]].some(([a, b]) => tile(x + a, y + b).startsWith('water'));
    if (n.startsWith('grass_dark')) { if (r(1) < 0.55) add(r(2) < 0.65 ? 'fern' : 'grass', px + 3 + r(3) * 10, py + 6 + r(4) * 9); continue; }
    if (!lawn(n)) continue;
    if (wet) { for (let k = 0; k < 2; k++) if (r(k + 5) < 0.8) add('reed', px + 3 + r(k + 7) * 10, py + 5 + r(k + 9) * 10); continue; }
    const kerb = [[0, 1], [0, -1], [1, 0], [-1, 0]].some(([a, b]) => hard(tile(x + a, y + b)));
    const drift = at(nz.big, x * 13 + 70, y * 13 + 31) / 255, kind = ['flowers', 'flowers_b', 'flowers_c'][Math.floor(rnd(x >> 3, y >> 3, 7) * 3)];
    const wide = lone(x, y);
    if (kerb && drift > 0.4 && r(11) < 0.5) add(r(12) < 0.7 ? kind : 'grass', px + 4 + r(13) * 8, py + 7 + r(14) * 7);  // borders along the walks
    else if (drift > (wide ? 0.4 : 0.52)) {                    // meadows: thin at the rim, thick with one kind of flower in the middle
      const thick = Math.min(1, (drift - (wide ? 0.38 : 0.52)) / 0.2);
      for (let k = 0; k < (wide ? 4 : 3); k++) if (r(20 + k) < thick * (k ? (wide ? 0.72 : 0.55) : 0.85)) add(r(24 + k) < (wide ? 0.55 : 0.35) + thick * 0.3 ? kind : 'grass', px + 2 + r(28 + k) * 12, py + 4 + r(36 + k) * 11);
    }
    else if (r(19) < 0.05) add('grass', px + 3 + r(20) * 10, py + 6 + r(21) * 9);
  }
  return out;
}

// The forest behind the border trees: more trunks and crowns in the last two tiles of the map, so the edge reads as
// the start of deep woods rather than one row of trees. Only on the woods' own tiles, clear of every way out.
export function forest(map) {
  const { W, H, ground: g } = map, out = [], dark = (x, y) => (g[Math.max(0, Math.min(H - 1, y))]?.[x] || 'grass_dark').startsWith('grass_dark');
  const open = (x, y, d) => { for (let a = -d; a <= d; a++) for (let b = -1; b <= 3; b++) { const X = x + a, Y = y + b; if (X >= 0 && X < W && Y >= 0 && Y < H && !dark(X, Y) && (X < 2 || Y < 2 || X > W - 3 || Y > H - 3)) return true; } return false; };
  const put = (x, y, k) => { if (!open(Math.floor(x), Math.floor(Math.min(H - 1, y)), 2)) out.push({ name: rnd(Math.round(x * 3), Math.round(y * 3), k) < 0.5 ? 'tree_pine' : 'tree_round', x: Math.round(x * T), y: Math.round(y * T) }); };
  for (let x = 0; x <= W; x += 1.15) if (dark(Math.min(W - 1, Math.floor(x)), 0)) put(x + rnd(x * 20, 1, 5) * 0.6, (Math.round(x / 1.15) % 2 ? 0.35 : 0.95) + rnd(x * 20, 2, 5) * 0.4, 9);
  for (let y = 2; y < H + 1; y += 1.6) { if (dark(0, Math.floor(Math.min(H - 1, y)))) put(0.1 + rnd(1, y * 5, 5) * 0.4, y, 10); if (dark(W - 1, Math.floor(Math.min(H - 1, y)))) put(W - 0.2 - rnd(2, y * 5, 5) * 0.4, y, 11); }
  if (dark(4, H - 1)) for (let x = 0.6; x <= W; x += 1.7) if (dark(Math.min(W - 1, Math.floor(x)), H - 1)) put(x + rnd(x * 2, 3, 5) * 0.7, H + 0.35 + rnd(x * 2, 4, 5) * 0.4, 12);
  return out;
}
