// The small things that make a street look used: a flower barrow, a book cart, tubs, crates, a parked scooter, a chess
// table by the planting; and on open lawns a mossy rock, a fallen log, a bird bath, a picnic. Drawn in
// tools/art/street.py. Everything goes through the map's own placer after the map is finished, so nothing that is there
// moves, and nothing here stands in a lane, before a door, under a sign or on water. A spot that doesn't fit stays empty.
import { rnd } from './ground/noise.js';

const T = 16;
// size, anchor and base, as in tools/art/street.py build() (tests/world/streetset.test.mjs compares them)
export const STREET_META = {
  flower_barrow: { w: 34, h: 36, a: [0.5, 0.9444], c: [3, 26, 28, 8] },
  book_cart: { w: 32, h: 34, a: [0.5, 0.9412], c: [3, 25, 26, 7] },
  aboard_a: { w: 13, h: 18, a: [0.5, 0.8889], c: [2, 12, 9, 4] },
  aboard_b: { w: 13, h: 18, a: [0.5, 0.8889], c: [2, 12, 9, 4] },
  tub_olive: { w: 18, h: 34, a: [0.5, 0.9412], c: [3, 25, 12, 7] },
  tub_ball: { w: 14, h: 22, a: [0.5, 0.9091], c: [3, 14, 8, 6] },
  crates: { w: 26, h: 20, a: [0.5, 0.9], c: [2, 10, 22, 8] },
  news_boxes: { w: 26, h: 20, a: [0.5, 0.9], c: [1, 12, 24, 6] },
  moped_a: { w: 28, h: 22, a: [0.5, 0.9091], c: [3, 14, 22, 6] },
  moped_b: { w: 28, h: 22, a: [0.5, 0.9091], c: [3, 14, 22, 6] },
  chess_table: { w: 30, h: 18, a: [0.5, 0.8889], c: [2, 9, 26, 7] },
  bird_bath: { w: 16, h: 20, a: [0.5, 0.9], c: [4, 13, 8, 5] },
  boulder_a: { w: 24, h: 16, a: [0.5, 0.9375], c: [3, 8, 18, 6] },
  boulder_b: { w: 24, h: 16, a: [0.5, 0.9375], c: [3, 8, 18, 6] },
  log_seat: { w: 30, h: 16, a: [0.5, 0.875], c: [3, 8, 24, 6] },
  picnic: { w: 34, h: 20, a: [0.5, 0.9], c: [2, 5, 30, 12] }, // lies flat: you walk over it
};
export const STREET_TALL = ['flower_barrow', 'book_cart', 'tub_olive']; // tall enough to hide someone behind them
export const isStreetSet = (n) => n in STREET_META;

// What stands beside a bed, by district: [the main thing, what stands next to it]. The first list goes on the bed's
// north side, behind the planting; the second on its south side, in front, so it is all low.
const BACK = {
  financial: [['book_cart', 'tub_ball'], ['tub_olive', 'tub_ball'], ['flower_barrow', 'tub_ball']],
  insurance: [['flower_barrow', 'crates'], ['book_cart', 'aboard_b'], ['tub_olive', 'moped_b']],
  health: [['flower_barrow', 'tub_ball'], ['tub_olive', 'chess_table'], ['book_cart', 'tub_ball']],
  legal: [['book_cart', 'chess_table'], ['tub_olive', 'news_boxes'], ['flower_barrow', 'tub_ball']],
  civic: [['book_cart', 'aboard_a'], ['flower_barrow', 'tub_ball'], ['tub_olive', 'news_boxes']],
};
const FRONT = {
  financial: [['news_boxes', 'aboard_a'], ['moped_a', null], ['chess_table', null]],
  insurance: [['crates', 'aboard_b'], ['moped_b', null], ['news_boxes', null]],
  health: [['chess_table', 'tub_ball'], ['moped_a', null], ['crates', 'aboard_a']],
  legal: [['chess_table', 'tub_ball'], ['news_boxes', null], ['moped_a', null]],
  civic: [['news_boxes', 'aboard_b'], ['crates', 'tub_ball'], ['moped_b', null]],
};
const NARROW = [['tub_olive', 'tub_ball'], ['tub_ball', 'tub_ball'], ['aboard_a', 'tub_ball']]; // down a north-south strip there is one tile of room

// one try at a spot, without a note in the map's list of things it had no room for
const tryPut = (pl, n, x, y) => (!pl.fits || pl.fits(n, x, y) ? pl.place(n, x, y, [[0, 0]], {}, true) : false);
const down = (m) => m.a[1] * m.h - (m.c[1] + m.c[3] / 2);   // from the middle of a thing's base to its anchor
export function dressStreets(pl, { ground: g, W, H, proms, stops, tileOf, districtAt, fronts = [], shut = () => false }) {
  const main = [];                                          // what went where, so the same stall isn't on two corners in a row
  const far = (n, x, y, d) => !main.some((q) => q.n === n && Math.hypot(q.x - x, q.y - y) < d * T) && !main.some((q) => Math.hypot(q.x - x, q.y - y) < 4 * T);
  // the middle of the base at x, y; true if it fits there
  // behind a building nobody sees it
  const hidden = (n, x, y) => fronts.some((f) => x > f.x - STREET_META[n].w / 2 && x < f.x + f.w + STREET_META[n].w / 2 && y > f.y && y < f.y + f.h - 20);
  const paved = (x, y) => { const n = g[y]?.[x]; return !!n && /^(sidewalk|plaza)/.test(n); };
  // no part of a base off the paving, on a lane, a crossing or the rails (the placer only asks about the middle of a tile, and these are small)
  const clear = (n, x, y) => { const c = STREET_META[n].c; for (let b = Math.floor((y - c[3] / 2 - 1) / T); b <= Math.floor((y + c[3] / 2) / T); b++) for (let a = Math.floor((x - c[2] / 2 - 1) / T); a <= Math.floor((x + c[2] / 2) / T); a++) if (!paved(a, b) || shut(a, b)) return false; return true; };
  const put = (n, x, y) => !hidden(n, x, y) && clear(n, x, y) && tryPut(pl, n, Math.round(x), Math.round(y + down(STREET_META[n])));
  for (const p of proms) for (const [a, b] of p.runs) {
    const h = p.axis === 'h';
    for (const o of [0, 2]) {
      const [x0, y0] = tileOf(p, a, o), [x1, y1] = tileOf(p, b, o), k = Math.floor(rnd(x0, y0, 61) * 30);
      if (rnd(x0, y0, 62) < 0.12) continue;                 // some beds stay plain
      const sets = h ? (o ? FRONT : BACK)[districtAt(x0, y0)] || BACK.civic : NARROW;
      done: for (let s = 0; s < sets.length; s++) {
        const [n, by] = sets[(k + s) % sets.length], m = STREET_META[n];
        // along the bed: near its ends first, then toward the middle
        const lo = (h ? x0 : y0) * T + 4, hi = ((h ? x1 : y1) + 1) * T - 4, at = [];
        for (let d = m.c[2] / 2; d <= (hi - lo) / 2; d += 6) at.push(lo + d, hi - d);
        if (k % 2) at.reverse();
        for (const v of at) {
          const x = h ? v : x0 * T + 8, y = h ? y0 * T + (o ? 9 : 7) : v;
          if (!far(n, x, y, 16) || !put(n, x, y)) continue;
          main.push({ n, x, y });
          if (by) for (const side of k % 3 ? [1, -1] : [-1, 1]) { const q = STREET_META[by], g = h ? (m.w + q.w) / 2 - 1 : (m.h + q.h) / 2 - 2; if (h ? put(by, x + side * g, y + 1) : put(by, x, y + side * g)) break; }
          break done;
        }
      }
    }
  }
  // and where a stretch of paving has a wall, a lawn or a bed along its top edge, with room to spare: a stall with its
  // back to it, so you never walk behind one here
  const spots = [];
  for (let y = 3; y < H - 3; y++) for (let x = 3; x < W - 3; x++) if (paved(x, y) && !paved(x, y - 1) && !/^water/.test(g[y - 1][x]) && paved(x - 1, y) && paved(x + 1, y) && paved(x, y + 1) && !stops.some((q) => x >= q.x0 - 2 && x <= q.x1 + 2 && y >= q.y0 - 2 && y <= q.y1 + 2)) spots.push([x, y, rnd(x, y, 64)]);
  spots.sort((p, q) => p[2] - q[2]);
  for (const [tx, ty, r] of spots) {
    const x = tx * T + 8, f = fronts.find((b) => x > b.x - 6 && x < b.x + b.w + 6 && ty * T > b.y && ty * T < b.y + b.h + 20);
    const edge = !f || Math.min(x - f.x, f.x + f.w - x) < 26, sets = (edge ? BACK : FRONT)[districtAt(tx, ty)] || BACK.civic; // across a shop front only low things: it is there to be seen
    for (let s = 0; s < sets.length; s++) {
      const [n, by] = sets[(Math.floor(r * 90) + s) % sets.length], m = STREET_META[n], y = ty * T + m.c[3] / 2 + 3;
      if (!far(n, x, y, 14) || main.some((q) => Math.hypot(q.x - x, q.y - y) < 6 * T) || !put(n, x, y)) continue;
      main.push({ n, x, y });
      for (const side of !by ? [] : r * 1000 % 2 < 1 ? [1, -1] : [-1, 1]) { const q = STREET_META[by]; if (put(by, x + side * ((m.w + q.w) / 2 - 1), ty * T + q.c[3] / 2 + 5)) break; }
      break;
    }
  }
}

// Open lawns: one thing every so often, never two alike close together. busy: boxes to stay clear of.
const LAWN = ['boulder_a', 'log_seat', 'bird_bath', 'picnic', 'boulder_b'];
export function dressLawns(pl, { ground: g, W, H, busy = [] }) {
  const lawn = (x, y) => { const n = g[y]?.[x]; return !!n && n.startsWith('grass') && !n.startsWith('grass_dark'); }, put = [];
  for (let y = 3; y < H - 3; y++) for (let x = 3; x < W - 3; x++) {
    if (rnd(x, y, 71) > 0.34) continue;
    let open = true; for (let b = -1; b <= 1 && open; b++) for (let a = -2; a <= 2; a++) if (!lawn(x + a, y + b)) { open = false; break; }
    if (!open) continue;
    const px = x * T + 8 + Math.round((rnd(x, y, 72) - 0.5) * 8), py = y * T + 10;
    if (put.some((q) => Math.hypot(q.x - px, q.y - py) < 6.5 * T) || busy.some((r) => px > r.x - 14 && px < r.x + r.w + 14 && py > r.y - 8 && py < r.y + r.h + 20)) continue;
    const k = Math.floor(rnd(x, y, 73) * LAWN.length);
    for (let s = 0; s < LAWN.length; s++) {
      const n = LAWN[(k + s) % LAWN.length], m = STREET_META[n], Y = Math.round(py + down(m));
      if (put.some((q) => q.n === n && Math.hypot(q.x - px, q.y - py) < (n === 'bird_bath' ? 34 : 15) * T) || !tryPut(pl, n, px, Y)) continue;
      put.push({ n, x: px, y: py }); break;
    }
  }
}
