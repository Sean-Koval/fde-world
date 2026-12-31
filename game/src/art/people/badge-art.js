// Badges: enamel pins with a metal rim. Shape, colour and picture say which skill; the metal, the pips and the leaves
// say how far you have come. 40x40 art pixels, shown at twice that. Medals (ribbon and disc) are in medal-art.js; what
// each one is for is in core/medals.js and core/career.js.
import { CLOTH, GOLD, SILVER, BRONZE } from './colours.js';

export const BADGE_W = 40, BADGE_H = 40;
export const LEVEL_NAMES = ['', 'bronze', 'silver', 'gold'];
const RIM = [null, BRONZE, SILVER, GOLD];
const { abs, max, min, hypot, sin, cos, PI } = Math;

// How far a point is inside each shape (positive inside), centre 0,0, about 12 px from middle to edge.
const poly = (n, r, turn = 0) => (x, y) => { let d = 99; for (let i = 0; i < n; i++) { const a = turn + (i * 2 * PI) / n; d = min(d, r - (x * cos(a) + y * sin(a))); } return d; };
const SHAPE = {
  round: (x, y) => 12.6 - hypot(x, y),
  hex: poly(6, 11.6, 0),
  oct: poly(8, 12, PI / 8),
  tile: (x, y) => min(11.4 - abs(x), 11.4 - abs(y), (18.8 - abs(x) - abs(y)) * 0.75),
  gem: (x, y) => (17 - abs(x) - abs(y)) * 0.72,
  shield: (x, y) => min(11.2 - abs(x), y + 11.6, y < 1 ? 99 : 13.4 - hypot(x * 1.12, (y - 1) * 1.02)),
  crest: (x, y) => min(11 - abs(x), y + 11.4, 11.4 - y + (abs(x) - 5.5) * 0.75),
};

// 14x14, drawn big and plain so they read at arm's length. # is the picture, o a hole that shows the darker enamel.
const PIC = {
  bubble: ['..##########..', '.############.', '####oooo######', '###oo##oo#####', '########oo####', '#######oo#####', '######oo######', '##############', '######oo######', '.############.', '..##########..', '...####.......', '...###........', '...#..........'],
  lens: ['...#####......', '..#######.....', '.###ooo###....', '.##o###o##....', '###o###o###...', '###o###o###...', '.##o###o##....', '.###ooo###....', '..########....', '...########...', '......#####...', '.......#####..', '........#####.', '.........###..'],
  split: ['....######....', '....######....', '....######....', '......##......', '......##......', '.##########...', '.##########...', '.##..##..##...', '.##..##..##...', '####.####.####', '####.####.####', '####.####.####', '####.####.####', '..............'],
  nodes: ['....######....', '....######....', '....######....', '....######....', '......##......', '......##......', '.############.', '.############.', '.##........##.', '####......####', '#####....#####', '#####....#####', '#####....#####', '.###......###.'],
  check: ['............##', '...........###', '..........####', '.........####.', '##......####..', '###....####...', '####..####....', '.########.....', '..######......', '...####.......', '....##........', '..............', '##############', '##############'],
  speak: ['.....####.....', '....######....', '....######....', '....######....', '.....####.....', '...########...', '..##########..', '..##########..', '..............', '.############.', '.############.', '..##oooooo##..', '..##oooooo##..', '..##########..'],
  crane: ['.##...........', '.#############', '.#############', '.##.##......#.', '.####.......#.', '.###........#.', '.##.......####', '.##.......####', '.##.......####', '.##...........', '.##...........', '.##...........', '######........', '######........'],
  anchor: ['.....####.....', '.....#oo#.....', '.....####.....', '......##......', '...########...', '...########...', '......##......', '......##......', '#.....##.....#', '##....##....##', '###...##...###', '.####.##.####.', '..##########..', '....######....'],
  plug: ['...##....##...', '...##....##...', '...##....##...', '...##....##...', '.############.', '.############.', '.############.', '.############.', '..##########..', '...########...', '.....####.....', '......##......', '......##......', '......##......'],
  spire: ['......##......', '......##......', '.....####.....', '.....####.....', '....######....', '....##oo##....', '....######....', '...########...', '...##oooo##...', '...########...', '..##########..', '..###oooo###..', '..###oooo###..', '.############.'],
  flag: ['..##..........', '..#########...', '..##########..', '..###########.', '..############', '..###########.', '..##########..', '..#########...', '..##..........', '..##..........', '..##..........', '..##..........', '######........', '######........'],
  tick: ['..............', '...........##.', '..........####', '.........####.', '........####..', '.##....####...', '####..####....', '.########.....', '..######......', '...####.......', '....##........', '..............', '..............', '..............'],
  cup: ['..##########..', '##############', '#.##########.#', '#.##########.#', '##.########.##', '.###########..', '...########...', '....######....', '.....####.....', '......##......', '......##......', '....######....', '...########...', '...########...'],
  three: ['......##......', '.....####.....', '...########...', '....######....', '...##.##.##...', '..............', '..##......##..', '.####....####.', '########.#####', '.######..#####', '.##.##...##.##', '..............', '..............', '..............'],
  bolt: ['.......####...', '......####....', '.....####.....', '....####......', '...####.......', '..##########..', '.##########...', '......####....', '.....####.....', '....####......', '...####.......', '..####........', '..##..........', '..............'],
  scales: ['......##......', '.############.', '.############.', '..##..##..##..', '.####.##.####.', '.#..#.##.#..#.', '##..######..##', '######..######', '.####.##.####.', '......##......', '......##......', '......##......', '....######....', '...########...'],
  stop: ['....######....', '..##########..', '.############.', '.####oooo####.', '#####oooo#####', '#####oooo#####', '#####oooo#####', '######oo######', '######oo######', '##############', '.#####oo#####.', '.#####oo#####.', '..##########..', '....######....'],
  globe: ['....######....', '..##o####o##..', '.##o######o##.', '.##o######o##.', '#oooooooooooo#', '##o########o##', '##o########o##', '##o########o##', '##o########o##', '#oooooooooooo#', '.##o######o##.', '.##o######o##.', '..##o####o##..', '....######....'],
  cards: ['.....#########', '.....#ooooooo#', '...#########o#', '...#ooooooo#o#', '.#########o#o#', '.#ooooooo#o#o#', '.#o#####o#o#o#', '.#ooooooo#o###', '.#o#####o#o#..', '.#ooooooo###..', '.#o###ooo#....', '.#ooooooo#....', '.#########....', '..............'],
  target: ['....######....', '..##oooooo##..', '.#oo######oo#.', '.#o##oooo##o#.', '#o##oo##oo##o#', '#o#oo####oo#o#', '#o#o######o#o#', '#o#o######o#o#', '#o#oo####oo#o#', '#o##oo##oo##o#', '.#o##oooo##o#.', '.#oo######oo#.', '..##oooooo##..', '....######....'],
  four: ['######..######', '######..######', '######..######', '######..######', '######..######', '######..######', '..............', '..............', '######..######', '######..######', '######..######', '######..######', '######..######', '######..######'],
  pencil: ['..........##..', '.........####.', '........######', '.......o#####.', '......###o##..', '.....#####o...', '....#####.....', '...#####......', '..#####.......', '.#####........', '.####.........', '.##...........', '..............', '.############.'],
};

// Craft and side-area badges have levels; the others are won once and wear a gold rim.
export const BADGE_ART = {
  c_discovery: { shape: 'round', face: 'teal', pic: 'bubble' },
  c_framing: { shape: 'gem', face: 'coral', pic: 'lens' },
  c_plan: { shape: 'tile', face: 'royal', pic: 'split' },
  c_design: { shape: 'hex', face: 'plum', pic: 'nodes' },
  c_evals: { shape: 'shield', face: 'green', pic: 'check' },
  c_exec: { shape: 'crest', face: 'burgundy', pic: 'speak' },
  s_works: { shape: 'oct', face: 'denim', pic: 'crane' },
  s_docks: { shape: 'round', face: 'navy', pic: 'anchor' },
  s_yard: { shape: 'tile', face: 'rust', pic: 'plug' },
  s_spire: { shape: 'crest', face: 'slateblue', pic: 'spire' },
  first: { shape: 'round', face: 'red', pic: 'flag' },
  hire: { shape: 'oct', face: 'forest', pic: 'tick' },
  strong: { shape: 'shield', face: 'navy', pic: 'cup' },
  clean3: { shape: 'hex', face: 'denim', pic: 'three' },
  curve: { shape: 'gem', face: 'orange', pic: 'bolt' },
  judged: { shape: 'crest', face: 'plum', pic: 'scales' },
  inject: { shape: 'oct', face: 'red', pic: 'stop' },
  verticals: { shape: 'round', face: 'royal', pic: 'globe' },
  drill5: { shape: 'tile', face: 'brown', pic: 'cards' },
  perfect: { shape: 'round', face: 'burgundy', pic: 'target' },
  alldrills: { shape: 'tile', face: 'teal', pic: 'four' },
  streak7: { shape: 'crest', face: 'rust', pic: 'pencil' },
};
const GREY = ['#23263f', '#30345a', '#3b4069', '#4a5080'];
const LEAF = [[10, 13], [13, 10], [15, 6], [16, 1], [15, -4]]; // two laurel branches, drawn on both sides

/** Paint a badge at (x0, y0), one art pixel per canvas pixel. level 1 to 3 (won-once badges leave it out). */
export function drawBadge(ctx, id, x0 = 0, y0 = 0, { level = 3, locked = false } = {}) {
  const a = BADGE_ART[id]; if (!a) return;
  const lv = locked ? 0 : max(1, min(3, level)), craft = /^[cs]_/.test(id), m = lv ? RIM[craft ? lv : 3] : GREY, f = lv ? CLOTH[a.face] || CLOTH.navy : ['#191b30', '#20233c', '#262a47', '#2d3254'];
  const px = (x, y, c, w = 1, h = 1) => { ctx.fillStyle = c; ctx.fillRect(x0 + x, y0 + y, w, h); };
  const cx = 19.5, cy = craft ? 17.5 : 19.5, d = SHAPE[a.shape];
  if (craft && lv === 3) { // gold: rays behind the pin, so the outline itself is grander
    for (let y = 0; y < 38; y++) for (let x = 0; x < 40; x++) { const X = x - cx, Y = y - cy, r = hypot(X, Y), t = abs(((Math.atan2(Y, X) / (PI / 6)) % 1 + 1) % 1 - 0.5); if (r < 18.6 - t * 9 && d(X, Y) < 0) px(x, y, r > 17 - t * 9 ? m[0] : X + Y < 0 ? m[3] : m[2]); }
  }
  if (craft && lv === 2) for (const s of [1, -1]) for (const c of [0, 1]) LEAF.forEach(([lx, ly]) => { // ink first, then the leaves over it
    const X = Math.round(cx + s * lx - 1), Y = Math.round(cy + ly - 1);
    if (!c) { px(X - 1, Y - 1, '#1b1726', 5, 5); return; }
    px(X, Y, m[1], 3, 3); px(X, Y, s > 0 ? m[2] : m[3], 2, 2); px(s > 0 ? X + 2 : X, Y, m[3], 1, 1);
  });
  for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) {
    const X = x - cx, Y = y - cy, q = d(X, Y); if (q < -1) continue;
    const l = -(X + Y) / 15;
    if (q < 0) px(x, y, lv ? '#1b1726' : '#14152a');
    else if (q < 2.2) px(x, y, q < 1 ? (l > 0.15 ? m[3] : l < -0.5 ? m[1] : m[2]) : l > 0.5 ? m[2] : l < -0.1 ? m[3] : m[1]);
    else if (q < 3.1) px(x, y, f[0]);
    else px(x, y, l > 0.5 && q > 4 ? f[3] : Y > 5 ? f[1] : f[2]);
  }
  const ix = 13, iy = Math.round(cy - 6.5) - (a.shape === 'shield' || a.shape === 'crest' ? 1 : 0), P = PIC[a.pic], on = lv ? '#fffdf6' : '#565c8c', sh = lv ? f[0] : '#191b30';
  P.forEach((r, j) => { for (let i = 0; i < 14; i++) if (r[i] === '#' && (P[j + 1] || '')[i] !== '#') px(ix + i, iy + j + 1, sh); });
  P.forEach((r, j) => { for (let i = 0; i < 14; i++) { if (r[i] === '#') px(ix + i, iy + j, lv && j > 9 ? '#d9dcea' : on); else if (r[i] === 'o') px(ix + i, iy + j, sh); } });
  if (lv) { px(12, iy - 3, '#ffffff', 3, 1); px(11, iy - 2, '#ffffff', 1, 2); }
  if (craft) for (let i = 0; i < 3; i++) { // three pips on a bar under the pin: filled ones are yours
    const X = 9 + i * 8, Y = 33, has = i < lv, c = has ? m : null;
    px(X, Y - 1, '#1b1726', 6, 8); px(X - 1, Y, '#1b1726', 8, 6);
    px(X, Y, has ? c[2] : '#3a3f66', 6, 6); if (has) { px(X, Y, c[3], 6, 2); px(X, Y + 5, c[1], 6, 1); px(X + 1, Y + 1, '#ffffff', 2, 1); } else px(X, Y, '#2a2e4e', 6, 2);
  }
}

const kept = new Map();
/** The badge as a picture address, for an <img>. Drawn once and kept. */
export function badgeImg(id, { level = 3, locked = false } = {}) {
  const k = `${id}.${locked ? 0 : level}`; if (kept.has(k)) return kept.get(k);
  if (typeof document === 'undefined') return '';
  const c = document.createElement('canvas'); c.width = BADGE_W; c.height = BADGE_H;
  try { drawBadge(c.getContext('2d'), id, 0, 0, { level, locked }); const u = c.toDataURL(); kept.set(k, u); return u; } catch (e) { return ''; }
}
