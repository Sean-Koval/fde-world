// Pixel art for badge rewards: hats, shades, backpack, cape, rides, the wizard, chicken and robot avatars, and
// small icons for emotes, auras and trails. dressSheet() takes the player's normal sheet from people.js (4 rows:
// down, left, right, up; 12 columns: idle0..idle3, walk0..walk7; 16x32 frames) and returns a new sheet with what
// is worn. Every part reads the body's pose for its column (bob, the bob a frame earlier, walk phase), so hats ride
// the head, loose things (pompom, backpack, cape, wizard hat tip) trail a frame behind, and capes and robes sway.
// A sheet with a ride has 8 extra rows on top of each frame, so a hat is never cut off when the board lifts you.
// Everything is drawn in code from the game palette, in the same style as people.js: flat ramps with an outline
// taken from the darkest colour of the part it wraps. No Phaser here, so the wardrobe preview can use it too.
import { PALETTE as P } from './palette.js';
import { POSES as POSES12 } from './people.js';

const FW = 16, FH = 32;
export const RIDE_PAD = 10;                // extra rows on top of each frame when riding
const ROWS = ['down', 'left', 'right', 'up'];
// The older 6-column sheet (idle0, idle1, walk0..walk3), still drawn by the placeholder art.
const POSES6 = [
  { bob: 0, lag: 1, phase: -1 }, { bob: 1, lag: 0, phase: -1 },
  { bob: 0, lag: -1, phase: 0 }, { bob: -1, lag: 0, phase: 3 }, { bob: 0, lag: -1, phase: 4 }, { bob: -1, lag: 0, phase: 7 },
];
/** Pose per column for a sheet with this many columns: { bob, lag, phase, idle, t }. */
export function posesFor(cols) {
  const src = cols === POSES12.length ? POSES12 : POSES6;
  let k = 0;
  return src.map((p) => {
    const idle = p.phase < 0 ? k++ : -1;
    return { bob: p.bob, lag: p.lag ?? p.bob, phase: p.phase, idle, t: p.phase >= 0 ? p.phase : idle, face: p.face || '' };
  });
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function rgb(hex) { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function makeCanvas(w, h) {
  if (typeof document !== 'undefined') { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  throw new Error('cosmetics needs a canvas');
}

// One 16x32 frame as RGBA. A tall frame (h > 32) keeps the same coordinates for the 16x32 body, with oy
// extra rows above it (y can go negative down to -oy), so a ride can lift you without cutting off your hat.
class Frame {
  constructor(d, h = FH, oy = 0) { this.h = h; this.oy = oy; this.d = d || new Uint8ClampedArray(FW * h * 4); }
  i(x, y) { return ((y + this.oy) * FW + x) * 4; }
  ok(x, y) { return x >= 0 && x < FW && y + this.oy >= 0 && y + this.oy < this.h; }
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
  stripShadow() { for (let p = 0; p < FW * this.h; p++) if (this.d[p * 4 + 3] < 200) this.d.fill(0, p * 4, p * 4 + 4); }
  shiftUp(n) {
    if (n <= 0) return;
    const out = new Uint8ClampedArray(FW * this.h * 4);
    out.set(this.d.subarray(n * FW * 4), 0);
    this.d = out;
  }
  flip() {
    const out = new Uint8ClampedArray(FW * this.h * 4);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < FW; x++) {
      const a = (y * FW + x) * 4, b = (y * FW + FW - 1 - x) * 4;
      for (let c = 0; c < 4; c++) out[b + c] = this.d[a + c];
    }
    this.d = out;
  }
  // The same frame with pad empty rows on top.
  tall(pad) {
    const d = new Uint8ClampedArray(FW * (FH + pad) * 4);
    d.set(this.d, FW * pad * 4);
    return new Frame(d, FH + pad, pad);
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

// A small four-point star, drawn only round the figure's edges (never over the face). Legendary rewards use it.
function twinkle(f, x, y, big = false, col = P.y3) {
  f.put(x, y, P.white, 'back');
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) f.put(x + dx, y + dy, col, 'back');
  if (big) for (const [dx, dy] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) f.put(x + dx, y + dy, col, 'back', 150);
}
// Loose things trail the head: -1, 0 or +1 rows from where the body is now.
const trail = c => clamp(c.lag - c.bob, -1, 1);
// A soft sideways sway over the walk (or a slow one standing): -1, 0 or +1.
const SWAY_WALK = [0, -1, -1, 0, 0, 1, 1, 0];
const sway = c => (c.moving ? SWAY_WALK[c.t % 8] : (c.idle === 1 ? 1 : 0));

// ------------------------------------------------------------------ hats ---
const HAT = {
  beanie: {
    pal: { w: P.white, W: P.s4, r: P.r2, h: P.r3, R: P.r1, k: P.r1, K: P.r0 },
    draw(f, c) {
      // the pompom bounces a frame behind the head
      f.paint(6, 1 + c.bob + trail(c), ['.wW.', 'wwWW', '.WW.'], this.pal, P.s2);
      f.paint(2, 3 + c.bob, [
        '....rhrr....',
        '..rrhhrrrR..',
        '.rhhrrrrrrR.',
        '.rhrrrrrrrRR',
        'rrrrrrrrrrRR',
        'kKkKkKkKkKkK',
      ], this.pal, P.r0);
    },
  },
  cap: {
    pal: { u: P.u2, U: P.u1, h: P.u3, B: P.u0, y: P.y2, b: P.ink2 },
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
    pal: { y: P.y2, Y: P.y1, h: P.y3, w: P.white, b: P.y1, B: P.y0, l: P.y3 },
    draw(f, c) {
      const y = 3 + c.bob;
      f.paint(2, y, [
        '....yyyy....',
        '..yhywyyyy..',
        '.yhyywyyyyY.',
        '.yyyywyyyyY.',
        '.yyyywyyyYYY',
      ], this.pal, P.w1);
      f.paint(1, y + 5, ['bbbbbbbbbbbbbb', '.BBBBBBBBBBBB.'], this.pal, P.w1);
      // a head lamp on the front that flickers on now and then
      if (c.dir === 'down') f.paint(6, y + 2, [c.t % 4 === 1 ? 'ww' : 'll'], this.pal, P.y0);
      if (c.dir === 'left') f.paint(2, y + 2, [c.t % 4 === 1 ? 'w' : 'l'], this.pal, P.y0);
    },
  },
  crown: {
    pal: { y: P.y2, Y: P.y1, b: P.y3, r: P.r2, g: P.g3, u: P.u3, w: P.white },
    draw(f, c) {
      const y = 2 + c.bob;
      f.paint(3, y, [
        'b...bb...b',
        'Y..YyyY..Y',
        'YyYyyyyYyY',
        c.dir === 'up' ? 'YyyyyyyyyY' : 'Yyyrygyryy',
        'YyyyyyyyyY',
        'YYYYYYYYYY',
      ], this.pal, P.w1);
      // a glint runs along the band as you walk; standing, a jewel catches the light
      if (c.moving) {
        const gx = 3 + (c.t % 8) + (c.t >= 4 ? 1 : 0);
        f.put(gx, y + 4, P.white); f.put(gx - 1, y + 4, P.y3);
      } else if (c.idle === 2 && c.dir !== 'up') f.put(8, y + 3, P.white);
      // legendary: a star twinkles off a point of the crown
      if (c.t === 1 || c.t === 5) twinkle(f, c.t === 1 ? 2 : 13, y - 1);
      if (!c.moving && c.idle === 3) twinkle(f, 13, y + 1, true);
    },
  },
  headphones: {
    pal: { n: P.s1, h: P.s3, c: P.t1, C: P.t0, t: P.t2, r: P.r2, m: P.t3, M: P.t2 },
    draw(f, c) {
      const y = 4 + c.bob;
      if (c.dir === 'left') {
        f.paint(4, y, ['.hnnnnh.', 'n......n'], this.pal, null);
        f.paint(8, y + 2, ['n', 'n', 'n', 'n'], this.pal, null);
        f.paint(7, y + 6, ['tcc', 'cCc', 'ccC', '.r.'], this.pal, P.ink);
      } else {
        f.paint(2, y, ['...hnnnnnn...', '..n........n.', '.n..........n'], this.pal, null);
        f.paint(1, y + 3, ['n', 'n', 'n'], this.pal, null);
        f.paint(14, y + 3, ['n', 'n', 'n'], this.pal, null);
        f.paint(1, y + 6, ['tc', 'cC', 'cC', 'Cc'], this.pal, P.ink);
        f.paint(13, y + 6, ['ct', 'Cc', 'Cc', 'cC'], this.pal, P.ink);
      }
      // the ear cups pulse to the beat, and standing still a note floats up
      if (c.t % 2 === 1) { if (c.dir === 'left') f.put(8, y + 7, P.t3); else { f.put(2, y + 7, P.t3); f.put(13, y + 7, P.t3); } }
      if (!c.moving && c.idle >= 1) f.paint(c.idle === 1 ? 12 : 13, y - 3 - (c.idle - 1), ['.M', '.m', 'mm'], this.pal, null, 'back');
    },
  },
};

// ------------------------------------------------------------------ face ---
const FACE = {
  shades: {
    pal: { O: P.ink, k: P.ink2, h: P.u3, g: P.s0 },
    draw(f, c) {
      const y = 11 + c.bob;
      const shine = (c.moving && c.t % 4 === 3) || c.idle === 3;
      if (c.dir === 'down') {
        f.paint(4, y, ['OOOOOOOO', 'OhkOOhkO'], this.pal, null);
        if (shine) { f.put(5, y, P.white); f.put(9, y, P.white); }
      } else if (c.dir === 'left') {
        f.paint(2, y, ['OOOOOgggg', '.OhkO....'], this.pal, null);
        if (shine) f.put(3, y, P.white);
      } else f.paint(3, y, ['g........g'], this.pal, null);
    },
  },
};

// ------------------------------------------------------------------ back ---
const GREEN = { g: P.g2, G: P.g1, h: P.g3, w: P.w2, W: P.w1, y: P.y2 };
const RED = { r: P.r2, R: P.r1, h: P.r3, y: P.y2, Y: P.y1 };
// put letters into a 16-wide grid and paint it in one go, so the outline wraps the whole shape
function sketch() { const rows = []; return { set(x, y, ch) { if (x < 0 || x >= FW || y < 0) return; while (rows.length <= y) rows.push('.'.repeat(FW)); const r = rows[y]; rows[y] = r.slice(0, x) + ch + r.slice(x + 1); }, rows }; }

const BACK = {
  backpack: {
    draw(f, c) {
      const y = 16 + c.bob, py = 16 + c.bob + trail(c);   // the pack itself lags a frame behind the straps
      const kx = c.moving ? SWAY_WALK[c.t % 8] : 0;        // the zip pull swings
      if (c.dir === 'down') {
        f.paint(3, py - 1, ['.hgggggG.', 'hgggggggG'], GREEN, P.g0, 'back');
        f.paint(5, y + 1, ['W....W', 'W....W', 'w....w', 'y....y', 'W....W'], GREEN, null);
      } else if (c.dir === 'left') {
        f.paint(10, py, ['.hgg.', 'hgggG', 'wwwwW', 'ggygG', 'ggggG', 'gGggG', 'GGGGG'], GREEN, P.g0);
        f.paint(7, y + 1, ['W', 'W', 'w'], GREEN, null);
        f.put(13 + Math.max(0, kx), py + 3, P.y2); f.put(13 + Math.max(0, kx), py + 4, P.y1);
      } else {
        f.paint(4, py, ['..hhgg..', '.hggggG.', 'hggggggG', 'wwwwwwwW', 'gggyyggG', 'ggggggGG', 'gGGggGGG', 'ggggggGG', 'GGGGGGGG'], GREEN, P.g0);
        f.put(8 + kx, py + 4, P.y2); f.put(8 + kx, py + 5, P.y1);
      }
    },
  },
  cape: {
    // Drawn pixel by pixel: it hangs from the shoulders, flares at the hem, sways as you walk and streams
    // out behind you when you walk sideways (or ride). Folds move with the stride; the hem ripples.
    draw(f, c) {
      const y0 = 16 + c.bob, s = sketch(), t = c.t % 8;
      const flow = c.moving;
      if (c.dir === 'left') {
        const H = 12;
        for (let j = 0; j < H; j++) {
          const tr = flow ? Math.round(j * 0.32) : (c.idle === 1 && j > 7 ? 1 : 0);
          const wave = flow && j > 3 ? [0, 1, 1, 0][(j + t) % 4] : 0;
          const L = 8 + tr + wave, w = j < 2 ? 3 : (flow && j > 6 ? 5 : 4);
          for (let x = L; x < Math.min(FW, L + w); x++) {
            let ch = 'r';
            if (x === L + w - 1 || x === FW - 1) ch = 'R';
            else if (j >= 4 && x === L + 2 && (j + t) % 3 !== 0) ch = 'R';
            else if (j >= 1 && j <= 4 && x === L + 1) ch = 'h';
            if (j === H - 1 && (x + t) % 3 === 0) continue;   // ragged, moving hem
            s.set(x, j, ch);
          }
        }
        f.paint(0, y0 + 1, s.rows, RED, P.r0, 'back');
        f.paint(6, y0 + 1, ['rr', 'y.'], RED, null);
        return;
      }
      const H = c.dir === 'up' ? 12 : 12;
      const sw = sway(c);
      for (let j = 0; j < H; j++) {
        const off = Math.round(sw * j / (H - 1));
        let L = j === 0 ? 4 : 3, R = j === 0 ? 11 : 12;
        if (c.dir === 'down') { L -= 1; R += 1; }               // seen from the front only its edges show
        if (j >= 8 && (flow || c.dir === 'down')) { L -= 1; R += 1; }
        L += off; R += off;
        for (let x = L; x <= R; x++) {
          let ch = 'r';
          if (x >= R - 1 && j >= 2) ch = 'R';
          else if (x === L + 1 && j >= 1 && j <= 7) ch = 'h';
          else if (j >= 4 && (x === L + 3 + (flow ? t % 2 : 0) || x === L + 7 - (flow ? t % 2 : 0))) ch = 'R';
          if (j === H - 1 && (x + (flow ? t : 0)) % 3 === 0) ch = '.';
          if (ch !== '.') s.set(x, j, ch);
        }
      }
      if (c.dir === 'up') {
        f.paint(0, y0, s.rows, RED, P.r0);
        f.paint(5, y0, ['Y....Y'], RED, null);
        return;
      }
      f.paint(0, y0, s.rows, RED, P.r0, 'back');
      // front: the cape drapes over both shoulders, held by a gold clasp
      f.paint(3, y0 + 1, ['hr....rR', 'r......R'], RED, null);
      f.paint(5, y0 + 1, ['y....y'], RED, null);
    },
  },
};

// ----------------------------------------------------------------- rides ---
const HOVER_WALK = [1, 2, 2, 2, 1, 0, 0, 0];
const HOVER_IDLE = [0, 1, 1, 0];
const RIDE = {
  skateboard: {
    lift: 3,
    pal: { d: P.r2, D: P.r1, h: P.r3, k: P.ink2, s: P.s2, W: P.white, V: P.c3, S: P.s3 },
    // the body dips onto the board over a crack in the pavement
    dip: c => (c.moving && (c.t === 2 || c.t === 6) ? 1 : 0),
    draw(f, c) {
      const spin = ['WV', 'VS', 'SW'][c.t % 3];
      shadow(f, 2, 13, 0.32);
      if (c.dir === 'left') {
        f.paint(0, 25, ['d..............d', 'hddddddddddddddD', '..sss......sss..', `..${spin}........${spin}..`], this.pal, P.ink);
        if (c.moving) {
          // speed lines behind you and a puff of dust off the back wheel
          const len = [3, 2, 1, 2][c.t % 4];
          for (const [ly, k] of [[13, 0], [17, 1], [21, 2]]) {
            const l = Math.max(1, len - k + (c.t % 2));
            for (let x = FW - l; x < FW; x++) f.put(x, ly + k % 2, P.white, 'back', 130);
          }
          if (c.t % 4 === 0) { f.put(14, 29, P.c3, 'back', 150); f.put(15, 28, P.c3, 'back', 90); }
        }
        return;
      }
      f.paint(4, 26, ['.dddddd.', 'hddddddD', 's......s', spin[0] + '......' + spin[1]], this.pal, P.ink);
      if (c.moving && c.dir === 'down' && c.t % 4 === 0) { f.put(3, 30, P.c3, 'back', 140); f.put(12, 30, P.c3, 'back', 140); }
    },
  },
  hoverboard: {
    lift: 5,
    pal: { h: P.t3, t: P.t2, T: P.t1, u: P.u4, U: P.u3, y: P.y2 },
    hover: c => (c.moving ? HOVER_WALK[c.t % 8] : HOVER_IDLE[c.t % 4]),
    draw(f, c) {
      // the glow underneath pulses, brighter the closer the board is to the ground
      const glow = [P.t3, P.u4, P.t3, P.u3][c.t % 4];
      const k = 1.25 - c.hover * 0.2;
      for (let x = 2; x < 14; x++) f.put(x, 29, glow, 'front', Math.round(70 * k));
      for (let x = 4; x < 12; x++) f.put(x, 30, glow, 'front', Math.round(110 * k));
      for (let x = 5; x < 11; x++) f.put(x, 31, glow, 'front', Math.round(60 * k));
      const dots = c.t % 2 ? '..U...u...U...u.' : '..u...U...u...U.';
      if (c.dir === 'left') {
        f.paint(0, 24 - c.hover, ['.hhhhhhhhhhhhhh.', 'tTyTTTTTTTTTTyTt', '.TTTTTTTTTTTTTT.'], this.pal, P.t0);
        f.paint(0, 27 - c.hover, [dots], this.pal, null);
        if (c.moving) for (let i = 0; i < 3; i++) {   // exhaust sparks drift back
          const x = 9 + ((c.t * 2 + i * 3) % 7), yy = 28 - c.hover + (i % 2);
          f.put(x, yy, i === 1 ? P.u4 : P.t3, 'back', 220 - (x - 9) * 25);
        }
      } else {
        f.paint(3, 25 - c.hover, ['.hhhhhhhh.', 'tTTyyTTTTt', '.TTTTTTTT.'], this.pal, P.t0);
        f.paint(3, 28 - c.hover, [dots.slice(0, 10)], this.pal, null);
      }
      // legendary: a star skips off the nose of the board
      if (c.t === 2 || c.t === 6) twinkle(f, c.t === 2 ? 1 : 14, 23 - c.hover, false, P.u4);
      if (!c.moving && c.idle === 2) twinkle(f, 14, 22 - c.hover, true, P.u4);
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
  // the floppy tip trails behind: back when you walk sideways, side to side otherwise, and a frame late
  const tx = c.dir === 'left' ? (c.moving ? 1 : 0) : (c.moving ? SWAY_WALK[c.t % 8] : (c.idle === 1 ? 1 : 0));
  f.paint(1 + tx, y + trail(c), [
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
  // the stars on the hat take turns to shine
  const st = [[6, y + 4], [9, y + 6], [4, y + 7]][c.t % 3];
  if (c.dir !== 'up') f.put(st[0] + 1, st[1], P.y3);
}
function wizardRobe(f, c) {
  const sw = c.moving ? SWAY_WALK[c.t % 8] : 0;
  const hem = c.moving ? ['YyYyYyYyYY', 'yYyYyYyYYY'][c.t % 2] : 'YyYyYyYyYY';
  const rows = c.dir === 'left'
    ? ['.pppppppP.', '.pppppppP.', 'ppphppppPP', 'pphppppPPP', 'pppppppPPP', hem]
    : ['.pppppppP.', '.pphppppP.', 'pphpppppPP', 'pphppppPPP', 'ppppppPPPP', hem];
  // the top of the robe stays put; the hem swings with the stride
  f.paint(3, 23, rows.slice(0, 3), WIZ, P.ink);
  f.paint(3 + sw, 26, rows.slice(3), WIZ, P.ink);
}
const GEM = [P.t3, P.u3, P.u4, P.k1, P.y2, P.y3, P.t3, P.u4, P.k1, P.u3, P.y2, P.t3];
function wizardStaff(f, c) {
  const gem = GEM[c.t % GEM.length];
  const x = c.dir === 'up' ? 13 : 1, mode = c.dir === 'up' ? 'back' : 'front';
  // the staff swings a little with the stride
  const top = 9 + c.bob + (c.moving && c.dir !== 'left' ? (c.t % 4 < 2 ? 0 : 1) : 0);
  f.paint(x, top + 2, ['W', 'w', 'w', 'W', 'w', 'w', 'W', 'w', 'w', 'W', 'w', 'w', 'W', 'w', 'w', 'W', 'w', 'W'], WIZ, P.w0, mode);
  f.paint(x - 1, top - 1, ['.y.', 'y.y', '.Y.'], WIZ, null, mode);
  f.put(x, top, gem, mode);
  // legendary: magic motes rise off the gem
  if (c.t % 4 === 1) f.put(x + 1, top - 2, P.white, 'back');
  if (c.t % 4 === 2) { f.put(x, top - 3, gem, 'back', 200); f.put(x + 1, top - 2, P.white, 'back', 160); }
  if (c.t % 4 === 3) f.put(x - 1, top - 4, gem, 'back', 120);
  if (!c.moving && c.idle === 2) twinkle(f, x + 1, top - 3, true, gem);
}

// ------------------------------------------------------------- avatars ---
// Whole sheets drawn from scratch. Each frame is a 16x32 letter grid resolved with an outline.
const CHICK = { w: P.white, c: P.c3, C: P.c2, r: P.r2, R: P.r1, y: P.y2, Y: P.y1, k: P.ink, o: P.y0, O: P.y1 };
const CHICK_OUT = { w: P.c0, c: P.c0, C: P.c0, r: P.r0, R: P.r0, y: P.w1, Y: P.w1, k: null, o: P.w1, O: P.w1 };
const CHICK_LEGS = {
  stand: ['......o..o......', '.....oO.oO......'],
  stepA: ['.....o....o.....', '....oO....oO....'],
  liftA: ['.....o....o.....', '....oO....O.....'],
  pass: ['.......o........', '......oOo.......'],
  stepB: ['......o.o.......', '.....oOoO.......'],
  liftB: ['......o.o.......', '.....O..oO......'],
};
const CHICK_WALK = ['stepA', 'liftA', 'pass', 'pass', 'stepB', 'liftB', 'pass', 'pass'];
const CHICKEN = {
  left: {
    head: ['.....rr.........', '....rRrr........', '....wwwww.......', '...wwwwwww......', '..ywkwwwwc......', '.yYwwwwwwc......', '..rwwwwwwc......', '...rwwwwwcw.....'],
    body: ['....wwwwwwww..w.', '...wwwwwwwwwwww.', '...wwwwwwwwwwwc.', '...wwwcCCcwwwwc.', '...wwccCCCcwwwc.', '...wwwcccCcwwc..', '....wwwccccwwc..', '.....wwwwwwcc...', '......cccccc....'],
    flap: ['....wwwwwwww..w.', '...wwwwwwwwwwww.', '...wwwcCCCcwwwc.', '...wwcCCCCCcwwc.', '...wwwccCCcwwwc.', '...wwwwcccwwwc..', '....wwwwwwwwwc..', '.....wwwwwwcc...', '......cccccc....'],
  },
  down: {
    head: ['.......rr.......', '......rRrr......', '.....wwwwww.....', '....wwwwwwww....', '....wkwwwwkw....', '....wwwyYwww....', '....wwwrrwww....', '.....wwrrww.....'],
    body: ['...wwwwwwwwww...', '..cwwwwwwwwwwc..', '.Ccwwwwwwwwwwc.C', '.CcwwwwwwwwwwcC.', '..cwwwwwwwwwwc..', '...wwwwwwwwww...', '....wwwwwwww....', '.....cccccc.....', '......cccc......'],
    flap: ['...wwwwwwwwww...', 'C.cwwwwwwwwwwc.C', 'CccwwwwwwwwwwccC', '..cwwwwwwwwwwc..', '..cwwwwwwwwwwc..', '...wwwwwwwwww...', '....wwwwwwww....', '.....cccccc.....', '......cccc......'],
  },
  up: {
    head: ['.......rr.......', '......rRrr......', '.....wwwwww.....', '....wwwwwwww....', '....wwwwwwwc....', '....wwwwwwwc....', '.....wwwwwc.....', '......wwww......'],
    body: ['...wwwwcwwwww...', '..cwwwcwcwwwwc..', '.CcwwwwcwwwwcC..', '.CcwwwwwwwwwwcC.', '..cwwwwwwwwwwc..', '...wwwwwwwwww...', '....wwwwwwww....', '.....cccccc.....', '......cccc......'],
    flap: ['...wwwwcwwwww...', 'C.cwwwcwcwwwwc.C', 'CccwwwwcwwwwccC.', '..cwwwwwwwwwwc..', '..cwwwwwwwwwwc..', '...wwwwwwwwww...', '....wwwwwwww....', '.....cccccc.....', '......cccc......'],
  },
};
function chickenFrame(dir, p) {
  const f = new Frame(), ph = p.phase, d = CHICKEN[dir];
  const legs = CHICK_LEGS[ph < 0 ? 'stand' : CHICK_WALK[ph % 8]];
  const bob = ph >= 0 && ph % 4 >= 2 ? -1 : 0;
  const peck = p.idle === 1 ? 1 : 0;                                 // standing: a little peck
  let hx = dir === 'left' && ph >= 0 && ph % 4 < 2 ? -1 : 0;         // walking: the head bobs forward
  if (p.idle === 3) hx = dir === 'up' ? 0 : 1;                       // a look over the shoulder
  const flap = p.idle === 3 || (ph >= 0 && ph % 4 === 3);            // wings ruffle
  shadow(f, 4, 9, 0.3);
  f.paint(0, 28, legs, CHICK, CHICK_OUT);
  f.paint(0, 19 + bob, (flap ? d.flap : d.body), CHICK, CHICK_OUT);
  f.paint(hx, 11 + bob + peck, d.head, CHICK, CHICK_OUT);
  // the comb wobbles a frame late
  if (p.lag !== p.bob && dir !== 'up') f.put((dir === 'left' ? 5 : 8) + hx, 11 + bob + peck - 1, P.r2);
  if (dir !== 'up' && p.idle === 2) {                                 // blink
    if (dir === 'left') f.put(4 + hx, 15 + peck + bob, P.white);
    else { f.put(5 + hx, 15 + bob, P.white); f.put(10 + hx, 15 + bob, P.white); }
  }
  return f;
}

const BOT = { m: P.s4, h: P.s5, d: P.s3, D: P.s2, n: P.s1, v: P.ink2, e: P.t3, E: P.t1, R: P.r3, r: P.r1, a: P.y2, b: P.g4, c: P.u3, x: P.ink };
const BOT_OUT = P.s0;
const BOT_LIFT = [[1, 0], [2, 0], [1, 0], [0, 0], [0, 1], [0, 2], [0, 1], [0, 0]];
const BOT_LX = [[5, 9], [5, 9], [6, 8], [7, 7], [9, 5], [9, 5], [8, 6], [7, 7]];
const BOT_SWING = [[1, -1], [1, -1], [0, 0], [0, 0], [-1, 1], [-1, 1], [0, 0], [0, 0]];
function robotFrame(dir, p) {
  const f = new Frame(), ph = p.phase;
  const bob = ph >= 0 ? (ph % 4 === 3 ? -1 : 0) : (p.idle === 1 ? 1 : 0);
  const bulb = p.t % 2 ? 'r' : 'R';
  const eye = p.idle === 2 ? 'x' : 'e';
  const lights = ['abc', 'bca', 'cab'][p.t % 3];
  shadow(f, 3, 10, 0.3);
  // legs and feet (no bob); walking lifts one leg at a time
  const lift = ph >= 0 ? BOT_LIFT[ph % 8] : [0, 0];
  if (dir === 'left') {
    const lx = ph >= 0 ? BOT_LX[ph % 8] : [7, 7];
    f.paint(lx[1], 22 - lift[1], ['dd', 'Dd', 'dd', 'Dd', 'dd'], BOT, BOT_OUT);
    f.paint(lx[1] - 1, 27 - lift[1], ['nnn', 'nnn'], BOT, BOT_OUT);
    f.paint(lx[0], 22 - lift[0], ['dd', 'Dd', 'dd', 'Dd', 'dd'], BOT, BOT_OUT);
    f.paint(lx[0] - 1, 27 - lift[0], ['nnn', 'nnn'], BOT, BOT_OUT);
  } else {
    f.paint(5, 22 - lift[0], ['dd', 'Dd', 'dd', 'Dd', 'dd', 'nnn', 'nnn'], BOT, BOT_OUT);
    f.paint(9, 22 - lift[1], ['dd', 'dD', 'dd', 'dD', 'dd', 'nnn', 'nnn'], BOT, BOT_OUT);
  }
  const y = bob;
  if (dir === 'down') {
    f.paint(3, 14 + y, ['hhhhhhhhhd', 'hmmmmmmmmd', 'hmnnnnnnmd', `hmn${lights}nnmd`, 'hmnnnnnnmd', 'hmmmmmmmmd', 'dddddddddd', '.nnnnnnnn.'], BOT, BOT_OUT);
  } else if (dir === 'up') {
    f.paint(3, 14 + y, ['hhhhhhhhhd', 'hmmmmmmmmd', 'hmDmDmDmmd', 'hmDmDmDmmd', 'hmDmDmDmmd', 'hmmmmmmmmd', 'dddddddddd', '.nnnnnnnn.'], BOT, BOT_OUT);
  } else {
    f.paint(4, 14 + y, ['hhhhhhhd', 'hmmmmmmd', 'hmnnnnmd', `hm${lights}nmd`, 'hmnnnnmd', 'hmmmmmmd', 'dddddddd', '.nnnnnn.'], BOT, BOT_OUT);
  }
  // arms swing opposite to the legs
  const sw = ph >= 0 ? BOT_SWING[ph % 8] : [0, 0];
  const arm = ['hd', 'md', 'md', 'md', 'Dd', 'nn'];
  if (dir === 'left') f.paint(7 + sw[0], 15 + y, arm, BOT, BOT_OUT);
  else {
    f.paint(1, 15 + y + sw[0], arm, BOT, BOT_OUT);
    f.paint(13, 15 + y + sw[1], arm, BOT, BOT_OUT);
  }
  // head; the antenna wobbles a frame late
  const ay = 2 + y + clamp(p.lag - p.bob, -1, 1) * (ph >= 0 ? 1 : 0);
  if (dir === 'down') {
    const sc = p.idle === 3 ? 1 : 0;   // eyes scan aside
    f.paint(3, 5 + y, ['hhhhhhhhhh', 'hmmmmmmmmd', 'mvvvvvvvvd', sc ? `m${eye}${eye}vv${eye}${eye}vvd` : `mv${eye}${eye}vv${eye}${eye}vd`, 'mvvvvvvvvd', 'mmmmmmmmmd', 'mmnmnmnmmd', 'dddddddddd'], BOT, BOT_OUT);
    f.paint(6, 13 + y, ['nnnn'], BOT, BOT_OUT);
    f.paint(7, ay, [bulb + bulb, 'nn', 'nn'], BOT, BOT_OUT);
  } else if (dir === 'up') {
    f.paint(3, 5 + y, ['hhhhhhhhhh', 'hmmmmmmmmd', 'mmmmmmmmmd', 'mmDDDDDDmd', 'mmmmmmmmmd', 'mmDDDDDDmd', 'mmmmmmmmmd', 'dddddddddd'], BOT, BOT_OUT);
    f.paint(6, 13 + y, ['nnnn'], BOT, BOT_OUT);
    f.paint(7, ay, [bulb + bulb, 'nn', 'nn'], BOT, BOT_OUT);
  } else {
    // facing left: a visor at the front, a dial on the side
    f.paint(3, 5 + y, ['hhhhhhhhh', 'hmmmmmmmd', 'vvvvmmmmd', `v${eye}${eye}vmDDmd`, 'vvvvmDDmd', 'mmmmmmmmd', 'mmnmnmmmd', 'ddddddddd'], BOT, BOT_OUT);
    f.paint(6, 13 + y, ['nnnn'], BOT, BOT_OUT);
    f.paint(8, ay, [bulb + bulb, 'nn', 'nn'], BOT, BOT_OUT);
  }
  return f;
}

// --------------------------------------------------------------- sheets ---
function framesOf(canvas, cols) {
  const ctx = canvas.getContext('2d');
  const out = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < cols; c++) out.push(new Frame(new Uint8ClampedArray(ctx.getImageData(c * FW, r * FH, FW, FH).data)));
  return out;
}
function sheetOf(frames, cols) {
  const fh = frames[0].h;
  const cv = makeCanvas(FW * cols, fh * 4), ctx = cv.getContext('2d');
  frames.forEach((f, k) => {
    const img = ctx.createImageData(FW, fh); img.data.set(f.d);
    ctx.putImageData(img, (k % cols) * FW, Math.floor(k / cols) * fh);
  });
  return cv;
}
const clone = f => new Frame(new Uint8ClampedArray(f.d));

/**
 * Dress a sheet. base is the canvas of the player's own look from people.js (for the wizard, drawn with
 * WIZARD_LOOK); its width says how many columns it has. worn maps slot -> item id ({avatar, hat, face, back,
 * ride}). Returns a new canvas with the same columns; base is not changed. With a ride, each frame is
 * 16 x (32 + RIDE_PAD), the extra rows on top, so the feet stay on the bottom row.
 */
export function dressSheet(base, worn = {}) {
  const cols = Math.max(1, Math.round(base.width / FW));
  const poses = posesFor(cols);
  const av = worn.avatar || null;
  let src;
  if (av === 'chicken' || av === 'robot') {
    const fn = av === 'chicken' ? chickenFrame : robotFrame;
    src = [];
    for (const dir of ROWS) for (let col = 0; col < cols; col++) {
      if (dir === 'right') { const f = fn('left', poses[col]); f.flip(); src.push(f); } else src.push(fn(dir, poses[col]));
    }
  } else src = framesOf(base, cols);
  const human = !av || av === 'wizard';
  const ride = RIDE[worn.ride] || null;
  const pad = ride ? RIDE_PAD : 0;
  const out = [];
  ROWS.forEach((row, r) => {
    for (let col = 0; col < cols; col++) {
      const pose = poses[col];
      // on a board you stand still and let it carry you: walk columns show you breathing on the idle frames
      const sc = ride && pose.phase >= 0 ? (pose.phase % 4 < 2 ? 0 : 1) : col;
      const sp = poses[sc];
      const f = clone(src[r * cols + sc]);
      const dir = row === 'right' ? 'left' : row;
      if (row === 'right') f.flip();
      const c = { dir, col, bob: sp.bob, lag: sp.lag, phase: ride ? -1 : pose.phase, moving: pose.phase >= 0, t: pose.t, idle: sp.idle, hover: 0 };
      // while riding, draw on a taller frame so nothing on the head is cut off when the board lifts you
      const g = pad ? f.tall(pad) : f;
      if (human) {
        if (av === 'wizard') wizardStaff(g, c);
        const back = BACK[worn.back];
        if (back) back.draw(g, c);
        if (av === 'wizard') wizardRobe(g, c);
        const face = FACE[worn.face];
        if (face) face.draw(g, c);
        if (av === 'wizard') wizardHat(g, c);
        else if (HAT[worn.hat]) HAT[worn.hat].draw(g, c);
      }
      if (ride) {
        g.stripShadow();
        const hover = ride.hover ? ride.hover(c) : 0;
        const dip = ride.dip ? ride.dip(c) : 0;
        g.shiftUp(ride.lift + hover - dip);
        ride.draw(g, { ...c, hover });
      }
      if (row === 'right') g.flip();
      out.push(g);
    }
  });
  return sheetOf(out, cols);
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
