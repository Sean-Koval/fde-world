// Pixel art for badge rewards: hats, shades, backpack, cape, rides, the wizard, chicken and robot avatars, and
// small icons for emotes, auras and trails. dressSheet() takes the player's normal 96x128 sheet (4 rows: down,
// left, right, up; 6 columns: idle0, idle1, walk0..walk3; 16x32 frames) and returns a new sheet with what is worn.
// Everything is drawn in code from the game palette, in the same style as people.js: flat ramps with an outline
// taken from the darkest colour of the part it wraps. No Phaser here, so the career sheet can use it too.
import { PALETTE as P } from './palette.js';

const FW = 16, FH = 32;
const ROWS = ['down', 'left', 'right', 'up'];
const BOB = [0, 1, 0, -1, 0, -1];         // upper-body bob per column, as in people.js
const PHASE = [-1, -1, 0, 1, 2, 3];        // walk phase per column (-1 = standing)

function rgb(hex) { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function makeCanvas(w, h) {
  if (typeof document !== 'undefined') { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  throw new Error('cosmetics needs a canvas');
}

// One 16x32 frame as RGBA.
class Frame {
  constructor(d) { this.d = d || new Uint8ClampedArray(FW * FH * 4); }
  i(x, y) { return (y * FW + x) * 4; }
  ok(x, y) { return x >= 0 && y >= 0 && x < FW && y < FH; }
  alpha(x, y) { return this.ok(x, y) ? this.d[this.i(x, y) + 3] : 0; }
  solid(x, y) { return this.alpha(x, y) >= 200; }
  // mode 'front' paints over; 'back' paints only where the body is not (so it shows round its edges).
  put(x, y, hex, mode = 'front', a = 255) {
    if (!this.ok(x, y) || !hex) return;
    if (mode === 'back' && this.solid(x, y)) return;
    const o = this.i(x, y), [r, g, b] = rgb(hex);
    if (a >= 255) { this.d[o] = r; this.d[o + 1] = g; this.d[o + 2] = b; this.d[o + 3] = 255; return; }
    // soft pixel (glow, shadow): blend over what is there
    const k = a / 255, ea = this.d[o + 3] / 255, na = k + ea * (1 - k);
    if (na <= 0) return;
    for (let c = 0; c < 3; c++) this.d[o + c] = Math.round(([r, g, b][c] * k + this.d[o + c] * ea * (1 - k)) / na);
    this.d[o + 3] = Math.round(na * 255);
  }
  clear(x, y) { if (this.ok(x, y)) this.d.fill(0, this.i(x, y), this.i(x, y) + 4); }
  stripShadow() { for (let p = 0; p < FW * FH; p++) if (this.d[p * 4 + 3] < 200) this.d.fill(0, p * 4, p * 4 + 4); }
  shiftUp(n) {
    if (n <= 0) return;
    const out = new Uint8ClampedArray(FW * FH * 4);
    out.set(this.d.subarray(n * FW * 4), 0);
    this.d = out;
  }
  flip() {
    const out = new Uint8ClampedArray(FW * FH * 4);
    for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
      const a = this.i(x, y), b = this.i(FW - 1 - x, y);
      for (let c = 0; c < 4; c++) out[b + c] = this.d[a + c];
    }
    this.d = out;
  }
  // Paint a letter map at (x0, y0). pal maps letters to colours; out maps letters to their outline colour
  // (a string means one outline colour for all, null means no outline). Outline goes on empty cells next to
  // painted ones, like people.js does for bodies.
  paint(x0, y0, rows, pal, out = null, mode = 'front') {
    const h = rows.length, w = Math.max(...rows.map(r => r.length));
    const at = (i, j) => (j >= 0 && j < h && i >= 0 && i < rows[j].length && pal[rows[j][i]] ? rows[j][i] : null);
    if (out) {
      for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) {
        if (at(i, j)) continue;
        let n = null;
        for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) { const c = at(i + dx, j + dy); if (c) { n = c; break; } }
        if (!n) continue;
        const oc = typeof out === 'string' ? out : out[n];
        if (oc) this.put(x0 + i, y0 + j, oc, mode);
      }
    }
    for (let j = 0; j < h; j++) for (let i = 0; i < rows[j].length; i++) { const c = at(i, j); if (c) this.put(x0 + i, y0 + j, pal[c], mode); }
  }
}

// ------------------------------------------------------------------ hats ---
const HAT = {
  beanie: {
    pal: { w: P.white, W: P.s4, r: P.r2, h: P.r3, R: P.r1, k: P.r1, K: P.r0 }, out: P.r0,
    draw(f, c) {
      f.paint(2, 1 + c.bob, [
        '.....wW.....',
        '....wwWW....',
        '....rhrr....',
        '..rrhhrrrR..',
        '.rhhrrrrrrR.',
        '.rhrrrrrrrRR',
        'rrrrrrrrrrRR',
        'kKkKkKkKkKkK',
      ], this.pal, { w: P.s2, W: P.s2, r: P.r0, h: P.r0, R: P.r0, k: P.r0, K: P.r0 });
    },
  },
  cap: {
    pal: { u: P.u2, U: P.u1, h: P.u3, B: P.u0, y: P.y2, b: P.ink2 }, out: P.ink,
    draw(f, c) {
      const y = 3 + c.bob;
      f.paint(2, y, [
        '.....yy.....',
        '...uuhuuu...',
        '..uhhuuuuU..',
        '.uhuuuuuuuU.',
        '.uuuuuuuuuUU',
        '.UUUUUUUUUUU',
      ], this.pal, { u: P.u0, U: P.u0, h: P.u0, y: P.w1 });
      if (c.dir === 'down') f.paint(2, y + 6, ['..BBBBBBBB..'], this.pal, P.ink);
      if (c.dir === 'left') f.paint(0, y + 5, ['BBBBBB', '.bbb..'], this.pal, P.ink);
      if (c.dir === 'up') f.paint(5, y + 5, ['.yy.'], this.pal, null);
    },
  },
  hardhat: {
    pal: { y: P.y2, Y: P.y1, h: P.y3, w: P.white, b: P.y1, B: P.y0 }, out: P.w1,
    draw(f, c) {
      const y = 3 + c.bob;
      f.paint(2, y, [
        '....yyyy....',
        '..yhywyyyy..',
        '.yhyywyyyyY.',
        '.yyyywyyyyY.',
        '.yyyywyyyYYY',
      ], this.pal, P.w1);
      f.paint(c.dir === 'left' ? 0 : 1, y + 5, [c.dir === 'left' ? 'bbbbbbbbbbbbbb' : 'bbbbbbbbbbbbbb', '.BBBBBBBBBBBB.'], this.pal, P.w1);
    },
  },
  crown: {
    pal: { y: P.y2, Y: P.y1, b: P.y3, r: P.r2, g: P.g3, u: P.u3 }, out: P.w1,
    draw(f, c) {
      f.paint(3, 2 + c.bob, [
        'b...bb...b',
        'Y..YyyY..Y',
        'YyYyyyyYyY',
        c.dir === 'up' ? 'YyyyyyyyyY' : 'Yyyrygyryy',
        'YyyyyyyyyY',
        'YYYYYYYYYY',
      ], this.pal, P.w1);
      // a glint that moves along the band
      const gx = [4, 6, 8, 10, 8, 6][c.col] ?? 6;
      f.put(gx, 3 + c.bob + 4, P.white);
    },
  },
  headphones: {
    pal: { n: P.s1, h: P.s3, c: P.t1, C: P.t0, t: P.t2, r: P.r2 }, out: P.ink,
    draw(f, c) {
      const y = 4 + c.bob;
      if (c.dir === 'left') {
        f.paint(4, y, ['.hnnnnh.', 'n......n'], this.pal, null);
        f.paint(8, y + 2, ['n', 'n', 'n', 'n'], this.pal, null);
        f.paint(7, y + 6, ['tcc', 'cCc', 'ccC', '.r.'], this.pal, P.ink);
        return;
      }
      f.paint(2, y, ['...hnnnnnn...', '..n........n.', '.n..........n'], this.pal, null);
      f.paint(1, y + 3, ['n', 'n', 'n'], this.pal, null);
      f.paint(14, y + 3, ['n', 'n', 'n'], this.pal, null);
      f.paint(1, y + 6, ['tc', 'cC', 'cC', 'Cc'], this.pal, P.ink);
      f.paint(13, y + 6, ['ct', 'Cc', 'Cc', 'cC'], this.pal, P.ink);
    },
  },
};

// ------------------------------------------------------------------ face ---
const FACE = {
  shades: {
    pal: { O: P.ink, k: P.ink2, h: P.u3, g: P.s0 },
    draw(f, c) {
      const y = 11 + c.bob;
      if (c.dir === 'down') f.paint(4, y, ['OOOOOOOO', 'OhkOOhkO'], this.pal, null);
      else if (c.dir === 'left') f.paint(2, y, ['OOOOOgggg', '.OhkO....'], this.pal, null);
      else f.paint(3, y, ['g........g'], this.pal, null);
    },
  },
};

// ------------------------------------------------------------------ back ---
const GREEN = { g: P.g2, G: P.g1, h: P.g3, w: P.w2, W: P.w1, y: P.y2 };
const RED = { r: P.r2, R: P.r1, h: P.r3, y: P.y2, Y: P.y1 };
const BACK = {
  backpack: {
    draw(f, c) {
      const y = 16 + c.bob;
      if (c.dir === 'down') {
        f.paint(5, y + 1, ['W....W', 'W....W', 'w....w', 'y....y', 'W....W'], GREEN, null);
        f.paint(3, y - 1, ['.hgggggG.', 'hgggggggG'], GREEN, P.g0, 'back');
      } else if (c.dir === 'left') {
        f.paint(10, y, ['.hgg.', 'hgggG', 'wwwwW', 'ggygG', 'ggggG', 'gGggG', 'GGGGG'], GREEN, P.g0);
        f.paint(7, y + 1, ['W', 'W', 'w'], GREEN, null);
      } else {
        f.paint(4, y, ['..hhgg..', '.hggggG.', 'hggggggG', 'wwwwwwwW', 'gggyyggG', 'ggggggGG', 'gGGggGGG', 'ggggggGG', 'GGGGGGGG'], GREEN, P.g0);
      }
    },
  },
  cape: {
    draw(f, c) {
      const y = 16 + c.bob, ph = c.phase;
      const hemA = 'RrRRRrRRRR', hemB = 'RRrRRRrRRR';
      const hem = ph < 0 ? hemA : (ph % 2 ? hemB : hemA);
      const body = [
        '..rrrrrr..',
        '.rhrrrrrR.',
        '.rhrrrrrR.',
        '.rhrrrrrRR',
        'rhrrrrrrRR',
        'rhrrrrrrRR',
        'rrrrrrrrRR',
        'rrrrrrrrRR',
        'rrrrRrrrRR',
        'rrrRrrrRRR',
        'rrrRrrrRRR',
        hem,
      ];
      if (ph >= 0 && ph % 2 === 0) body.push(ph === 0 ? '.R..R..R..' : '..R..R..R.');
      if (c.dir === 'up') { f.paint(3, y, body, RED, P.r0); return; }
      if (c.dir === 'down') {
        f.paint(3, y, body, RED, P.r0, 'back');
        f.paint(4, y + 1, ['r......r'], RED, null);
        f.paint(5, y + 1, ['.y..y.'], RED, null);
        return;
      }
      // left: it hangs behind the back and streams out when walking
      const still = ['.rrr....', 'rrrrr...', 'rrrrrR..', 'rhrrrR..', 'rhrrrR..', 'rrrrrRR.', 'rrrrrRR.', 'rrrrrRR.', 'rrrrrRR.', 'rrrrRRR.', 'rrrRrRR.', '.rRRrRR.'];
      const flow = ['.rrr....', 'rrrrrr..', 'rhrrrrr.', 'rhrrrrRR', '.rrrrrRR', '.rrrrrRR', '..rrrrRR', '..rrrrRR', '...rrRRR', ph % 2 ? '...rRRR.' : '....rRRR', ph % 2 ? '....rR..' : '.....RR.'];
      f.paint(8, y, ph < 0 ? still : flow, RED, P.r0, 'back');
      f.paint(6, y + 1, ['rr', 'y.'], RED, null);
    },
  },
};

// ----------------------------------------------------------------- rides ---
const RIDE = {
  skateboard: {
    lift: 3,
    pal: { d: P.r2, D: P.r1, h: P.r3, k: P.ink2, s: P.s2, W: P.white, V: P.c3 },
    draw(f, c) {
      const spin = c.col % 2 ? 'V' : 'W', spin2 = c.col % 2 ? 'W' : 'V';
      shadow(f, 2, 13, 0.32);
      if (c.dir === 'left') {
        f.paint(0, 25, ['d..............d', 'hddddddddddddddD'.slice(0, 16), '..sss......sss..', `..${spin}${spin2}........${spin}${spin2}..`], this.pal, P.ink);
        return;
      }
      f.paint(4, 26, ['.dddddd.', 'hddddddD', 's......s', spin + '......' + spin2], this.pal, P.ink);
    },
  },
  hoverboard: {
    lift: 5,
    pal: { h: P.t3, t: P.t2, T: P.t1, u: P.u4, U: P.u3, y: P.y2 },
    draw(f, c) {
      const glow = [P.t3, P.u4, P.t3, P.u3][c.col % 4];
      for (let x = 2; x < 14; x++) f.put(x, 29, glow, 'front', 70);
      for (let x = 4; x < 12; x++) f.put(x, 30, glow, 'front', 110);
      for (let x = 5; x < 11; x++) f.put(x, 31, glow, 'front', 60);
      const dots = c.col % 2 ? '..U...u...U...u.' : '..u...U...u...U.';
      if (c.dir === 'left') {
        f.paint(0, 24 - c.hover, ['.hhhhhhhhhhhhhh.', 'tTyTTTTTTTTTTyTt'.slice(0, 16), '.TTTTTTTTTTTTTT.'], this.pal, P.t0);
        f.paint(0, 27 - c.hover, [dots], this.pal, null);
        return;
      }
      f.paint(3, 25 - c.hover, ['.hhhhhhhh.', 'tTTyyTTTTt', '.TTTTTTTT.'], this.pal, P.t0);
      f.paint(3, 28 - c.hover, [dots.slice(0, 10)], this.pal, null);
    },
  },
};
function shadow(f, x0, w, a) { for (let x = x0; x < x0 + w; x++) f.put(x, 30, P.ink, 'front', Math.round(a * 255)); for (let x = x0 + 2; x < x0 + w - 2; x++) f.put(x, 31, P.ink, 'front', Math.round(a * 150)); }

// --------------------------------------------------------------- wizard ---
// The wizard reuses your own body drawn in a plum robe with a white beard; these are the parts on top.
export const WIZARD_LOOK = { outfit: 'sweater', top: 'plum', inner: 'plum', accent: 'mustard', bottom: 'plum', shoes: 'dark', hairColor: 'white', beard: true };
// The body spec to draw for what is worn (the wizard changes your clothes and adds a white beard).
export function wornSpec(spec, worn = {}) {
  if (worn.avatar !== 'wizard') return spec;
  const acc = (spec.acc || []).filter(a => a !== 'headscarf' && a !== 'beard');
  return { ...spec, ...WIZARD_LOOK, acc: [...acc, 'beard'] };
}
const WIZ = { p: P.p1, P: P.p0, h: '#b48ad0', y: P.y2, Y: P.y1, b: P.y3, w: P.w2, W: P.w1 };
function wizardHat(f, c) {
  const y = c.bob - 1;
  const tipL = c.phase >= 0 && c.phase % 2 ? 1 : 0;   // the tip swings as you walk
  f.paint(1 + tipL, y, [
    '..........pp..',
    '.........pPp..',
    '........ppP...',
  ], WIZ, P.ink);
  f.paint(1, y + 3, [
    '.......ppP....',
    '......pbpP....',
    '.....hpppPP...',
    '....hppppyPP..',
    '...hpyppppPP..',
    '..YYYYYYYYYYY.',
    'PPPPPPPPPPPPPP',
  ], WIZ, P.ink);
}
function wizardRobe(f, c) {
  const sway = c.phase < 0 ? 0 : (c.phase % 2 ? 0 : (c.phase === 0 ? -1 : 1));
  const rows = c.dir === 'left'
    ? ['.pppppppP.', '.pppppppP.', 'ppphppppPP', 'pphppppPPP', 'pppppppPPP', 'YyYyYyYyYY']
    : ['.pppppppP.', '.pphppppP.', 'pphpppppPP', 'pphppppPPP', 'ppppppPPPP', 'YyYyYyYyYY'];
  f.paint(3 + sway, 23, rows.map(r => r.replace(/y/g, 'y')), WIZ, P.ink);
}
function wizardStaff(f, c) {
  const gem = [P.t3, P.u3, P.k1, P.y2, P.t3, P.u4][c.col];
  const x = c.dir === 'up' ? 13 : 1, mode = c.dir === 'up' ? 'back' : 'front';
  const top = 9 + c.bob;
  f.paint(x, top + 2, ['W', 'w', 'w', 'W', 'w', 'w', 'W', 'w', 'w', 'W', 'w', 'w', 'W', 'w', 'w', 'W', 'w', 'W'], WIZ, P.w0, mode);
  f.paint(x - 1, top - 1, ['.y.', 'y.y', '.Y.'], WIZ, null, mode);
  f.put(x, top, gem, mode);
  if (c.col === 1 || c.col === 4) f.put(x + 1, top - 2, P.white, mode);
}

// ------------------------------------------------------------- avatars ---
// Whole sheets drawn from scratch. Each frame is a 16x32 letter grid resolved with an outline.
const CHICK = { w: P.white, c: P.c3, C: P.c2, r: P.r2, R: P.r1, y: P.y2, Y: P.y1, k: P.ink, o: P.y0, O: P.y1 };
const CHICK_OUT = { w: P.c0, c: P.c0, C: P.c0, r: P.r0, R: P.r0, y: P.w1, Y: P.w1, k: null, o: P.w1, O: P.w1 };
const CHICK_LEGS = {
  stand: ['......o..o......', '.....oO.oO......'],
  stepA: ['.....o....o.....', '....oO....oO....'],
  pass: ['.......o........', '......oOo.......'],
  stepB: ['......o.o.......', '.....oOoO.......'],
};
const CHICKEN = {
  left: {
    head: ['.....rr.........', '....rRrr........', '....wwwww.......', '...wwwwwww......', '..ywkwwwwc......', '.yYwwwwwwc......', '..rwwwwwwc......', '...rwwwwwcw.....'],
    body: ['....wwwwwwww..w.', '...wwwwwwwwwwww.', '...wwwwwwwwwwwc.', '...wwwcCCcwwwwc.', '...wwccCCCcwwwc.', '...wwwcccCcwwc..', '....wwwccccwwc..', '.....wwwwwwcc...', '......cccccc....'],
  },
  down: {
    head: ['.......rr.......', '......rRrr......', '.....wwwwww.....', '....wwwwwwww....', '....wkwwwwkw....', '....wwwyYwww....', '....wwwrrwww....', '.....wwrrww.....'],
    body: ['...wwwwwwwwww...', '..cwwwwwwwwwwc..', '.Ccwwwwwwwwwwc C', '.CcwwwwwwwwwwcC.', '..cwwwwwwwwwwc..', '...wwwwwwwwww...', '....wwwwwwww....', '.....cccccc.....', '......cccc......'],
  },
  up: {
    head: ['.......rr.......', '......rRrr......', '.....wwwwww.....', '....wwwwwwww....', '....wwwwwwwc....', '....wwwwwwwc....', '.....wwwwwc.....', '......wwww......'],
    body: ['...wwwwcwwwww...', '..cwwwcwcwwwwc..', '.CcwwwwcwwwwcC..', '.CcwwwwwwwwwwcC.', '..cwwwwwwwwwwc..', '...wwwwwwwwww...', '....wwwwwwww....', '.....cccccc.....', '......cccc......'],
  },
};
function chickenFrame(dir, col) {
  const f = new Frame(), ph = PHASE[col], d = CHICKEN[dir];
  const legs = ph < 0 ? CHICK_LEGS.stand : [CHICK_LEGS.stepA, CHICK_LEGS.pass, CHICK_LEGS.stepB, CHICK_LEGS.pass][ph];
  const bob = ph === 1 || ph === 3 ? -1 : 0;
  const peck = col === 1 ? 1 : 0;                              // idle: a little peck
  const hx = dir === 'left' && (ph === 0 || ph === 2) ? -1 : 0;   // walking: the head bobs forward
  shadow(f, 4, 9, 0.3);
  f.paint(0, 28, legs, CHICK, CHICK_OUT);
  f.paint(0, 19 + bob, d.body.map(r => r.replace(' ', '.')), CHICK, CHICK_OUT);
  f.paint(hx, 11 + bob + peck, d.head, CHICK, CHICK_OUT);
  if (dir !== 'up' && col === 1) f.put(dir === 'left' ? 4 + hx : 5, 15 + peck, P.c3);  // blink on one eye frame
  return f;
}

const BOT = { m: P.s4, h: P.s5, d: P.s3, D: P.s2, n: P.s1, v: P.ink2, e: P.t3, E: P.t1, R: P.r3, r: P.r1, a: P.y2, b: P.g4, c: P.u3 };
const BOT_OUT = P.s0;
function robotFrame(dir, col) {
  const f = new Frame(), ph = PHASE[col];
  const bob = ph === 1 || ph === 3 ? -1 : 0;
  const bulb = col % 2 ? 'r' : 'R';
  const eye = col === 1 ? 'E' : 'e';
  const lights = ['abc', 'bca', 'cab', 'abc', 'bca', 'cab'][col];
  shadow(f, 3, 10, 0.3);
  // legs and feet (no bob); walking lifts one leg
  const lift = ph === 0 ? [1, 0] : ph === 2 ? [0, 1] : [0, 0];
  if (dir === 'left') {
    const lx = ph === 0 ? [5, 9] : ph === 2 ? [9, 5] : [7, 7];
    f.paint(lx[1], 22, ['dd', 'Dd', 'dd', 'Dd', 'dd'], BOT, BOT_OUT);
    f.paint(lx[1] - 1, 27, ['nnn', 'nnn'], BOT, BOT_OUT);
    f.paint(lx[0], 22 - lift[0], ['dd', 'Dd', 'dd', 'Dd', 'dd'], BOT, BOT_OUT);
    f.paint(lx[0] - 1, 27 - lift[0], ['nnn', 'nnn'], BOT, BOT_OUT);
  } else {
    f.paint(5, 22 - lift[0], ['dd', 'Dd', 'dd', 'Dd', 'dd', 'nnn', 'nnn'].map((r, i) => (i >= 5 ? r : r)), BOT, BOT_OUT);
    f.paint(9, 22 - lift[1], ['dd', 'dD', 'dd', 'dD', 'dd', 'nnn', 'nnn'], BOT, BOT_OUT);
  }
  const y = bob;
  // torso
  if (dir === 'down') {
    f.paint(3, 14 + y, ['hhhhhhhhhd', 'hmmmmmmmmd', 'hmnnnnnnmd', `hmn${lights}nnmd`, 'hmnnnnnnmd', 'hmmmmmmmmd', 'dddddddddd', '.nnnnnnnn.'], BOT, BOT_OUT);
  } else if (dir === 'up') {
    f.paint(3, 14 + y, ['hhhhhhhhhd', 'hmmmmmmmmd', 'hmDmDmDmmd', 'hmDmDmDmmd', 'hmDmDmDmmd', 'hmmmmmmmmd', 'dddddddddd', '.nnnnnnnn.'], BOT, BOT_OUT);
  } else {
    f.paint(4, 14 + y, ['hhhhhhhd', 'hmmmmmmd', 'hmnnnnmd', `hm${lights}nmd`, 'hmnnnnmd', 'hmmmmmmd', 'dddddddd', '.nnnnnn.'], BOT, BOT_OUT);
  }
  // arms swing opposite to the legs
  const sw = ph === 0 ? [1, -1] : ph === 2 ? [-1, 1] : [0, 0];
  const arm = ['hd', 'md', 'md', 'md', 'Dd', 'nn'];
  if (dir === 'left') {
    f.paint(7 + sw[0], 15 + y, ['hd', 'md', 'md', 'md', 'Dd', 'nn'], BOT, BOT_OUT);
  } else {
    f.paint(1, 15 + y + sw[0], arm, BOT, BOT_OUT);
    f.paint(13, 15 + y + sw[1], arm, BOT, BOT_OUT);
  }
  // head
  if (dir === 'down') {
    f.paint(3, 5 + y, ['hhhhhhhhhh', 'hmmmmmmmmd', 'mvvvvvvvvd', `mv${eye}${eye}vv${eye}${eye}vd`, 'mvvvvvvvvd', 'mmmmmmmmmd', 'mmnmnmnmmd', 'dddddddddd'], BOT, BOT_OUT);
    f.paint(6, 13 + y, ['nnnn'], BOT, BOT_OUT);
    f.paint(7, 2 + y, [bulb + bulb, 'nn', 'nn'], BOT, BOT_OUT);
  } else if (dir === 'up') {
    f.paint(3, 5 + y, ['hhhhhhhhhh', 'hmmmmmmmmd', 'mmmmmmmmmd', 'mmDDDDDDmd', 'mmmmmmmmmd', 'mmDDDDDDmd', 'mmmmmmmmmd', 'dddddddddd'], BOT, BOT_OUT);
    f.paint(6, 13 + y, ['nnnn'], BOT, BOT_OUT);
    f.paint(7, 2 + y, [bulb + bulb, 'nn', 'nn'], BOT, BOT_OUT);
  } else {
    // facing left: a visor at the front, a dial on the side
    f.paint(3, 5 + y, ['hhhhhhhhh', 'hmmmmmmmd', 'vvvvmmmmd', `v${eye}${eye}vmDDmd`, 'vvvvmDDmd', 'mmmmmmmmd', 'mmnmnmmmd', 'ddddddddd'], BOT, BOT_OUT);
    f.paint(6, 13 + y, ['nnnn'], BOT, BOT_OUT);
    f.paint(8, 2 + y, [bulb + bulb, 'nn', 'nn'], BOT, BOT_OUT);
  }
  return f;
}

// --------------------------------------------------------------- sheets ---
function framesOf(canvas) {
  const ctx = canvas.getContext('2d');
  const out = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) {
    const f = new Frame(new Uint8ClampedArray(ctx.getImageData(c * FW, r * FH, FW, FH).data));
    out.push(f);
  }
  return out;
}
function sheetOf(frames) {
  const cv = makeCanvas(FW * 6, FH * 4), ctx = cv.getContext('2d');
  frames.forEach((f, k) => {
    const img = ctx.createImageData(FW, FH); img.data.set(f.d);
    ctx.putImageData(img, (k % 6) * FW, Math.floor(k / 6) * FH);
  });
  return cv;
}
const clone = f => new Frame(new Uint8ClampedArray(f.d));

/**
 * Dress a sheet. base is the 96x128 canvas of the player's own look (for the wizard, drawn with WIZARD_LOOK).
 * worn maps slot -> item id ({avatar, hat, face, back, ride}). Returns a new canvas; base is not changed.
 */
export function dressSheet(base, worn = {}) {
  const av = worn.avatar || null;
  let src;
  if (av === 'chicken' || av === 'robot') {
    const fn = av === 'chicken' ? chickenFrame : robotFrame;
    src = [];
    for (const dir of ROWS) for (let col = 0; col < 6; col++) {
      if (dir === 'right') { const f = fn('left', col); f.flip(); src.push(f); } else src.push(fn(dir, col));
    }
  } else src = framesOf(base);
  const human = !av || av === 'wizard';
  const ride = RIDE[worn.ride] || null;
  const out = [];
  ROWS.forEach((row, r) => {
    for (let col = 0; col < 6; col++) {
      // when riding you stand still on the board: walk columns reuse the idle frames
      const sc = ride ? (col === 1 || col === 3 || col === 5 ? 1 : 0) : col;
      const f = clone(src[r * 6 + sc]);
      const dir = row === 'right' ? 'left' : row;
      if (row === 'right') f.flip();
      const c = { dir, col: sc, bob: BOB[sc], phase: ride ? -1 : PHASE[col], hover: 0 };
      if (human) {
        if (av === 'wizard') wizardStaff(f, c);
        const back = BACK[worn.back];
        if (back) back.draw(f, c);
        if (av === 'wizard') wizardRobe(f, c);
        const face = FACE[worn.face];
        if (face) face.draw(f, c);
        if (av === 'wizard') wizardHat(f, c);
        else if (HAT[worn.hat]) HAT[worn.hat].draw(f, c);
      }
      if (ride) {
        f.stripShadow();
        const hover = worn.ride === 'hoverboard' && (col === 3 || col === 5 || col === 1) ? 1 : 0;
        f.shiftUp(ride.lift + hover);
        ride.draw(f, { ...c, col, hover });
      }
      if (row === 'right') f.flip();
      out.push(f);
    }
  });
  return sheetOf(out);
}

// ----------------------------------------------------------------- icons ---
// 9x9 pixel icons for emotes, auras and trails (emotes also pop over your head in the world).
const ICON_PAL = { k: P.ink, w: P.white, W: P.s4, s: P.s3, r: P.r2, R: P.r1, h: P.r3, y: P.y2, Y: P.y1, b: P.y3, g: P.g3, G: P.g2, l: P.g4, t: P.t3, T: P.t2, u: P.u3, U: P.u2, p: P.p1, P: P.p0, n: P.k1, c: P.c3, C: P.c2, o: P.y0 };
export const ICONS = {
  wave: ['..c.c....', '.cc.cc...', '.cccccc..', 'cccccccc.', '.cccccCc.', '..cccccC.', '..cccCC..', '...CC....', '.........'],
  thumbs: ['...c.....', '..cc.....', '..cc.....', 'CccccccC.', 'Ccccccc..', 'CccccccC.', 'Ccccccc..', 'CccccCC..', '.........'],
  heart: ['.........', '.rr...rr.', 'rhhr.rrrR', 'rhrrrrrrR', 'rrrrrrrrR', '.rrrrrrR.', '..rrrrR..', '...rrR...', '....R....'],
  idea: ['...yyy...', '..ybyyy..', '.ybbyyyY.', '.ybyyyyY.', '.yyyyyYY.', '..yyyYY..', '...sss...', '...WWW...', '....s....'],
  dance: ['....uuuu.', '....u..u.', '....u..u.', '....u..u.', '..uuu.uuu', '.uuuu.uuu', '.uuu..uu.', '.........', '.........'],
  confetti: ['r...y..u.', '..g...n..', 'y...u...r', '...r..g..', '.u..y....', 'n....r..y', '..g...u..', 'y..n....g', '...r..y..'],
  backflip: ['....y....', '...yby...', 'yyyybyyyy', '.yybbbyy.', '..yyyyy..', '..yy.yy..', '.yy...yy.', '.y.....y.', '.........'],
  glow: ['...lll...', '.lGgggGl.', '.GgggggG.', 'lggwwwggl', 'lggwwwggl', 'lggwwwggl', '.GgggggG.', '.lGgggGl.', '...lll...'],
  sparkle: ['....w....', '....t....', '..w.T.w..', '.wtTwTtw.', '..w.T.w..', '....t....', '.w..w..b.', 'btb...byb', '.b.....b.'],
  golden: ['..bbbbb..', '.b.....b.', 'b..yyy..b', '..yybyy..', '..ybbby..', '..yybyy..', 'b..yyy..b', '.b.....b.', '..bbbbb..'],
  footprints: ['.........', '.tt......', 'tTTt.....', '.tt..tt..', '.....tTt.', '..tt..tt.', '.tTTt....', '..tt.....', '.........'],
  rainbow: ['.........', '..rrrrr..', '.ryyyyyr.', 'ryggggg.r', 'yguuuuug.', 'gup...pug', 'up.....pu', 'p.......p', '.........'],
};
export function iconCanvas(id, scale = 3) {
  const rows = ICONS[id];
  if (!rows) return null;
  const cv = makeCanvas(9 * scale, 9 * scale), ctx = cv.getContext('2d');
  rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) { const c = ICON_PAL[row[x]]; if (c) { ctx.fillStyle = c; ctx.fillRect(x * scale, y * scale, scale, scale); } } });
  return cv;
}
// The 9x9 icon as one small canvas at 1x, for Phaser textures.
export const iconRows = id => ICONS[id] || null;
export const ICON_COLORS = ICON_PAL;
