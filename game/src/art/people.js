// FDE game v2: paper-doll character generator (framework-free, no Phaser).
//
//   lookFor(personId, role, opts?) -> spec      deterministic look (plain JSON, safe to store)
//   drawSpritesheet(spec) -> canvas             192x128: 4 rows (down, left, right, up) x 12 cols
//                                               (idle0..idle3: rest, settle, blink, glance;
//                                                walk0..walk7: contact, down, pass, up for each foot), 16x32 frames
//   drawPortrait(spec, mood) -> canvas          48x48 bust; mood: neutral | talk | think | happy | worried
//   portraitURL(spec, mood) -> dataURL          cached
//   PLAYER_SPEC                                 the player's fixed signature look
//
// Art rules (see art/PALETTE.md): one palette, light from the top-left, hue-shifted ramps,
// selective outlines (each part is outlined with the darkest colour of its own ramp), no dithering.
import { PALETTE as P } from './palette.js';

export const FRAME_W = 16;
export const FRAME_H = 32;
export const DIRS = ['down', 'left', 'right', 'up'];
export const COLS = ['idle0', 'idle1', 'idle2', 'idle3', 'walk0', 'walk1', 'walk2', 'walk3', 'walk4', 'walk5', 'walk6', 'walk7'];
export const IDLE_COLS = [0, 1, 2, 3];
export const WALK_COLS = [4, 5, 6, 7, 8, 9, 10, 11];
export const MOODS = ['neutral', 'talk', 'think', 'happy', 'worried'];

// ------------------------------------------------------------------ ramps ---
// Each ramp is [outline, shadow, base, highlight].
export const SKIN = [
  ['#8a4f4a', '#e3ab92', '#f6cfb5', '#fde6d4'],
  ['#7d4640', '#d4936f', '#ecb990', '#f7d6b2'],
  ['#6d3d34', '#b97a55', '#d9a073', '#ecc196'],
  ['#5a2f2b', '#9a5e40', '#bf8356', '#d9a274'],
  ['#45221f', '#7a4530', '#9c6240', '#bd8055'],
  ['#2f1719', '#57301f', '#74432c', '#94603c'],
];

export const HAIR = {
  black: ['#120e16', '#241d2c', '#3a3142', '#5a4f63'],
  darkbrown: ['#1e1214', '#3a2321', '#5a3628', '#7d5237'],
  brown: ['#2a1813', '#5c3829', '#87553a', '#b07a4f'],
  auburn: ['#2e1012', '#6e2a22', '#a3442c', '#cf6b3c'],
  blonde: ['#5c3d1f', '#b8823d', '#e0b660', '#f5dc94'],
  grey: ['#3e3d4c', '#7d7f8e', '#a9abb8', '#d3d4dc'],
  white: ['#5d5d6c', '#b9bac6', '#dfe0e8', '#f7f7fa'],
  plum: ['#2a1530', '#55305e', '#7d4a86', '#a774ab'],
};

const R = (a, b, c, d) => [P[a], P[b], P[c], P[d]];
export const CLOTH = {
  navy: R('ink', 'u0', 'u1', 'u2'),
  charcoal: R('ink', 's0', 's1', 's2'),
  grey: R('s0', 's1', 's2', 's3'),
  black: R('ink', 'ink', 'ink2', 's0'),
  brown: R('w0', 'w1', 'w2', 'w3'),
  camel: R('w1', 'w2', 'w3', 'w4'),
  burgundy: R('ink', 'r0', 'r1', 'r2'),
  red: R('r0', 'r1', 'r2', 'r3'),
  mustard: R('w1', 'y0', 'y1', 'y2'),
  forest: R('ink', 'g0', 'g1', 'g2'),
  green: R('g0', 'g1', 'g2', 'g3'),
  sage: R('g0', 'g2', 'g3', 'g4'),
  teal: R('ink', 't0', 't1', 't2'),
  mint: R('t0', 't1', 't2', 't3'),
  sky: R('u0', 'u2', 'u3', 'u4'),
  royal: R('u0', 'u1', 'u2', 'u3'),
  plum: R('ink', 'p0', 'p1', 'k0'),
  pink: R('r1', 'k0', 'k1', 'white'),
  cream: R('c0', 'c2', 'c3', 'c4'),
  white: R('s1', 's4', 's5', 'white'),
  denim: R('u0', 'u1', 'u2', 'u3'),
  khaki: R('c0', 'c1', 'c2', 'c3'),
  orange: R('w1', 'y0', 'y1', 'y2'),
  coral: R('r1', 'r2', 'r3', 'k1'),
};
const SHOES = {
  dark: R('ink', 'ink', 'ink2', 's0'),
  brown: R('w0', 'w0', 'w1', 'w2'),
  white: R('s1', 's3', 's5', 'white'),
  orange: R('w1', 'y0', 'y1', 'y2'),
  red: R('r0', 'r1', 'r2', 'r3'),
};
const FIXED = {
  eye: [P.ink, P.ink, P.ink, P.ink],
  eyew: [P.white, P.white, P.white, P.white],
  glass: [P.ink, P.ink2, P.ink2, P.s2],
  badge: R('s1', 's4', 'white', 'white'),
  brass: R('w1', 'y0', 'y2', 'y3'),
  blush: R('r1', 'r2', 'k0', 'k1'),
};

// ------------------------------------------------------------ randomness ---
function hashStr(s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (r, arr) => arr[Math.floor(r() * arr.length) % arr.length];
function wpick(r, pairs) {
  let tot = 0;
  for (const [, w] of pairs) tot += w;
  let x = r() * tot;
  for (const [v, w] of pairs) {
    x -= w;
    if (x <= 0) return v;
  }
  return pairs[pairs.length - 1][0];
}

// ------------------------------------------------------------------ looks ---
export const HAIR_STYLES = ['crop', 'sidepart', 'bob', 'long', 'curly', 'bun', 'ponytail', 'buzz', 'afro', 'wavy', 'braids', 'bald'];
export const OUTFITS = ['blazer', 'suit', 'sweater', 'cardigan', 'scrubs', 'coat', 'buttondown', 'hoodie', 'dress', 'vest'];
export const ACCESSORIES = ['glasses', 'lanyard', 'earrings', 'beard', 'headscarf'];

const EXEC_RE = /\b(ceo|cfo|coo|cto|cio|cmo|chief|vp|vice president|president|partner|general counsel|managing|treasurer)\b/i;
const SENIOR_RE = /\b(director|head of|controller|counsel)\b/i;
const MED_RE = /(nurs|clinic|physician|medical|doctor|clinical|pharm|surgeon|therap|utilization|care manager)/i;
const NURSE_RE = /(nurs|care manager|clinic staff|medical assistant)/i;
const TECH_RE = /(engineer|developer|\bit\b|i\.t\.|architect|platform|data|security|integration|devops|technolog|software)/i;
const LEGAL_RE = /(counsel|associate|attorney|lawyer|paralegal|discovery|privilege|litigation|legal)/i;

function outfitFor(role, r) {
  if (EXEC_RE.test(role)) {
    if (MED_RE.test(role)) return { outfit: 'coat', inner: 'white', tie: true };
    return { outfit: wpick(r, [['suit', 8], ['blazer', 1]]) };
  }
  if (MED_RE.test(role)) {
    if (NURSE_RE.test(role)) return { outfit: wpick(r, [['scrubs', 7], ['cardigan', 1]]) };
    return { outfit: wpick(r, [['coat', 5], ['scrubs', 2], ['blazer', 1]]) };
  }
  if (TECH_RE.test(role)) return { outfit: wpick(r, [['hoodie', 4], ['buttondown', 3], ['sweater', 2], ['vest', 1]]) };
  if (SENIOR_RE.test(role)) return { outfit: wpick(r, [['blazer', 4], ['suit', 3], ['dress', 2], ['vest', 1]]) };
  if (LEGAL_RE.test(role)) return { outfit: wpick(r, [['suit', 3], ['blazer', 3], ['vest', 2], ['dress', 1]]) };
  return { outfit: wpick(r, [['sweater', 3], ['cardigan', 3], ['buttondown', 3], ['blazer', 2], ['dress', 2], ['vest', 1]]) };
}

const TOPS = {
  suit: ['navy', 'charcoal', 'grey', 'black', 'brown', 'burgundy'],
  blazer: ['navy', 'camel', 'grey', 'forest', 'burgundy', 'teal', 'charcoal', 'plum', 'royal'],
  sweater: ['mustard', 'sage', 'red', 'sky', 'plum', 'cream', 'teal', 'coral', 'green'],
  cardigan: ['camel', 'sage', 'plum', 'grey', 'cream', 'red', 'sky', 'mustard'],
  scrubs: ['teal', 'royal', 'mint', 'sky', 'plum', 'green'],
  coat: ['white'],
  buttondown: ['sky', 'white', 'pink', 'mint', 'cream', 'grey', 'royal'],
  hoodie: ['charcoal', 'forest', 'navy', 'red', 'grey', 'mustard', 'plum', 'teal'],
  dress: ['red', 'teal', 'navy', 'plum', 'forest', 'mustard', 'royal', 'coral', 'burgundy'],
  vest: ['charcoal', 'navy', 'camel', 'forest', 'brown', 'grey'],
};
const INNERS = ['white', 'white', 'sky', 'cream', 'pink'];
const ACCENTS = ['burgundy', 'red', 'navy', 'mustard', 'teal', 'royal', 'forest', 'plum', 'coral'];
const BOTTOMS = {
  suit: null, // matches the jacket
  scrubs: null,
  default: ['charcoal', 'navy', 'khaki', 'denim', 'grey', 'black', 'brown'],
};

/** Deterministic look for a person. opts: { company, exec, override: {...fields} } */
export function lookFor(personId, role = '', opts = {}) {
  const seed = hashStr(String(personId) + '|' + String(opts.company || '') + '|' + String(opts.seed || ''));
  const r = rng(seed);
  const exec = opts.exec != null ? !!opts.exec : EXEC_RE.test(role);
  const o = outfitFor(role || '', r);
  const outfit = o.outfit;
  const top = pick(r, TOPS[outfit]);
  let bottom = outfit === 'suit' ? top : outfit === 'scrubs' ? top : pick(r, BOTTOMS.default);
  if (outfit === 'coat' && o.tie) bottom = 'charcoal';
  let inner = pick(r, INNERS);
  if (outfit === 'coat') inner = o.tie ? 'sky' : pick(r, ['sky', 'white', 'cream', 'teal']);
  const accent = pick(r, ACCENTS);
  const skin = Math.floor(r() * SKIN.length);
  const older = exec ? r() < 0.45 : r() < 0.12;
  const hairColor = older
    ? wpick(r, [['grey', 3], ['white', 1], ['darkbrown', 1]])
    : wpick(r, [['black', 5], ['darkbrown', 5], ['brown', 4], ['auburn', 2], ['blonde', 2], ['plum', 0.4]]);
  let hair = wpick(r, [['crop', 3], ['sidepart', 3], ['bob', 2.5], ['long', 2.5], ['curly', 2], ['bun', 2],
    ['ponytail', 2], ['buzz', 1.5], ['afro', 1.2], ['wavy', 2], ['braids', 1.2], ['bald', older ? 1.5 : 0.3]]);
  const acc = [];
  if (r() < (older ? 0.5 : 0.28)) acc.push('glasses');
  if (!exec && (TECH_RE.test(role) || MED_RE.test(role) ? r() < 0.6 : r() < 0.2)) acc.push('lanyard');
  if (r() < 0.25) acc.push('earrings');
  if (['crop', 'sidepart', 'buzz', 'bald', 'curly', 'afro'].includes(hair) && r() < 0.3) acc.push('beard');
  if (!acc.includes('beard') && r() < 0.07) acc.push('headscarf');
  const shoes = outfit === 'scrubs' ? pick(r, ['white', 'dark']) : exec ? pick(r, ['dark', 'brown']) : pick(r, ['dark', 'brown', 'white', 'dark']);
  const spec = {
    v: 1, id: String(personId), role: role || '', exec,
    skin, hair, hairColor, outfit, top, inner, accent, bottom, shoes, acc,
    tie: outfit === 'suit' || outfit === 'vest' || !!o.tie,
  };
  return Object.assign(spec, opts.override || {});
}

export const PLAYER_SPEC = Object.freeze({
  v: 1, id: 'player', role: 'Forward Deployed Engineer', exec: false, player: true,
  skin: 2, hair: 'sidepart', hairColor: 'darkbrown', outfit: 'blazer', top: 'teal', inner: 'white',
  accent: 'orange', bottom: 'denim', shoes: 'orange', acc: ['lanyard'], tie: false,
});

// ------------------------------------------------------- pixel grid model ---
// Letters used in all part maps below.
const L = {
  s: ['skin', 2], S: ['skin', 1], h: ['skin', 3], m: ['skin', 0],
  a: ['hair', 2], A: ['hair', 1], b: ['hair', 3], Q: ['hair', 0],
  c: ['top', 2], C: ['top', 1], d: ['top', 3], D: ['top', 0],
  e: ['inner', 2], E: ['inner', 1], i: ['inner', 3],
  t: ['accent', 2], T: ['accent', 1],
  p: ['bottom', 2], P: ['bottom', 1], q: ['bottom', 3],
  f: ['shoes', 2], F: ['shoes', 1], z: ['shoes', 3],
  k: ['eye', 2], w: ['eyew', 2], g: ['glass', 1], G: ['glass', 3],
  x: ['badge', 2], X: ['badge', 1], l: ['accent', 2], y: ['brass', 2],
  u: ['scarf', 2], U: ['scarf', 1], v: ['scarf', 3],
  '_': null, // erase
};

class Grid {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.m = new Array(w * h).fill(null);
  }
  set(x, y, cell) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.m[y * this.w + x] = cell;
  }
  get(x, y) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return null;
    return this.m[y * this.w + x];
  }
  put(x, y, ch) {
    if (ch === '.' || ch === ' ') return;
    if (!(ch in L)) return;
    this.set(x, y, L[ch]);
  }
  map(x0, y0, rows, mapFn) {
    for (let j = 0; j < rows.length; j++) {
      const row = rows[j];
      for (let i = 0; i < row.length; i++) {
        let ch = row[i];
        if (mapFn) ch = mapFn(ch);
        this.put(x0 + i, y0 + j, ch);
      }
    }
  }
}

function ramps(spec) {
  const top = CLOTH[spec.top] || CLOTH.navy;
  return {
    skin: SKIN[((spec.skin | 0) % SKIN.length + SKIN.length) % SKIN.length],
    hair: HAIR[spec.hairColor] || HAIR.brown,
    top,
    inner: CLOTH[spec.inner] || CLOTH.white,
    accent: CLOTH[spec.accent] || CLOTH.red,
    bottom: CLOTH[spec.bottom] || CLOTH.charcoal,
    shoes: SHOES[spec.shoes] || SHOES.dark,
    scarf: CLOTH[spec.accent] || CLOTH.plum,
    ...FIXED,
  };
}

/** Resolve the grid to colours, adding selective outlines (darkest colour of the
 * neighbouring part's own ramp). Returns array of css hex or null. */
function resolve(grid, rp, outline = true) {
  const { w, h } = grid;
  const out = new Array(w * h).fill(null);
  for (let i = 0; i < w * h; i++) {
    const c = grid.m[i];
    if (c) out[i] = rp[c[0]][c[1]];
  }
  if (!outline) return out;
  const prio = { hair: 6, scarf: 6, top: 5, inner: 4, accent: 4, bottom: 4, shoes: 5, skin: 3, badge: 1, brass: 1, glass: 2, eye: 0, eyew: 0 };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (grid.get(x, y)) continue;
      let best = null;
      let bp = -1;
      for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) {
        const n = grid.get(x + dx, y + dy);
        if (n && (prio[n[0]] ?? 1) > bp) {
          bp = prio[n[0]] ?? 1;
          best = n;
        }
      }
      if (best) out[y * w + x] = rp[best[0]][0];
    }
  }
  return out;
}

function hex(c) {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function blit(ctx, colors, w, h, ox, oy, flip = false) {
  const img = ctx.getImageData(ox, oy, w, h);
  const d = img.data;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const c = colors[y * w + (flip ? w - 1 - x : x)];
      if (!c) continue;
      const [r, g, b] = hex(c);
      const o = (y * w + x) * 4;
      d[o] = r;
      d[o + 1] = g;
      d[o + 2] = b;
      d[o + 3] = 255;
    }
  }
  ctx.putImageData(img, ox, oy);
}

function makeCanvas(w, h) {
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  throw new Error('people.js needs a DOM canvas or OffscreenCanvas');
}

// ================================================================ SPRITES ===
// Frame layout (16x32): hair from y=4, head y=8..16, torso y=17..23,
// legs y=24..27, shoes y=28..29, shadow y=29..31. Head box x=3..12.

const HEAD = {
  down: [
    '.ssssssss.',
    'shssssssss',
    'shssssssss',
    'ssssssssss',
    'sskssssksS',
    'sskssssksS',
    'shsssssSSS',
    '.sssmmsSS.',
    '..SSSSSS..',
  ],
  left: [
    '..sssssss.',
    '.shsssssss',
    '.hssssssss',
    '.sssssssss',
    '.sksssssSS',
    'skssssssSS',
    '.sssssssSS',
    '..msssSSS.',
    '....SSSS..',
  ],
  up: [
    '.ssssssss.',
    'ssssssssss',
    'ssssssssss',
    'ssssssssss',
    'ssssssssss',
    'sssssssssS',
    'ssssssssSS',
    '.sssssSSS.',
    '..SSSSSS..',
  ],
};

// Hair maps: 14 wide, placed at x=1, y=4 (row 0 = y4). Head interior = cols 2..11, rows 4..12.
const HAIRMAPS = {
  crop: {
    down: [
      '..............',
      '.....bbaa.....',
      '...abbaaaaA...',
      '..abbaaaaaaA..',
      '.abaaaaaaaaaA.',
      '.aaaaaaaaaaAA.',
      '.aaAaa.aAaaAA.',
      '.aA........AA.',
      '..A........A..',
    ],
    left: [
      '..............',
      '....bbaaa.....',
      '...bbaaaaaA...',
      '..baaaaaaaaA..',
      '..aaaaaaaaaaA.',
      '..aAaaaaaaaaA.',
      '..A....aaaaAA.',
      '........SaaAA.',
      '........saaA..',
      '.........aA...',
    ],
    up: [
      '..............',
      '.....bbaa.....',
      '...abbaaaaA...',
      '..abaaaaaaaA..',
      '.abaaaaaaaaaA.',
      '.aaaaaaaaaaaA.',
      '.aaaaaaaaaaAA.',
      '.aaaaaaaaaaAA.',
      '.aAaaaaaaaAAA.',
      '..AaaaaaaaAA..',
      '...AAaaaaAA...',
    ],
  },
  sidepart: {
    down: [
      '..............',
      '...bbbaaa.....',
      '..bbbaaaaaA...',
      '.abbaaaaaaaA..',
      '.aaaaaaaaaaaA.',
      '.aaaaaaaaaAaA.',
      '.aaaaaaA.aaAA.',
      '.aaaA......AA.',
      '.aA........A..',
      '.A............',
    ],
    left: [
      '..............',
      '...bbbaa......',
      '..bbaaaaaa....',
      '.bbaaaaaaaA...',
      '.aaaaaaaaaaA..',
      '.aaaaaaaaaaAA.',
      '.aAa...aaaaAA.',
      '........SaaAA.',
      '........saaA..',
      '.........aA...',
    ],
    up: 'crop',
  },
  bob: {
    down: [
      '..............',
      '....bbbaaa....',
      '...bbaaaaaA...',
      '..baaaaaaaaA..',
      '.baaaaaaaaaaA.',
      '.aaaaaaaaaaaA.',
      '.aaaaaaaaaaaA.',
      '.aaA......aaA.',
      '.aa........aA.',
      '.aa........aA.',
      '.aa........AA.',
      '.aA........AA.',
      '..A........A..',
    ],
    left: [
      '..............',
      '....bbbaa.....',
      '..bbbaaaaaA...',
      '.bbaaaaaaaaA..',
      '.aaaaaaaaaaaA.',
      '.aaaaaaaaaaaA.',
      '.aaa...aaaaaA.',
      '.aa.....aaaaA.',
      '........aaaAA.',
      '........aaaAA.',
      '.......aaaaA..',
      '.......AaAA...',
    ],
    up: [
      '..............',
      '....bbbaaa....',
      '...bbaaaaaA...',
      '..baaaaaaaaA..',
      '.baaaaaaaaaaA.',
      '.aaaaaaaaaaaA.',
      '.aaaaaaaaaaaA.',
      '.aaaaaaaaaaaA.',
      '.aaaaaaaaaaaA.',
      '.aaaaaaaaaaaA.',
      '.aaaaaaaaaaAA.',
      '..AaaaaaaaAA..',
    ],
  },
  long: {
    down: [
      '..............',
      '....bbbaaa....',
      '...bbaaaaaA...',
      '..baaaaaaaaA..',
      '.baaaaaaaaaaA.',
      '.aaaaaaaaaaaA.',
      '.aaaaa.aaaaaA.',
      '.aaA......aaA.',
      '.aa........aA.',
      '.aa........aA.',
      '.aa........aA.',
      '.aA........aA.',
      '.aA........AA.',
      '.aA........AA.',
      '.aA........AA.',
      '.AA........AA.',
      '..A........A..',
    ],
    left: [
      '..............',
      '....bbbaa.....',
      '..bbbaaaaaA...',
      '.bbaaaaaaaaA..',
      '.aaaaaaaaaaaA.',
      '.aaaaaaaaaaaA.',
      '.aaa...aaaaaA.',
      '.aa.....aaaaA.',
      '........aaaaA.',
      '........aaaaA.',
      '........aaaaA.',
      '........aaaAA.',
      '.........aaAA.',
      '.........aaAA.',
      '.........aAA..',
      '.........AA...',
    ],
    up: [
      '..............',
      '....bbbaaa....',
      '...bbaaaaaA...',
      '..baaaaaaaaA..',
      '.baaaaaaaaaaA.',
      '.aaaaaaaaaaaA.',
      '.aaaaaaaaaaaA.',
      '.aaaaaAaaaaaA.',
      '.aaaaaAaaaaaA.',
      '.aaaaaaaaaaaA.',
      '.aaaaaaaaaaAA.',
      '..aaaaaaaaaA..',
      '..aaaaAaaaAA..',
      '..aaaaaaaaAA..',
      '...AaaaaaAA...',
      '....AAAAA.....',
    ],
  },
  curly: {
    down: [
      '.....a.ab.....',
      '...abbaabba...',
      '..abbaabbaaA..',
      '.abaabaaabaaA.',
      'aabaaaaabaaaAA',
      'aaaaaaaaaaaaAA',
      '.aAa.aA.aAaAA.',
      '.aA........AA.',
      '..A........A..',
    ],
    left: [
      '.....ab.a.....',
      '...abbaabba...',
      '..abaabbaaaA..',
      '.abaabaaabaaA.',
      '.aaaaaaaaaaaAA',
      '.aaAaaaaaaaaAA',
      '..A....aaaaaAA',
      '........SaaAA.',
      '........saaA..',
      '.........AaA..',
    ],
    up: [
      '.....a.ab.....',
      '...abbaabba...',
      '..abbaabbaaA..',
      '.abaabaaabaaA.',
      'aabaaabaaaaaAA',
      'aaaaaaaaabaaAA',
      'aaabaaaaaaaaAA',
      '.aaaaaaaaaaaA.',
      '.aaaaabaaaaAA.',
      '..aaaaaaaaAA..',
      '...AAAAAAAA...',
    ],
  },
  bun: {
    down: [
      '.....baaa.....',
      '....bbaaaA....',
      '.....AAAA.....',
      '...bbaaaaaA...',
      '..baaaaaaaaA..',
      '.aaaaaaaaaaaA.',
      '.aaa.....aaAA.',
      '.aA........AA.',
      '..A........A..',
    ],
    left: [
      '.........baa..',
      '........bbaaA.',
      '.........AAA..',
      '...bbaaaaaA...',
      '..baaaaaaaaA..',
      '..aaaaaaaaaaA.',
      '..a.....aaaaA.',
      '........SaaA..',
      '........saA...',
      '.........AA...',
    ],
    up: [
      '.....baaa.....',
      '....bbaaaA....',
      '.....AAAA.....',
      '...bbaaaaaA...',
      '..baaaaaaaaA..',
      '.aaaaaaaaaaaA.',
      '.aaaaaaaaaaaA.',
      '.aaaaaaaaaaaA.',
      '.aaaaaaaaaaaA.',
      '.aaaaaaaaaaAA.',
      '..AaaaaaaaAA..',
    ],
  },
  ponytail: {
    down: [
      '..............',
      '....bbbaa.....',
      '...bbaaaaaA...',
      '..baaaaaaaaA..',
      '.baaaaaaaaaaA.',
      '.aaaaaaaaaaaA.',
      '.aaaa....aaaA.',
      '.aA........AAa',
      '..A........Aaa',
      '............aA',
      '............A.',
    ],
    left: [
      '..............',
      '....bbbaa.....',
      '..bbbaaaaaA...',
      '.bbaaaaaaaaA..',
      '.aaaaaaaaaaaAt',
      '.aaaaaaaaaaaAa',
      '.aa....aaaaAaa',
      '........SaaAaa',
      '........saA.aA',
      '.........AA.aA',
      '............aA',
      '............A.',
    ],
    up: [
      '..............',
      '....bbbaa.....',
      '...bbaaaaaA...',
      '..baaaaaaaaA..',
      '.baaaaaaaaaaA.',
      '.aaaaaaaaaaaA.',
      '.aaaaaaaaaaaA.',
      '.aaaaaAAaaaaA.',
      '.aaaaattaaaAA.',
      '..AaaaaaaaAA..',
      '......aa......',
      '......aA......',
      '......aA......',
      '.......A......',
    ],
  },
  buzz: {
    down: [
      '..............',
      '..............',
      '....AaaaaA....',
      '...aaaaaaaA...',
      '..aaaaaaaaaA..',
      '..aaaaaaaaAA..',
      '..A........A..',
    ],
    left: [
      '..............',
      '..............',
      '....Aaaaa.....',
      '...aaaaaaaA...',
      '..aaaaaaaaaA..',
      '..a.....aaaA..',
      '........SaA...',
      '........sA....',
    ],
    up: [
      '..............',
      '..............',
      '....Aaaaaa....',
      '...aaaaaaaA...',
      '..aaaaaaaaaA..',
      '..aaaaaaaaaA..',
      '..aaaaaaaaaA..',
      '..aaaaaaaaaA..',
      '..aaaaaaaaaA..',
      '..AaaaaaaaAA..',
      '...AAaaaAA....',
    ],
  },
  afro: {
    down: [
      '....abbaaa....',
      '..abbbaaaaaA..',
      '.abbaaaaaaaaA.',
      'abbaaaaaaaaaaA',
      'abaaaaaaaaaaaA',
      'aaaaaaaaaaaaAA',
      'aaaA.....aaaAA',
      'aaA........AAA',
      '.aA........AA.',
      '..A........A..',
    ],
    left: [
      '....abbaa.....',
      '..abbbaaaaA...',
      '.abbaaaaaaaaA.',
      '.baaaaaaaaaaaA',
      '.aaaaaaaaaaaaA',
      '.aaaaaaaaaaaAA',
      '..aA...aaaaaAA',
      '........SaaaAA',
      '........saaAA.',
      '.........AaAA.',
    ],
    up: [
      '....abbaaa....',
      '..abbbaaaaaA..',
      '.abbaaaaaaaaA.',
      'abbaaaaaaaaaaA',
      'abaaaaaaaaaaaA',
      'aaaaaaaaaaaaAA',
      'aaaaaaaaaaaaAA',
      'aaaaaaaaaaaaAA',
      '.aaaaaaaaaaaA.',
      '..aaaaaaaaaA..',
      '...AAAAAAAA...',
    ],
  },
  wavy: {
    down: [
      '..............',
      '....bbbaaa....',
      '...bbaaaaaA...',
      '..baaaaaaaaA..',
      '.baaaaaaaaaaA.',
      '.aaaaaaaaaaaA.',
      '.aaaaa.aaaaaA.',
      '.aaA......aaA.',
      '.aA........Aa.',
      'aa..........aA',
      '.aA........aA.',
      'aA..........Aa',
      '.aA........AA.',
      '..A........A..',
    ],
    left: [
      '..............',
      '....bbbaa.....',
      '..bbbaaaaaA...',
      '.bbaaaaaaaaA..',
      '.aaaaaaaaaaaA.',
      '.aaaaaaaaaaaA.',
      '.aaa...aaaaaA.',
      '.aa.....aaaaA.',
      '........aaaAa.',
      '.........aaaAa',
      '........aaaAa.',
      '.........aaaAa',
      '.........aAA..',
      '..........AA..',
    ],
    up: [
      '..............',
      '....bbbaaa....',
      '...bbaaaaaA...',
      '..baaaaaaaaA..',
      '.baaaaaaaaaaA.',
      '.aaaaaaaaaaaA.',
      '.aaaaaaaaaaaA.',
      '.aaaaaAaaaaaA.',
      '.aaaaaaAaaaaA.',
      'aaaaaaAaaaaaAa',
      '.aaaaaaAaaaAA.',
      'aAaaaaaaaaaAAa',
      '..AaaaaaaaAA..',
      '...AAAAAAA....',
    ],
  },
  braids: {
    down: [
      '..............',
      '....bbbaaa....',
      '...babaaaaA...',
      '..bababaaaaA..',
      '.baaaaaaaaaaA.',
      '.aAaAaAaAaAaA.',
      '.aaaa....aaaA.',
      '.ab........ab.',
      '.aA........aA.',
      '.ab........ab.',
      '.aA........aA.',
      '.ab........ab.',
      '.aA........aA.',
      '.ab........ab.',
      '.aA........aA.',
      '..A........A..',
    ],
    left: [
      '..............',
      '....bbbaa.....',
      '..babaaaaaA...',
      '.bababaaaaaA..',
      '.aaaaaaaaaaaA.',
      '.aAaAaAaAaAaA.',
      '.aa.....aaaaA.',
      '........SaaAab',
      '........saaAaA',
      '.........AA.ab',
      '...........aA.',
      '...........ab.',
      '...........aA.',
      '...........ab.',
      '...........AA.',
    ],
    up: [
      '..............',
      '....bbbaaa....',
      '...babaaaaA...',
      '..bababaaaaA..',
      '.baaaaaaaaaaA.',
      '.aAaAaAaAaAaA.',
      '.aaaaaaaaaaaA.',
      '.aAaAaAaAaAaA.',
      '.aaaaaaaaaaaA.',
      '.aAaAaAaAaAaA.',
      '..aaaaaaaaaA..',
      '..ab.ab.ab.A..',
      '..aA.aA.aA....',
      '..ab.ab.ab....',
      '..aA.aA.aA....',
      '..A..A..A.....',
    ],
  },
  bald: {
    down: [
      '..............',
      '..............',
      '..............',
      '..............',
      '..............',
      '..............',
      '..............',
      '.A..........A.',
      '.aA........Aa.',
      '..A........A..',
    ],
    left: [
      '..............',
      '..............',
      '..............',
      '..............',
      '..............',
      '..............',
      '..........aA..',
      '........SaaA..',
      '........saA...',
      '.........AA...',
    ],
    up: [
      '..............',
      '..............',
      '..............',
      '..............',
      '..............',
      '..............',
      '..............',
      '..aA......Aa..',
      '..aaaaaaaaaA..',
      '..AaaaaaaaAA..',
      '...AAAAAAA....',
    ],
  },
};

const SCARF = {
  down: [
    '..............',
    '....vvvuu.....',
    '...vvuuuuU....',
    '..vuuuuuuuU...',
    '.vuuuuuuuuuU..',
    '.uuuuuuuuuuUU.',
    '.uuuU....uUUU.',
    '.uU........UU.',
    '.uU........UU.',
    '.uU........UU.',
    '.uuU......UUU.',
    '..uuUUUUUUUU..',
    '..uuuuuuuuUU..',
  ],
  left: [
    '..............',
    '....vvvuu.....',
    '..vvuuuuuU....',
    '.vuuuuuuuuuU..',
    '.uuuuuuuuuuU..',
    '.uuuuuuuuuuuU.',
    '.uU....uuuuUU.',
    '.u.....uuuuUU.',
    '.u.....uuuuUU.',
    '.uu....uuuuU..',
    '..uuuuuuuUU...',
    '..uUUUUUUU....',
  ],
  up: [
    '..............',
    '....vvvuu.....',
    '...vvuuuuU....',
    '..vuuuuuuuU...',
    '.vuuuuuuuuuU..',
    '.uuuuuuuuuuUU.',
    '.uuuuuuuuuuUU.',
    '.uuuuuuuuuuUU.',
    '.uuuuuuuuuuUU.',
    '.uuuuuuuuuUUU.',
    '.uuuuuuuuuUUU.',
    '..uuuuuuuUUU..',
    '..uuuuuuuuUU..',
  ],
};

// Torso maps: 6 wide at x=5..10, rows y=17..23 (down/up); side: 5 wide at x=5..9.
const TORSO = {
  blazer: {
    down: ['dceecC', 'dceecC', 'dceecC', 'dceEcC', 'dceEcC', 'dceEcC', 'CCEECC'],
    up: ['dccccC', 'dccccC', 'dccccC', 'dccccC', 'dccccC', 'dccccC', 'CCCCCC'],
    left: ['ecccC', 'edccC', 'edccC', 'EdccC', 'EdccC', 'EdccC', 'CCCCC'],
  },
  suit: {
    down: ['dceecC', 'dcttcC', 'dcttcC', 'dcTtcC', 'dccccC', 'dccccC', 'CCCCCC'],
    up: ['dccccC', 'dccccC', 'dccccC', 'dccccC', 'dccccC', 'dccccC', 'CCCCCC'],
    left: ['ecccC', 'tdccC', 'tdccC', 'TdccC', 'ddccC', 'ddccC', 'CCCCC'],
  },
  sweater: {
    down: ['dcCCcC', 'dccccC', 'dccccC', 'dccccC', 'dccccC', 'dccccC', 'CdCdCC'],
    up: ['dccccC', 'dccccC', 'dccccC', 'dccccC', 'dccccC', 'dccccC', 'CdCdCC'],
    left: ['CcccC', 'dcccC', 'dcccC', 'dcccC', 'dcccC', 'dcccC', 'CdCdC'],
  },
  cardigan: {
    down: ['dceecC', 'dcEecC', 'dceecC', 'dcEecC', 'dceecC', 'dcEecC', 'CdEECC'],
    up: ['dccccC', 'dccccC', 'dccccC', 'dccccC', 'dccccC', 'dccccC', 'CdCdCC'],
    left: ['edccC', 'edccC', 'EdccC', 'edccC', 'EdccC', 'edccC', 'CdCdC'],
  },
  scrubs: {
    down: ['dcsscC', 'dcCScC', 'dccccC', 'dcccCC', 'dcCCCC', 'dccccC', 'dccccC'],
    up: ['dccccC', 'dccccC', 'dccccC', 'dccccC', 'dccccC', 'dccccC', 'dccccC'],
    left: ['scccC', 'CdccC', 'ddccC', 'ddccC', 'ddccC', 'ddccC', 'ddccC'],
  },
  coat: {
    down: ['dceecC', 'dcetcC', 'dcetcC', 'dceTcC', 'dceEcC', 'dceEcC', 'dcEEcC'],
    up: ['dccccC', 'dccccC', 'dccccC', 'dccccC', 'dccccC', 'dccccC', 'dccccC'],
    left: ['edccC', 'tdccC', 'tdccC', 'TdccC', 'edccC', 'edccC', 'edccC'],
  },
  buttondown: {
    down: ['dCccCC', 'dccCcC', 'dccCcC', 'dccCcC', 'dccCcC', 'dccCcC', 'FFyFFF'],
    up: ['dccccC', 'dccccC', 'dccccC', 'dccccC', 'dccccC', 'dccccC', 'FFFFFF'],
    left: ['CcccC', 'dcccC', 'dcccC', 'dcccC', 'dcccC', 'dcccC', 'yFFFF'],
  },
  hoodie: {
    down: ['dCCCCC', 'dcecCC', 'dcecCC', 'dccccC', 'dCCCCC', 'dccccC', 'CCCCCC'],
    up: ['dCCCCC', 'dccccC', 'dccccC', 'dccCcC', 'dccccC', 'dccccC', 'CCCCCC'],
    left: ['cccCC', 'ecccC', 'dcccC', 'dcccC', 'dCccC', 'dcccC', 'CCCCC'],
  },
  dress: {
    down: ['dcsscC', 'dccccC', 'dccccC', 'dccccC', 'CCCCCC', 'dccccC', 'dccccC'],
    up: ['dccccC', 'dccccC', 'dccccC', 'dccccC', 'CCCCCC', 'dccccC', 'dccccC'],
    left: ['scccC', 'dcccC', 'dcccC', 'dcccC', 'CCCCC', 'dcccC', 'dcccC'],
  },
  vest: {
    down: ['ieeieE', 'dcttcC', 'dcttcC', 'dccTcC', 'dccccC', 'dccccC', 'CCCCCC'],
    up: ['ieeeeE', 'dccccC', 'dccccC', 'dccccC', 'dccccC', 'dccccC', 'CCCCCC'],
    left: ['eiieE', 'tdccC', 'tdccC', 'TdccC', 'ddccC', 'ddccC', 'CCCCC'],
  },
};
const SLEEVE = { // which material the arms are, and sleeve length (rows of fabric before skin)
  blazer: ['top', 9], suit: ['top', 9], sweater: ['top', 9], cardigan: ['top', 9], scrubs: ['top', 2],
  coat: ['top', 9], buttondown: ['top', 9], hoodie: ['top', 9], dress: ['top', 2], vest: ['inner', 9],
};

function sleeveLetter(mat, shade) {
  if (mat === 'inner') return shade === 3 ? 'i' : shade === 1 ? 'E' : 'e';
  return shade === 3 ? 'd' : shade === 1 ? 'C' : 'c';
}

// Frame poses. bob: upper-body offset (+ = down). lag: the bob a frame earlier (long hair and loose cloth trail it).
// legs: [left, right] foot offset in front views (+ = nearer the viewer, - = lifted); side: side-view leg shape.
// arms: [left, right] hand offset in front views; swing: [near, far] side-view arm swing (- = forward).
// face: '' | 'blink' | 'glance'. phase: walk phase 0..7, or -1 standing.
const WALK = [
  { bob: 0, legs: [1, -1], side: 'contactA', arms: [-1, 1], swing: [2, -2] },
  { bob: 1, legs: [1, -2], side: 'downA', arms: [-1, 1], swing: [1, -1] },
  { bob: 0, legs: [0, -2], side: 'passA', arms: [0, 0], swing: [0, 0] },
  { bob: -1, legs: [0, 0], side: 'upA', arms: [0, 0], swing: [-1, 1] },
  { bob: 0, legs: [-1, 1], side: 'contactB', arms: [1, -1], swing: [-2, 2] },
  { bob: 1, legs: [-2, 1], side: 'downB', arms: [1, -1], swing: [-1, 1] },
  { bob: 0, legs: [-2, 0], side: 'passB', arms: [0, 0], swing: [0, 0] },
  { bob: -1, legs: [0, 0], side: 'upB', arms: [0, 0], swing: [1, -1] },
];
const IDLE = [
  { bob: 0, lag: 1 },
  { bob: 1, lag: 0 },
  { bob: 0, lag: 0, face: 'blink' },
  { bob: 0, lag: 0, face: 'glance' },
];
const POSE = {};
IDLE.forEach((p, i) => { POSE['idle' + i] = { legs: [0, 0], side: 'stand', arms: [0, 0], swing: [0, 0], face: '', phase: -1, ...p }; });
WALK.forEach((p, i) => { POSE['walk' + i] = { ...p, lag: WALK[(i + 7) % 8].bob, face: '', phase: i }; });
/** Per column: { bob, lag, phase, face } so overlays (badge rewards) move with the body. */
export const POSES = COLS.map((c) => { const p = POSE[c]; return { col: c, bob: p.bob, lag: p.lag, phase: p.phase, face: p.face }; });

function drawLegsFront(g, pose, spec, up) {
  const dress = spec.outfit === 'dress';
  const legTop = dress ? 26 : 23;
  const legs = [
    { x: dress ? 6 : 5, cols: dress ? 'ss' : 'qpP', dy: pose.legs[0] },
    { x: dress ? 8 : 8, cols: dress ? 'sS' : 'ppP', dy: pose.legs[1] },
  ];
  if (up) { // from behind, the opposite leg leads
    const t = legs[0].dy; legs[0].dy = legs[1].dy; legs[1].dy = t;
  }
  for (const leg of legs) {
    const bottom = 27 + Math.min(1, leg.dy);
    for (let y = legTop; y <= bottom; y++) {
      for (let i = 0; i < leg.cols.length; i++) {
        let ch = leg.cols[i];
        if (!dress && ch === 'q' && y > legTop + 1) ch = 'p';
        if (!dress && leg.dy < 0 && y === bottom) ch = 'P'; // a lifted knee: the shin turns into shadow
        g.put(leg.x + i, y, ch);
      }
    }
    for (let i = 0; i < 3; i++) {
      const sx = dress ? leg.x - (leg === legs[0] ? 1 : 0) + i : leg.x + i;
      // a lifted foot shows its sole; a planted one its toe cap
      g.put(sx, bottom + 1, up ? 'F' : leg.dy < 0 ? 'F' : (i === 0 ? 'z' : 'f'));
      g.put(sx, bottom + 2, 'F');
    }
  }
}

// Side-view leg shapes, facing left (forward = smaller x): x of each leg's left column per row y=23..27,
// foot start x (toe at the left), and how far a leg is lifted off the ground.
const SIDE_LEGS = {
  stand: { near: [6, 6, 6, 6, 6], nf: 5 },
  contactA: { near: [5, 5, 4, 4, 3], nf: 2, far: [7, 8, 8, 9, 9], ff: 9 },
  downA: { near: [5, 5, 5, 4, 4], nf: 3, far: [7, 7, 8, 8, 8], ff: 8 },
  passA: { near: [6, 6, 5, 5, 5], nf: 4, far: [7, 7, 7, 7, 7], ff: 6, flift: 1 },
  upA: { near: [6, 6, 6, 7, 7], nf: 6, far: [6, 6, 5, 5, 4], ff: 3, flift: 1 },
  contactB: { near: [7, 8, 8, 9, 9], nf: 9, far: [5, 5, 4, 4, 3], ff: 2 },
  downB: { near: [7, 7, 8, 8, 8], nf: 8, far: [5, 5, 5, 4, 4], ff: 3 },
  passB: { near: [7, 7, 7, 7, 7], nf: 6, nlift: 1, far: [6, 6, 5, 5, 5], ff: 4 },
  upB: { near: [6, 6, 5, 5, 4], nf: 3, nlift: 1, far: [6, 6, 6, 7, 7], ff: 6 },
};
function drawLegsSide(g, shape, spec) {
  const dress = spec.outfit === 'dress';
  const near = dress ? 's' : 'p';
  const nearS = dress ? 'S' : 'P';
  const far = dress ? 'S' : 'P';
  const top = dress ? 26 : 23;
  const s = SIDE_LEGS[shape] || SIDE_LEGS.stand;
  const rows = (arr) => arr.slice(Math.max(0, top - 23));
  if (s.far) {
    const fl = s.flift || 0;
    rows(s.far).forEach((x, i) => { if (top + i <= 27 - fl) { g.put(x, top + i, far); g.put(x + 1, top + i, far); g.put(x + 2, top + i, far); } });
    const fy = 28 - fl;
    for (let i = 0; i < 4; i++) { g.put(s.ff + i, fy, 'F'); g.put(s.ff + i, fy + 1, 'F'); }
  }
  const nl = s.nlift || 0;
  rows(s.near).forEach((x, i) => {
    if (top + i <= 27 - nl) { g.put(x, top + i, near); g.put(x + 1, top + i, near); g.put(x + 2, top + i, nearS); }
  });
  const ny = 28 - nl;
  for (let i = 0; i < 4; i++) { g.put(s.nf + i, ny, i === 0 ? 'z' : 'f'); g.put(s.nf + i, ny + 1, 'F'); }
}

function drawArmFront(g, x, handDy, bob, spec, left) {
  const [mat, len] = SLEEVE[spec.outfit] || ['top', 9];
  const top = 18 + bob;
  const handY = 23 + bob + handDy;
  for (let y = top; y < handY; y++) {
    const fabric = y - top < len;
    if (fabric) {
      g.put(x, y, sleeveLetter(mat, left ? 3 : 2));
      g.put(x + 1, y, sleeveLetter(mat, left ? 2 : 1));
    } else {
      g.put(x, y, left ? 's' : 's');
      g.put(x + 1, y, left ? 's' : 'S');
    }
  }
  g.put(x, handY, left ? 'h' : 's');
  g.put(x + 1, handY, left ? 's' : 'S');
}

// side arm: list of x per row (y = 18..22), hand at the end
const SIDE_ARM = {
  '-2': [6, 5, 5, 4, 4, 3],
  '-1': [6, 6, 5, 5, 5, 4],
  '0': [6, 6, 6, 6, 6, 6],
  '1': [6, 7, 7, 7, 8, 8],
  '2': [7, 7, 8, 8, 9, 9],
};
function drawArmSide(g, swing, bob, spec, far) {
  const [mat, len] = SLEEVE[spec.outfit] || ['top', 9];
  const xs = SIDE_ARM[String(swing)];
  for (let i = 0; i < 5; i++) {
    const y = 18 + bob + i;
    const fabric = i < len;
    const a = fabric ? sleeveLetter(mat, far ? 1 : 3) : (far ? 'S' : 'h');
    const b = fabric ? sleeveLetter(mat, 1) : 'S';
    g.put(xs[i], y, a);
    g.put(xs[i] + 1, y, b);
  }
  g.put(xs[5], 23 + bob, far ? 'S' : 's');
  g.put(xs[5] + 1, 23 + bob, 'S');
}

function drawTorso(g, dir, bob, spec) {
  const t = TORSO[spec.outfit] || TORSO.blazer;
  const rows = dir === 'left' ? t.left : dir === 'up' ? t.up : t.down;
  const x0 = 5;
  const tie = spec.tie;
  g.map(x0, 17 + bob, rows, (ch) => {
    if (!tie && (ch === 't' || ch === 'T')) return 'e';
    return ch;
  });
  // the torso continues 1px under the hem so a raised body never gaps above the legs
  if (bob < 0) g.map(x0, 23 + bob + 1, [rows[rows.length - 1]], (ch) => (ch === 't' || ch === 'T' ? 'C' : ch));
  if (spec.outfit === 'dress') { // flared skirt
    const y = 24;
    if (dir === 'left') g.map(4, y, ['dcccCC', 'dcccCC', 'CCCCCC'].map((r) => r));
    else g.map(4, y, ['dcccccCC', 'dccccccC', 'CCCCCCCC']);
  }
  if (spec.outfit === 'coat') { // lab coat skirt over the pants
    if (dir === 'down') g.map(5, 24, ['dc..cC', 'dc..cC', 'CC..CC']);
    else if (dir === 'up') g.map(5, 24, ['dccccC', 'dccccC', 'CCCCCC']);
    else g.map(5, 24, ['.dccC', '.dccC', '.CCCC']);
  }
  if (spec.outfit === 'hoodie' && dir === 'left') g.put(10, 17 + bob, 'C');
}

function drawAccessoriesBody(g, dir, bob, spec) {
  const acc = spec.acc || [];
  if (acc.includes('lanyard') && dir === 'down') {
    g.put(6, 17 + bob, 'l');
    g.put(9, 17 + bob, 'l');
    g.put(6, 18 + bob, 'l');
    g.put(9, 18 + bob, 'l');
    g.put(7, 19 + bob, 'l');
    g.put(8, 19 + bob, 'l');
    g.put(7, 20 + bob, 'x');
    g.put(8, 20 + bob, 'x');
    g.put(7, 21 + bob, 'X');
    g.put(8, 21 + bob, 'x');
  }
  if (acc.includes('lanyard') && dir === 'left') {
    g.put(6, 17 + bob, 'l');
    g.put(5, 18 + bob, 'l');
    g.put(5, 19 + bob, 'x');
    g.put(5, 20 + bob, 'X');
  }
}

// Eyes are the 'k' cells of the head map: a blink leaves only the lower lid line, a glance looks one pixel aside.
function faceMap(map, face) {
  if (!face) return map;
  return map.map((row, j) => {
    if (!row.includes('k')) return row;
    if (face === 'blink') return j === 4 ? row.replace(/k/g, 's') : row;
    const a = row.split('');
    const out = a.map((c) => (c === 'k' ? 's' : c));
    a.forEach((c, i) => { if (c === 'k' && i - 1 >= 0) out[i - 1] = 'k'; });
    return out.join('');
  });
}

function drawHead(g, dir, bob, spec, face = '') {
  const map = faceMap(dir === 'left' ? HEAD.left : dir === 'up' ? HEAD.up : HEAD.down, dir === 'up' ? '' : face);
  g.map(3, 8 + bob, map);
  const acc = spec.acc || [];
  if (acc.includes('beard')) {
    if (dir === 'down') g.map(3, 13 + bob, ['..........', 'A........A', 'Aa......aA', '.aaaaaaaa.', '..AaaaaA..']);
    if (dir === 'left') g.map(3, 13 + bob, ['......aA..', '......aA..', '..aaaaaA..', '...AaaA...']);
  }
  if (acc.includes('glasses')) {
    if (dir === 'down') g.map(4, 11 + bob, ['ggg..ggg', 'g..gg..g']);
    if (dir === 'left') g.map(3, 11 + bob, ['ggg', '..gggg']);
  }
  if (acc.includes('earrings')) {
    if (dir === 'down') { g.put(2, 14 + bob, 'y'); g.put(13, 14 + bob, 'y'); }
    if (dir === 'left') g.put(9, 15 + bob, 'y');
  }
}

// Hair below the chin (row 10 of the map on) trails the head by a frame, so long hair and braids swing.
const HAIR_LAG_ROW = 10;
function drawHair(g, dir, bob, spec, lag = bob) {
  const acc = spec.acc || [];
  const key = dir === 'up' ? 'up' : dir === 'left' ? 'left' : 'down';
  if (acc.includes('headscarf')) {
    g.map(1, 4 + bob, SCARF[key]);
    return;
  }
  const st = HAIRMAPS[spec.hair] || HAIRMAPS.crop;
  let m = st[key];
  if (typeof m === 'string') m = HAIRMAPS[m][key];
  g.map(1, 4 + bob, m.slice(0, HAIR_LAG_ROW));
  if (m.length > HAIR_LAG_ROW) {
    const tail = m.slice(HAIR_LAG_ROW);
    g.map(1, 4 + lag + HAIR_LAG_ROW, tail);
    // never open a gap between the hair above and the trailing ends
    if (lag > bob) g.map(1, 4 + bob + HAIR_LAG_ROW, [tail[0]]);
  }
}

function frameGrid(spec, dir, col) {
  const g = new Grid(FRAME_W, FRAME_H);
  const pose = POSE[col];
  const bob = pose.bob;
  const d = dir === 'right' ? 'left' : dir;
  if (d === 'left') {
    const sw = pose.swing || [0, 0];
    drawArmSide(g, sw[1], bob, spec, true);    // far arm behind
    drawLegsSide(g, pose.side, spec);
    drawTorso(g, d, bob, spec);
    drawAccessoriesBody(g, d, bob, spec);
    drawArmSide(g, sw[0], bob, spec, false);   // near arm in front
  } else {
    drawLegsFront(g, pose, spec, d === 'up');
    drawTorso(g, d, bob, spec);
    if (d === 'down') drawAccessoriesBody(g, d, bob, spec);
    const [la, ra] = pose.arms;
    drawArmFront(g, 3, d === 'up' ? ra : la, bob, spec, true);
    drawArmFront(g, 11, d === 'up' ? la : ra, bob, spec, false);
  }
  drawHead(g, d, bob, spec, pose.face);
  drawHair(g, d, bob, spec, pose.lag);
  return g;
}

function drawShadow(ctx, ox, oy) {
  ctx.save();
  ctx.fillStyle = 'rgba(27,23,38,0.30)';
  ctx.fillRect(ox + 4, oy + 30, 8, 1);
  ctx.fillRect(ox + 3, oy + 29, 10, 1);
  ctx.fillStyle = 'rgba(27,23,38,0.18)';
  ctx.fillRect(ox + 5, oy + 31, 6, 1);
  ctx.restore();
}

/** 192x128 spritesheet: rows down, left, right, up; cols idle0..idle3, walk0..walk7 (see COLS). */
export function drawSpritesheet(spec) {
  spec = spec || PLAYER_SPEC;
  const c = makeCanvas(FRAME_W * COLS.length, FRAME_H * DIRS.length);
  const ctx = c.getContext('2d');
  const rp = ramps(spec);
  DIRS.forEach((dir, row) => {
    COLS.forEach((col, ci) => {
      const g = frameGrid(spec, dir, col);
      const colors = resolve(g, rp);
      const ox = ci * FRAME_W;
      const oy = row * FRAME_H;
      drawShadow(ctx, ox, oy);
      blit(ctx, colors, FRAME_W, FRAME_H, ox, oy, dir === 'right');
    });
  });
  return c;
}

/** Frame index helper for Phaser spritesheets: frameIndex('left', 'walk2') */
export function frameIndex(dir, col) {
  return DIRS.indexOf(dir) * COLS.length + COLS.indexOf(col);
}

// ============================================================== PORTRAITS ===
const PW = 48;

function inEllipse(x, y, cx, cy, rx, ry) {
  const dx = (x + 0.5 - cx) / rx;
  const dy = (y + 0.5 - cy) / ry;
  return dx * dx + dy * dy <= 1;
}

// head silhouette: half-width per row
function headHW(y) {
  if (y < 9) return -1;
  if (y < 19) return 11 * Math.sqrt(Math.max(0, 1 - ((19 - y) / 10) ** 2));
  if (y <= 27) return 11;
  if (y <= 35) return 11 - (y - 27) * 0.78;
  return -1;
}
const HCX = 24;
function inHead(x, y) {
  const hw = headHW(y);
  return hw > 0 && Math.abs(x + 0.5 - HCX) <= hw;
}

function band4(v) {
  return v < -0.45 ? 0 : v < -0.05 ? 1 : v < 0.45 ? 2 : 3;
}
function litv(dx, dy) {
  const l = Math.hypot(dx, dy) || 1;
  return (dx * -0.62 + dy * -0.78) / l * Math.min(1, l);
}

// Hair masks for portraits: { back(x,y), front(x,y) } and a centre for lighting
function portraitHair(style) {
  const cap = (x, y, top = 6.5, rx = 13, hairline = 17) => inEllipse(x, y, 24, 19, rx, 19 - top + 0.5) && y < hairline;
  const sides = (x, y, ylen, w = 3) => (y >= 15 && y < ylen) && ((x >= 12.5 - 1 && x < 12.5 + w - 1) || (x >= 35.5 - w + 1 && x < 36.5));
  switch (style) {
    case 'crop':
      return {
        front: (x, y) => cap(x, y, 6, 12.6, 15 + ((x % 4) === 0 ? 1 : 0)) || sides(x, y, 22, 2),
        back: () => false,
      };
    case 'sidepart':
      return {
        front: (x, y) => cap(x, y, 5.5, 12.8, x < 30 ? 13 + Math.floor((30 - x) / 3.2) : 15) || sides(x, y, 22, 2),
        back: () => false,
      };
    case 'bob':
      return {
        front: (x, y) => cap(x, y, 5.5, 13, 17) || sides(x, y, 33, 3),
        back: (x, y) => inEllipse(x, y, 24, 22, 15, 14) && y < 34,
      };
    case 'long':
    case 'braids':
      return {
        front: (x, y) => cap(x, y, 5.5, 13, x > 23 && x < 25 ? 12 : 16) || sides(x, y, 30, 3),
        back: (x, y) => (inEllipse(x, y, 24, 20, 15, 13) || (y >= 20 && y < 46 && x >= 9 && x < 39)),
      };
    case 'wavy':
      return {
        front: (x, y) => cap(x, y, 5.5, 13, x > 22 && x < 26 ? 13 : 16) || sides(x, y, 31, 3),
        back: (x, y) => (inEllipse(x, y, 24, 20, 15, 13) || (y >= 20 && y < 41 && x >= 9 + ((y >> 1) % 2) && x < 39 - ((y >> 1) % 2))),
      };
    case 'curly':
      return {
        front: (x, y) => inEllipse(x, y, 24, 15, 14.5, 9.5) && y < 17 + ((x * 7) % 3 === 0 ? 1 : 0) || sides(x, y, 23, 2),
        back: (x, y) => inEllipse(x, y, 24, 17, 15.5, 11),
      };
    case 'afro':
      return {
        front: (x, y) => inEllipse(x, y, 24, 15, 16, 11) && y < 16 + ((x % 3) === 0 ? 1 : 0) || sides(x, y, 25, 3),
        back: (x, y) => inEllipse(x, y, 24, 17, 19, 15),
      };
    case 'bun':
      return {
        front: (x, y) => cap(x, y, 6, 12.6, 15) || inEllipse(x, y, 24, 5, 5.5, 4.5),
        back: () => false,
      };
    case 'ponytail':
      return {
        front: (x, y) => cap(x, y, 6, 12.8, x < 26 ? 15 : 16) || sides(x, y, 21, 2),
        back: (x, y) => (x >= 34 && x < 40 && y >= 16 && y < 38 - Math.abs(x - 37)),
      };
    case 'buzz':
      return {
        front: (x, y) => cap(x, y, 8, 11.8, 14) || sides(x, y, 19, 1),
        back: () => false,
      };
    case 'bald':
      return {
        front: (x, y) => sides(x, y, 24, 2) && y > 17,
        back: () => false,
      };
    default:
      return portraitHair('crop');
  }
}

const EYES = {
  // offsets relative to eye origin (top-left of a 4x4 box); k = dark, w = glint, h = lid/skin line
  neutral: ['.kk.', 'kwkk', 'kkkk', '.kk.'],
  talk: ['.kk.', 'kwkk', 'kkkk', '.kk.'],
  think: ['....', '.kkk', 'kkwk', '.kkk'],
  happy: ['....', '.kk.', 'k..k', '....'],
  worried: ['....', '.kk.', 'kwkk', '.kk.'],
};
const BROWS = {
  neutral: { l: [[0, 0], [1, 0], [2, 0], [3, 0]], r: [[0, 0], [1, 0], [2, 0], [3, 0]] },
  talk: { l: [[0, 0], [1, -1], [2, -1], [3, -1]], r: [[0, -1], [1, -1], [2, -1], [3, 0]] },
  think: { l: [[0, 1], [1, 1], [2, 1], [3, 1]], r: [[0, -1], [1, -2], [2, -2], [3, -1]] },
  happy: { l: [[0, 0], [1, -1], [2, -1], [3, 0]], r: [[0, 0], [1, -1], [2, -1], [3, 0]] },
  worried: { l: [[0, 1], [1, 0], [2, -1], [3, -1]], r: [[0, -1], [1, -1], [2, 0], [3, 1]] },
};
const MOUTH = {
  neutral: ['.mmm.'],
  talk: ['.mmm.', 'mkkkm', '.mrm.'],
  think: ['..mm.', '.m...'],
  happy: ['m...m', '.mkm.', '..m..'].map((r) => r),
  worried: ['.mmm.', 'm...m'],
};

/** 48x48 portrait (transparent background), matching the sprite's colours and hair. */
export function drawPortrait(spec, mood = 'neutral') {
  spec = spec || PLAYER_SPEC;
  if (!EYES[mood]) mood = 'neutral';
  const rp = ramps(spec);
  const W = PW;
  const cells = new Array(W * W).fill(null); // [mat, shade]
  const set = (x, y, mat, sh) => { if (x >= 0 && y >= 0 && x < W && y < W) cells[y * W + x] = [mat, sh]; };
  const get = (x, y) => (x >= 0 && y >= 0 && x < W && y < W ? cells[y * W + x] : null);
  const acc = spec.acc || [];
  const scarf = acc.includes('headscarf');
  const hair = scarf
    ? { front: (x, y) => inEllipse(x, y, 24, 20, 14, 14) && !(inHead(x, y) && y >= 15 && Math.abs(x + 0.5 - 24) < 9.5 && y < 33), back: (x, y) => inEllipse(x, y, 24, 21, 15.5, 16) || (y > 30 && y < 42 && Math.abs(x + 0.5 - 24) < 15) }
    : portraitHair(spec.hair);
  const hmat = scarf ? 'scarf' : 'hair';

  // 1) back hair
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    if (hair.back(x, y)) {
      const v = litv((x + 0.5 - 24) / 16, (y + 0.5 - 20) / 16);
      set(x, y, hmat, Math.max(1, band4(v * 0.8 - 0.25)));
    }
  }
  // 2) shoulders / torso
  const outfit = spec.outfit;
  for (let y = 36; y < W; y++) {
    const half = Math.min(19, 12 + (y - 36) * 1.6);
    for (let x = 0; x < W; x++) {
      const dx = x + 0.5 - 24;
      if (Math.abs(dx) > half) continue;
      let sh = dx < -half + 3 ? 3 : dx > half - 4 ? 1 : 2;
      if (y >= W - 2) sh = 1;
      set(x, y, 'top', sh);
    }
  }
  // sleeves edge line (arm separation)
  for (let y = 41; y < W; y++) { set(9, y, 'top', 1); set(38, y, 'top', 0); }
  // neckline per outfit
  const V = (depth, mat, sh, wTop = 5) => {
    for (let i = 0; i <= depth; i++) {
      const w = Math.max(0, wTop - Math.floor(i * wTop / Math.max(1, depth)));
      for (let x = 24 - w; x < 24 + w; x++) set(x, 36 + i, mat, sh);
    }
  };
  // neck first (skin), then garment details
  for (let y = 31; y < 39; y++) for (let x = 19; x < 29; x++) set(x, y, 'skin', x > 25 ? 1 : (y < 34 ? 1 : 2));
  if (outfit === 'suit' || outfit === 'vest' || (outfit === 'coat' && spec.tie)) {
    V(9, 'inner', 2, 6);
    for (let y = 37; y < W; y++) { const w = y < 39 ? 2 : y < 45 ? 1.5 : 2; for (let x = Math.round(24 - w); x < Math.round(24 + w); x++) set(x, y, 'accent', x < 24 ? 2 : 1); }
    set(23, 37, 'accent', 3);
    // lapels
    for (let i = 0; i < 9; i++) { set(17 + Math.floor(i / 2), 36 + i, 'top', 3); set(30 - Math.floor(i / 2), 36 + i, 'top', 1); }
    if (outfit === 'vest') for (let y = 36; y < W; y++) { for (const x of [10, 11, 12, 35, 36, 37]) set(x, y, 'inner', x < 24 ? 3 : 1); }
  } else if (outfit === 'blazer' || outfit === 'cardigan' || outfit === 'coat') {
    V(11, 'inner', 2, 5);
    for (let i = 0; i < 11; i++) { set(18 + Math.floor(i / 2.4), 36 + i, 'top', 3); set(29 - Math.floor(i / 2.4), 36 + i, 'top', 1); }
    if (outfit === 'cardigan') for (let y = 40; y < W; y += 3) set(22, y, 'brass', 2);
  } else if (outfit === 'scrubs' || outfit === 'dress') {
    V(outfit === 'scrubs' ? 7 : 3, 'skin', 2, outfit === 'scrubs' ? 4 : 7);
    if (outfit === 'scrubs') for (let x = 28; x < 34; x++) set(x, 42, 'top', 1);
  } else if (outfit === 'sweater') {
    for (let x = 18; x < 30; x++) { set(x, 36, 'top', 1); set(x, 37, 'top', 1); }
    for (let x = 20; x < 28; x++) set(x, 36, 'skin', 1);
  } else if (outfit === 'buttondown') {
    for (let x = 20; x < 28; x++) set(x, 36, 'skin', 1);
    for (let i = 0; i < 4; i++) { set(19 + i, 36 + i, 'top', 3); set(28 - i, 36 + i, 'top', 3); }
    for (let y = 40; y < W; y++) set(24, y, 'top', 1);
    for (let y = 41; y < W; y += 3) set(25, y, 'inner', 3);
  } else if (outfit === 'hoodie') {
    for (let y = 33; y < 39; y++) for (let x = 15; x < 33; x++) {
      if (Math.abs(x + 0.5 - 24) > 5 + (y - 33)) set(x, y, 'top', x < 24 ? 3 : 1);
    }
    for (let y = 39; y < 45; y++) { set(21, y, 'inner', 3); set(27, y, 'inner', 2); }
  }
  if (acc.includes('lanyard')) {
    for (let i = 0; i < 8; i++) { set(19 + Math.floor(i / 3), 36 + i, 'accent', 2); set(28 - Math.floor(i / 3), 36 + i, 'accent', 1); }
    for (let y = 43; y < 48; y++) for (let x = 21; x < 27; x++) set(x, y, 'badge', y === 43 ? 3 : 2);
    for (let x = 22; x < 26; x++) set(x, 45, 'badge', 1);
  }
  // 3) head
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    if (!inHead(x, y)) continue;
    const hw = headHW(y);
    const dx = x + 0.5 - HCX;
    let sh = 2;
    if (dx > hw - 3) sh = 1;                         // form shadow on the right
    if (y >= 33) sh = 1;                              // under the chin
    if (dx > hw - 2 && y > 28) sh = 1;
    if (dx < -hw + 4 && y > 14 && y < 26) sh = 3;     // lit left cheek/temple
    set(x, y, 'skin', sh);
  }
  // ears
  for (const ex of [12, 35]) for (let y = 22; y < 28; y++) for (let x = ex - 1; x < ex + 2; x++) {
    if (inEllipse(x, y, ex + 0.5, 25, 2, 3) && !inHead(x, y)) set(x, y, 'skin', ex > 24 ? 1 : 2);
  }
  set(12, 25, 'skin', 1); set(35, 25, 'skin', 0);
  // nose (shadow on the right of the bridge)
  set(25, 25, 'skin', 1); set(25, 26, 'skin', 1); set(25, 27, 'skin', 1); set(24, 28, 'skin', 1); set(23, 28, 'skin', 1);
  set(23, 27, 'skin', 3);
  // cheeks for happy
  if (mood === 'happy') {
    const bl = (spec.skin | 0) >= 3 ? 1 : 2;
    for (const cx of [15, 30]) { set(cx, 27, 'blush', bl); set(cx + 1, 27, 'blush', bl); set(cx + 2, 27, 'blush', bl); }
  }
  // 4) face: eyes, brows, mouth
  const eyes = EYES[mood];
  const eyeY = mood === 'happy' ? 22 : 21;
  for (const [ox, flip] of [[16, false], [28, true]]) {
    eyes.forEach((row, j) => {
      for (let i = 0; i < 4; i++) {
        const ch = row[flip && mood === 'think' ? i : i];
        if (ch === 'k') set(ox + i, eyeY + j, 'eye', 2);
        if (ch === 'w') set(ox + i, eyeY + j, 'eyew', 2);
      }
    });
    if (mood !== 'happy') { // lower lid / iris colour
      set(ox, eyeY + 3, 'skin', 1);
      set(ox + 3, eyeY + 3, 'skin', 1);
    }
    const brow = BROWS[mood][flip ? 'r' : 'l'];
    brow.forEach(([bx, by]) => set(ox + bx, 18 + by, 'hair', scarf ? 1 : 0));
    brow.forEach(([bx, by]) => set(ox + bx, 19 + by, 'hair', 1));
  }
  const mouth = MOUTH[mood];
  mouth.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const ch = row[i];
      const x = 22 + i;
      const y = 30 + j;
      if (ch === 'm') set(x, y, 'skin', 0);
      if (ch === 'k') set(x, y, 'eye', 2);
      if (ch === 'r') set(x, y, 'blush', 2);
    }
  });
  // 5) beard
  if (acc.includes('beard') && !scarf) {
    for (let y = 26; y < 37; y++) for (let x = 12; x < 36; x++) {
      if (!inHead(x, y)) continue;
      const dx = Math.abs(x + 0.5 - 24);
      const mouthHole = y >= 30 && y <= 31 + (mood === 'talk' ? 2 : 0) && dx < 3;
      if (mouthHole) continue;
      if (y >= 29 || dx > headHW(y) - 3) set(x, y, 'hair', x > 26 ? 1 : (y > 33 ? 1 : 2));
    }
    set(23, 29, 'hair', 1); set(24, 29, 'hair', 1); set(25, 29, 'hair', 1);
  }
  // 6) front hair / scarf
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    if (!hair.front(x, y)) continue;
    const v = litv((x + 0.5 - 24) / 14, (y + 0.5 - 14) / 12);
    let sh = band4(v);
    // a crisp sheen arc on the upper-left of the hair mass
    const r = Math.hypot(x + 0.5 - 21, y + 0.5 - 14);
    if (r > 7 && r < 8.6 && x < 24 && y < 14 && !scarf) sh = 3;
    // strand separations
    if (!scarf && (spec.hair === 'long' || spec.hair === 'bob' || spec.hair === 'wavy') && y > 18 && (x === 14 || x === 34)) sh = 1;
    set(x, y, hmat, Math.max(1, sh));
  }
  if (spec.hair === 'curly' || spec.hair === 'afro') { // clumped curls on top
    const r = rng(hashStr(spec.id || 'x'));
    for (let k = 0; k < 18; k++) {
      const cx = 12 + r() * 24;
      const cy = 5 + r() * 10;
      if (!hair.front(Math.floor(cx), Math.floor(cy)) && !hair.back(Math.floor(cx), Math.floor(cy))) continue;
      set(Math.floor(cx), Math.floor(cy), hmat, 3);
      set(Math.floor(cx) + 1, Math.floor(cy) + 1, hmat, 1);
    }
  }
  if (spec.hair === 'braids' && !scarf) {
    for (let y = 26; y < 46; y += 2) { set(11, y, 'hair', 3); set(36, y, 'hair', 3); }
  }
  if (spec.hair === 'ponytail' && !scarf) { set(35, 17, 'accent', 2); set(36, 17, 'accent', 2); }
  if (acc.includes('glasses')) {
    const frame = (x0) => {
      for (let i = 0; i < 6; i++) { set(x0 + i, 20, 'glass', 1); set(x0 + i, 25, 'glass', 1); }
      for (let j = 20; j < 26; j++) { set(x0, j, 'glass', 1); set(x0 + 5, j, 'glass', 1); }
      set(x0 + 1, 21, 'glass', 3);
    };
    frame(15);
    frame(27);
    set(21, 21, 'glass', 1); set(22, 21, 'glass', 1); set(25, 21, 'glass', 1); set(26, 21, 'glass', 1);
    set(13, 21, 'glass', 1); set(14, 21, 'glass', 1); set(33, 21, 'glass', 1); set(34, 21, 'glass', 1);
  }
  if (acc.includes('earrings') && !scarf) { set(12, 28, 'brass', 3); set(12, 29, 'brass', 2); set(35, 28, 'brass', 2); set(35, 29, 'brass', 1); }

  // 7) resolve with selective outline
  const g = { w: W, h: W, m: cells, get: (x, y) => get(x, y) };
  const colors = resolve(g, rp);
  const c = makeCanvas(W, W);
  blit(c.getContext('2d'), colors, W, W, 0, 0);
  return c;
}

const _cache = new Map();
/** Cached data URL of a portrait. */
export function portraitURL(spec, mood = 'neutral') {
  spec = spec || PLAYER_SPEC;
  const key = JSON.stringify(spec) + '|' + mood;
  if (_cache.has(key)) return _cache.get(key);
  const c = drawPortrait(spec, mood);
  const url = c.toDataURL ? c.toDataURL('image/png') : '';
  _cache.set(key, url);
  return url;
}

/** Cached spritesheet canvas (handy for Phaser textures.addSpriteSheet). */
const _sheets = new Map();
export function spritesheetFor(spec) {
  const key = JSON.stringify(spec);
  if (!_sheets.has(key)) _sheets.set(key, drawSpritesheet(spec));
  return _sheets.get(key);
}
