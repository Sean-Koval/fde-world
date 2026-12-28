import { CLOTH, GOLD, SILVER, BRONZE, pick } from './colours.js';
// How each medal looks: ribbon colours, metal, and a small picture for the disc in the display case (12x12 letters,
// see drawMedal). What each one is for lives in core/medals.js.
export const MEDAL_ART = {
  first_strong: { ribbon: ['royal', 'white'], metal: 'gold', star: true, pic: 'star' },
  scope: { ribbon: ['forest', 'cream'], metal: 'silver', pic: 'gate' },
  injection: { ribbon: ['red', 'black'], metal: 'silver', pic: 'shield' },
  clean: { ribbon: ['teal', 'white'], metal: 'silver', pic: 'check' },
  curveball: { ribbon: ['orange', 'navy'], metal: 'bronze', pic: 'wave' },
  judge: { ribbon: ['plum', 'cream'], metal: 'silver', pic: 'scales' },
  framing: { ribbon: ['sky', 'navy'], metal: 'bronze', pic: 'lens' },
  discovery: { ribbon: ['mint', 'forest'], metal: 'bronze', pic: 'ear' },
  allround: { ribbon: ['burgundy', 'mustard'], metal: 'gold', star: true, pic: 'crown' },
  hard: { ribbon: ['black', 'mustard'], metal: 'gold', star: true, pic: 'peak' },
  comeback: { ribbon: ['coral', 'white'], metal: 'bronze', pic: 'arrow' },
  selfaware: { ribbon: ['lilac', 'white'], metal: 'bronze', pic: 'mirror' },
  d_finance: { ribbon: ['navy', 'mustard'], metal: 'gold', pic: 'coin' },
  d_health: { ribbon: ['teal', 'pink'], metal: 'gold', pic: 'heart' },
  d_insurance: { ribbon: ['rust', 'cream'], metal: 'gold', pic: 'umbrella' },
  d_legal: { ribbon: ['brown', 'cream'], metal: 'gold', pic: 'scales' },
  d_civic: { ribbon: ['slateblue', 'red'], metal: 'gold', pic: 'column' },
  d_business: { ribbon: ['green', 'mustard'], metal: 'gold', pic: 'box' },
  spire: { ribbon: ['charcoal', 'sky'], metal: 'gold', star: true, pic: 'tower' },
  works: { ribbon: ['denim', 'white'], metal: 'silver', pic: 'square' },
};
// Craft badges (badge-art.js) on a chest: their own colour over their level's metal. Level 3 is written c_plan3.
const PIN = { c_discovery: ['teal', 'mint'], c_framing: ['coral', 'cream'], c_plan: ['royal', 'sky'], c_design: ['plum', 'lilac'], c_evals: ['green', 'cream'], c_exec: ['burgundy', 'pink'],
  s_works: ['denim', 'white'], s_docks: ['navy', 'sky'], s_yard: ['rust', 'mustard'], s_spire: ['slateblue', 'white'] };
for (const [id, ribbon] of Object.entries(PIN)) ['bronze', 'silver', 'gold'].forEach((metal, i) => { MEDAL_ART[id + (i + 1)] = { ribbon, metal, star: i === 2, pic: 'star' }; });

// ---- the display-case drawing: 32x44 art pixels, ribbon above, disc below -----------------------------------------
export const MEDAL_W = 32, MEDAL_H = 44;
const PIC = {
  star: ['.....##.....', '.....##.....', '....####....', '....####....', '############', '.##########.', '..########..', '...######...', '..########..', '..###..###..', '.##......##.', '.#........#.'],
  gate: ['............', '##........##', '##........##', '############', '##..##..####', '##..##..#.##', '##.###.##.##', '############', '##........##', '##........##', '##........##', '............'],
  shield: ['.##########.', '.##########.', '.####..####.', '.####..####.', '.##......##.', '.##......##.', '.####..####.', '.####..####.', '..###..###..', '...######...', '....####....', '.....##.....'],
  check: ['............', '..........##', '.........###', '........###.', '.......###..', '##....###...', '###..###....', '.######.....', '..####......', '...##.......', '............', '............'],
  wave: ['............', '...###......', '..#####.....', '.###.###....', '.##...##...#', '##....###.##', '#......####.', '........##..', '............', '############', '............', '..########..'],
  scales: ['.....##.....', '.##########.', '.#...##...#.', '###..##..###', '#.#..##..#.#', '#.#..##..#.#', '####.##.####', '.##..##..##.', '.....##.....', '.....##.....', '...######...', '..########..'],
  lens: ['..#####.....', '.##...##....', '##.....##...', '#..##...#...', '#..#....#...', '#.......#...', '##.....##...', '.##...###...', '..#######...', '.......####.', '........####', '.........##.'],
  ear: ['...######...', '..##....##..', '.##..##..##.', '.#..####..#.', '.#..#..#..#.', '.#...###..#.', '.#...##..##.', '.##..#...#..', '..#..##.##..', '..#...###...', '..##.##.....', '...###......'],
  crown: ['............', '#....##....#', '##...##...##', '##..####..##', '###.####.###', '############', '############', '.##########.', '.##########.', '............', '.##########.', '............'],
  peak: ['......#.....', '......###...', '......#####.', '......###...', '......#.....', '.....###....', '....##.##...', '...##...##..', '.####..####.', '##..####..##', '#....##....#', '############'],
  arrow: ['.....#######', '......######', '.......#####', '#.....######', '##...###.###', '###.###...##', '.#####.....#', '..###.......', '...#........', '............', '############', '............'],
  mirror: ['...######...', '..##....##..', '.##..#...##.', '.#..#.....#.', '.#.#......#.', '.#........#.', '.##......##.', '..##....##..', '...######...', '.....##.....', '.....##.....', '....####....'],
  coin: ['.....##.....', '...######...', '..##.##.##..', '..##.##.....', '..##.##.....', '...######...', '.....##.##..', '.....##.##..', '..##.##.##..', '...######...', '.....##.....', '............'],
  heart: ['............', '..##....##..', '.####..####.', '############', '############', '#####..#####', '.###....###.', '..###..###..', '...######...', '....####....', '.....##.....', '............'],
  umbrella: ['.....##.....', '...######...', '..########..', '.##########.', '############', '#..#.##.#..#', '.....##.....', '.....##.....', '.....##.....', '.....##.##..', '.....#####..', '......###...'],
  column: ['.....##.....', '...######...', '.##########.', '############', '............', '.##.####.##.', '.##..##..##.', '.##..##..##.', '.##..##..##.', '.##.####.##.', '############', '############'],
  box: ['............', '...######...', '...#....#...', '############', '##........##', '##........##', '#####..#####', '#####..#####', '##........##', '##........##', '############', '............'],
  tower: ['.....##.....', '....####....', '....#..#....', '...######...', '...##..##...', '...######...', '...##..##...', '..########..', '..##.##.##..', '..########..', '.####..####.', '.####..####.'],
  square: ['#...........', '##..........', '###.........', '####........', '##.##.......', '##..##......', '##...##.....', '##....##....', '##.....##...', '##......##..', '###########.', '############'],
};
const METAL = { gold: GOLD, silver: SILVER, bronze: BRONZE };
/** Paint a medal at (x0, y0) on a 2d context, one art pixel per canvas pixel. locked: an empty place for it. */
export function drawMedal(ctx, id, x0 = 0, y0 = 0, { locked = false } = {}) {
  const a = MEDAL_ART[id]; if (!a) return;
  const m = METAL[a.metal], px = (x, y, c, w = 1, h = 1) => { ctx.fillStyle = c; ctx.fillRect(x0 + x, y0 + y, w, h); };
  const cx = 15.5, cy = 31.5;
  if (locked) { // a carved place waiting for it: the shape and the picture are there to see
    for (let y = 0; y < 44; y++) for (let x = 0; x < 32; x++) { const d = Math.hypot(x - cx, y - cy), on = d < 11, q = 6.5 - Math.max(0, y - 16) * 1.05 - Math.abs(x - cx); if (on || (y < 21 && q >= 0)) px(x, y, on ? (d > 9.6 ? '#ffffff3a' : '#0000004d') : q < 1 || y === 0 ? '#ffffff26' : '#00000040'); }
    PIC[a.pic].forEach((r, j) => { for (let i = 0; i < 12; i++) if (r[i] === '#') px(10 + i, 26 + j, '#ffffff4d'); });
    return;
  }
  const A = pick(CLOTH, a.ribbon[0], 'red'), B = pick(CLOTH, a.ribbon[1], 'white'), F = pick(CLOTH, a.face || a.ribbon[0], 'navy');
  // the ribbon: two stripes on a ground, a bar on top, folded to a point over the ring
  for (let y = 0; y < 21; y++) for (let x = 9; x < 23; x++) {
    const q = Math.abs(x - cx), w = 6.5 - Math.max(0, y - 16) * 1.05; if (q > w) continue;
    const c = q < 1.6 ? B : q > 3.4 && q < 5 ? B : A, t = q > w - 1 || y === 0 ? 0 : x < 13 && y < 17 ? 3 : y > 15 || x > 20 ? 1 : 2;
    px(x, y, c[t]);
  }
  px(8, 0, m[1], 16, 4); px(8, 0, m[2], 16, 2); px(9, 0, m[3], 7, 1); px(8, 3, m[0], 16, 1); px(7, 0, m[0], 1, 4); px(24, 0, m[0], 1, 4);
  // points of a star behind the disc, for the hardest ones
  if (a.star) for (let k = 0; k < 8; k++) for (let r = 10; r < 14.5; r += 0.5) { const t = (k * Math.PI) / 4, w = (14.5 - r) * 0.55; for (let s = -w; s <= w; s += 0.5) px(Math.round(cx + Math.cos(t) * r - Math.sin(t) * s), Math.round(cy + Math.sin(t) * r + Math.cos(t) * s) - 1, r > 13 ? m[0] : s < 0 ? m[2] : m[1]); }
  // ring, disc, rim, and light from the upper left
  px(14, 19, m[0], 4, 3); px(15, 20, m[2], 2, 1);
  for (let y = 20; y < 44; y++) for (let x = 4; x < 28; x++) {
    const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy); if (d >= 11.6) continue;
    const l = -(dx + dy) / 16;
    const c = d >= 10.4 ? '#1b1726' : d >= 8.4 ? (l > 0.25 ? m[3] : l < -0.35 ? m[1] : m[2]) : d >= 7.7 ? F[0] : l > 0.42 && d > 5.5 ? F[3] : dy > 3 ? F[1] : F[2];
    px(x, y, c);
  }
  PIC[a.pic].forEach((r, j) => { for (let i = 0; i < 12; i++) if (r[i] === '#' && (PIC[a.pic][j + 1] || '')[i] !== '#') px(10 + i, 27 + j, F[0]); });
  PIC[a.pic].forEach((r, j) => { for (let i = 0; i < 12; i++) if (r[i] === '#') px(10 + i, 26 + j, j > 8 ? '#e6dcc4' : '#fffdf6'); });
  px(9, 24, '#ffffff', 2, 1); px(8, 25, '#ffffff', 1, 2);
}

const kept = new Map();
/** A medal as a picture address, for an <img>. Drawn once and kept. */
export function medalImg(id, { locked = false } = {}) {
  const k = id + (locked ? '.0' : ''); if (kept.has(k)) return kept.get(k);
  if (typeof document === 'undefined') return '';
  const c = document.createElement('canvas'); c.width = MEDAL_W; c.height = MEDAL_H;
  try { drawMedal(c.getContext('2d'), id, 0, 0, { locked }); const u = c.toDataURL(); kept.set(k, u); return u; } catch (e) { return ''; }
}
