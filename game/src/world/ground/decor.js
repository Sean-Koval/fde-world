// Small things that lie on the ground: tufts, flowers, leaves, cracks, covers, stones, ferns, snow. Placed by the tile's
// own hash, so a place always looks the same, and thicker in some spots than others (drifts, not confetti).
import { rnd, at } from './noise.js';
import { C } from './materials.js';

const K = { // stamp colours
  a: '#2f6b3f', b: '#4c8a3a', c: '#7fb856', d: '#c4de7c', e: '#256043',
  w: '#ffffff', W: '#e6e7ec', y: '#f5c85a', Y: '#fbe9a6', o: '#e89a3c', r: '#dc6b4e', R: '#b2463f', p: '#f2aebe', P: '#d9779a', v: '#b48ad0', V: '#8c5aa0', u: '#8fc4ee', U: '#5696cb',
  k: '#3b3338', K: '#5c4d4c', s: '#8f8781', S: '#b9b0a4', T: '#d9d1c2', m: '#c98f66', M: '#6a4a38', n: '#4a322b', i: '#9da2b6', I: '#6b7088', j: '#454860', f: '#fff6df',
};
const COL = Object.fromEntries(Object.entries(K).map(([k, v]) => [k, C(v)]));
const FALLEN = ['#e89a3c', '#dc6b4e', '#c06a2b', '#f5c85a', '#b2463f', '#8d6a4c'].map(C);

export const SHAPES = {
  tuft1: ['..d....', '.cd..d.', '.cb.cd.', 'bcb.cb.', '.babcb.', '..aab..'],
  tuft2: ['.d...d..', '.cd.cd.d', 'bcb.cbcd', '.bcbcbcb', '..babab.'],
  tuft3: ['d..d', 'cb.c', 'bbcb', '.aa.'],
  tall1: ['...d.....', '.d.c..d..', '.c.c..c.d', '.cdb.dc.c', 'bcbbccbcb', '.bcbbcbb.', '..baaba..'],
  daisy: ['.w.', 'wyw', '.w.', '.b.'], daisies: ['.w......', 'wyw..w..', '.w..wyw.', '.b...w..', '.ab..b..'],
  butter: ['.y.', 'yoy', '.y.', '.b.'], poppy: ['.rr.', 'rRkr', '.rr.', '..b.', '.ab.'], bell: ['.v.', 'vVv', 'v.v', '.b.', 'ab.'], blue: ['.u.', 'uUu', '.u.', '.b.'], tulipR: ['r.r', 'rrr', 'RrR', '.b.', 'bbc'], tulipP: ['p.p', 'ppp', 'PpP', '.b.', 'bbc'], tulipY: ['y.y', 'yyy', 'oyo', '.b.', 'bbc'],
  lav: ['.v...v.', 'vV.vVv.', '.V.vV.V', 'VvV.V.v', '.b.bbb.', '.bab.b.'],
  clover: ['.cc.cc.', 'cbccbcc', '.ccabc.', '..baa..'],
  mush: ['.rr..', 'rwrr.', 'rrwrr', '.ff..', '.fs.k'], mush2: ['.mm.', 'mTmm', '.ff.'],
  stone1: ['..SSS..', '.STTSs.', 'STTSSss', 'sSSsssk', '.kkkkk.'], stone2: ['.SS.', 'STSs', 'sssk'], pebbles: ['S...S.', 's.S.s.', '..s...', 'S....S', 's....s'],
  crack1: ['k.......', '.kk.....', '...k....', '...kk...', '.....kk.', '......k.'], crack2: ['....k', '...k.', '.kk..', 'k....', '.k...'],
  fern: ['..c...c..', 'd.bc.cb.d', '.bcbcbcb.', 'c.abcba.c', '.bcabacb.', '...aba...'],
  log: ['.kkkkkkkkkkkkk.', 'kMmMMmMMMmMMTmk', 'kMMMmMMmMMMMmTk', 'knnMnnnMnnnMTmk', '.kkkkkkkkkkkkk.'],
  weed: ['.d.', 'cbc', '.a.'],
  cover: ['....jjjjjj....', '..jjIIIIIIjj..', '.jIIjIIjIIjIj.', '.jIjIIjIIjIIj.', 'jIIIIjIIjIIjIj', 'jIjIIIiiIIIjIj', 'jIIjIIiiIIjIIj', 'jIjIIjIIjIIjIj', '.jIIjIIjIIjIj.', '.jIjIIjIIjIIj.', '..jjIIIIIIjj..', '....jjjjjj....'],
  drain: ['jjjjjjjjjjjjjjjj', 'jIkIkIkIkIkIkIkj', 'jIkIkIkIkIkIkIkj', 'jIkIkIkIkIkIkIkj', 'jjjjjjjjjjjjjjjj'],
  snow1: ['..wwww...', '.wwwwwww.', 'wwwwwwwww', '.WWwwwWW.', '...WW....'], snow2: ['.ww.', 'wwww', '.WW.'],
  lily: ['..ccc..', '.cddcc.', 'cddc.bb', 'ccc.bbb', '.bbbbb.'], lilyf: ['..ccpc..', '.cdpwpc.', 'cddcpcbb', 'ccc.bbbb', '.bbbbbb.'],
  reed: ['..m....', '..m..m.', '.dM..Md', '.cb.dbc', '.cbdcb.', 'bcbcbb.', '.babab.'],
  petal: ['p.', '.P'], step: ['..STTTTTTTTTSs..', '.STTTTTTTTTTTSs.', 'STTTTTTTTTTTTTSs', 'STTTTTTTTTTTTSSs', 'sSTTTTTTTTTTSSsk', '.sSSSSSSSSSSssk.', '..kkkkkkkkkkkk..'],
};
export function put(B, x, y, c) { if (x >= 0 && y >= 0 && x < B.w && y < B.h) B.out[y * B.w + x] = c; }
// x, y: art pixels of this map's buffer (top left)
export function stamp(B, s) {
  const rows = SHAPES[s.shape]; if (!rows) return;
  for (let b = 0; b < rows.length; b++) for (let a = 0; a < rows[b].length; a++) { const ch = rows[b][s.flip ? rows[b].length - 1 - a : a]; if (ch !== '.') put(B, s.x + a, s.y + b, s.tint?.[ch] ?? COL[ch]); }
}
const TINT = {
  fall: { a: C('#6b5a2c'), b: C('#8d7c38'), c: C('#c3aa5c'), d: C('#f0dc8c'), e: C('#55542f') },
  winter: { a: C('#4d6b58'), b: C('#6f8d72'), c: C('#a9bfa8'), d: C('#ffffff'), e: C('#4d6b58') },
};
const FLOWERS = {
  spring: ['daisies', 'daisy', 'butter', 'bell', 'blue', 'daisy'], summer: ['daisies', 'daisy', 'butter', 'clover', 'poppy', 'daisy'], fall: ['clover', 'mush2', 'weed'], winter: [],
};
const BEDS = { spring: [['tulipR', 'tulipY'], ['tulipP', 'daisy'], ['bell', 'daisies'], ['tulipY', 'blue']], summer: [['lav', 'lav', 'daisy'], ['poppy', 'butter'], ['blue', 'daisies'], ['lav', 'butter']], fall: [['butter', 'weed'], ['poppy', 'tall1'], ['lav', 'tall1'], ['tall1', 'butter']], winter: [[], [], [], []] };

export function scatter(B) {
  const { W, H, S, X0, Y0, cls, season, nz } = B, tint = TINT[season];
  const winter = season === 'winter', fall = season === 'fall';
  const put1 = (shape, x, y, extra = {}) => stamp(B, { shape, x: Math.round(x), y: Math.round(y), tint, ...extra });
  const hardNear = (x, y) => cls(x - 1, y) === B.HARD || cls(x + 1, y) === B.HARD || cls(x, y - 1) === B.HARD || cls(x, y + 1) === B.HARD;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = cls(x, y), gx = x + X0, gy = y + Y0, px = x * S, py = y * S, r = (k) => rnd(gx, gy, k);
    const drift = at(nz.big, gx * 11 + 40, gy * 11 + 90) / 255;             // where flowers and leaves gather
    if (c === B.LAWN) {
      if (B.bedAt(x, y)) {                                                   // a planting bed: thick, in drifts of two kinds
        const theme = BEDS[season][Math.floor(rnd((gx + gy * 3) >> 3, gy >> 2, 5) * 4)];
        if (B.map.borders?.has(`${gx},${gy}`)) {                                // a garden border: rows of plants, tall ones at the back
          for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const fx = px + 1 + i * 7 + r(j * 4 + i) * 4, fy = py + 2 + j * 6 + r(j * 4 + i + 30) * 3; put1(j < 2 && !winter ? 'tall1' : 'tuft2', fx - 1, fy, { flip: (i + j) % 2 }); if (theme.length) put1(theme[(j + (i >> 1)) % theme.length], fx + 1, fy + 1); else put1(i % 2 ? 'snow2' : 'snow1', fx, fy + 2); }
          continue;
        }
        for (let k = 0; k < 7; k++) { const fx = px + 3 + r(20 + k) * (S - 12), fy = py + 6 + r(40 + k) * (S - 18); put1(k % 2 && !winter ? 'tall1' : 'tuft1', fx, fy, { flip: r(k) < 0.5 }); }
        if (theme.length) for (let k = 0; k < 6; k++) put1(theme[k % theme.length], px + 4 + r(60 + k) * (S - 12), py + 5 + r(80 + k) * (S - 14));
        if (winter) for (let k = 0; k < 3; k++) put1(k % 2 ? 'snow1' : 'snow2', px + 3 + r(50 + k) * 18, py + 5 + r(55 + k) * 18);
        continue;
      }
      const n = Math.floor(r(1) * 2.4);
      for (let k = 0; k < n; k++) put1(['tuft1', 'tuft2', 'tuft3', 'tuft3'][Math.floor(r(k + 2) * 4)], px + r(k + 6) * (S - 9), py + r(k + 9) * (S - 8), { flip: r(k + 3) < 0.5 });
      if (drift > 0.55 && FLOWERS[season].length) { const kinds = FLOWERS[season], first = Math.floor(rnd(gx >> 2, gy >> 2, 8) * kinds.length); for (let k = 0; k < 1 + (drift - 0.5) * 9; k++) if (r(k + 12) < 0.7) put1(kinds[(first + (k % 3 === 2 ? 1 : 0)) % kinds.length], px + r(k + 14) * (S - 8), py + r(k + 24) * (S - 7)); }
      if (r(33) < 0.03) put1(r(34) < 0.5 ? 'stone1' : 'stone2', px + r(35) * 22, py + r(36) * 24, { tint: undefined });
      if (winter && r(37) < 0.5) put1(r(38) < 0.4 ? 'snow1' : 'snow2', px + r(39) * 20, py + r(41) * 24, { tint: undefined });
    } else if (c === B.WOODS) {
      for (let k = 0; k < 2; k++) if (r(k + 2) < 0.6) put1(r(k + 4) < 0.5 ? 'fern' : 'tall1', px + r(k + 6) * (S - 9), py + r(k + 8) * (S - 7), { flip: r(k) < 0.5 });
      if (r(11) < 0.05) put1('log', px + r(12) * 14, py + r(13) * 24, { tint: undefined });
      if (r(14) < 0.07 && !winter) put1(r(15) < 0.5 ? 'mush' : 'mush2', px + r(16) * 24, py + r(17) * 24, { tint: undefined });
    } else if (c === B.GRAVEL) {
      if (r(1) < 0.35) put1('pebbles', px + r(2) * 24, py + r(3) * 24, { tint: undefined });
      for (const [dx, dy, ex, ey] of [[-1, 0, -3, 0], [1, 0, S - 6, 0], [0, -1, 0, -4], [0, 1, 0, S - 5]]) { // grass creeping over the edge
        const q = cls(x + dx, y + dy); if (q !== B.LAWN && q !== B.WOODS) continue;
        for (let k = 0; k < 2; k++) if (r(k + 21 + dx + dy * 3) < 0.7) put1(r(k + 31) < 0.4 ? 'tuft1' : 'tuft3', px + (dx ? ex + r(k + 41) * 4 : r(k + 41 + dy) * 26), py + (dy ? ey + r(k + 51) * 3 : r(k + 51 + dx) * 26), { flip: k === 1 });
      }
    } else if (c === B.HARD && !B.map.noWear?.(gx, gy)) {
      const plank = B.map.ground[y][x].startsWith('floor');
      if (plank) { if (winter && r(3) < 0.25) put1('snow2', px + r(4) * 26, py + r(5) * 26, { tint: undefined }); continue; }
      if (r(1) < 0.045) put1(r(2) < 0.5 ? 'crack1' : 'crack2', px + 6 + r(3) * 16, py + 6 + r(4) * 16, { tint: { k: 0xff000000 | (((B.out[(py + 16) * B.w + px + 16]) & 0xfefefe) >>> 1) + 0x282420 } });
      if (r(5) < 0.007 && !hardNearRail(B, gx, gy)) put1('cover', px + 9, py + 10, { tint: undefined });
      if (!winter && r(6) < 0.05) put1('weed', px + r(7) * 28, py + r(8) * 28);
      const s = cls(x, y + 1), n = cls(x, y - 1);
      if (n === B.LAWN && r(10) < 0.4) put1('tuft3', px + r(11) * 26, py - 2, { flip: r(12) < 0.5 });
      if (s === B.LAWN && r(13) < 0.12) put1('drain', px + 8, py + S - 13, { tint: undefined });
      if (winter && (s !== B.HARD || n !== B.HARD || cls(x - 1, y) !== B.HARD || cls(x + 1, y) !== B.HARD)) for (let k = 0; k < 3; k++) if (r(k + 15) < 0.6) { const e = n !== B.HARD ? [r(k + 18) * 24, 5 + r(k) * 4] : s !== B.HARD ? [r(k + 18) * 24, S - 13 - r(k) * 4] : cls(x - 1, y) !== B.HARD ? [5 + r(k) * 4, r(k + 18) * 26] : [S - 14 - r(k) * 4, r(k + 18) * 26]; put1(k ? 'snow2' : 'snow1', px + e[0], py + e[1], { tint: undefined }); }
    }
    // leaves on everything in fall, thicker in drifts and under trees; blossom in spring near them
    const under = B.map.trees ? treeNear(B, gx, gy) : 0;
    if (fall && c !== B.WATER) { const m = (drift > 0.6 ? 5 : 1.4) + under * 9 - (c === B.HARD ? 1 : 0); for (let k = 0; k < m; k++) { const lx = px + Math.floor(rnd(gx * 3 + k, gy, 61) * S), ly = py + Math.floor(rnd(gx, gy * 3 + k, 62) * S), lc = FALLEN[Math.floor(rnd(lx, ly, 63) * FALLEN.length)]; put(B, lx, ly, lc); put(B, lx + 1, ly, lc); if (k % 2) put(B, lx + (k % 4 ? 1 : 0), ly + 1, lc); else put(B, lx + 2, ly, lc); } }
    if (season === 'spring' && under && c !== B.WATER) for (let k = 0; k < 6 * under; k++) if (rnd(gx + k, gy, 64) < 0.6) put1('petal', px + rnd(gx * 3 + k, gy, 65) * S, py + rnd(gx, gy * 3 + k, 66) * S, { tint: undefined });
  }
}
function hardNearRail(B, x, y) { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (B.map.railSet?.has(`${x + a},${y + b}`)) return true; return false; }
function treeNear(B, x, y) { let n = 0; for (const t of B.map.trees) { const d = Math.hypot(t.x - x - 0.5, (t.y - y - 0.5) * 1.3); if (d < 2) n = Math.max(n, 1 - d / 2.4); } return n; }
