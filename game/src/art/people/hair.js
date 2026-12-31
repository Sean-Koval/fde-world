// Hair and headwear, in head space (origin at the middle of the skull, +y up, +z the face, +x the figure's left).
// The skull is about 8 wide each side. Loose ends trail the head by a frame (pose.lag), so long hair swings.
import { add } from './rig.js';
import { CLOTH, pick } from './colours.js';

const HG = 2, HAT = 8;
const { sin, cos, atan2, abs, max, PI } = Math;
const OPEN_HATS = new Set(['crown', 'laurel', 'headphones', 'eyeshade', 'visor']);   // hair shows through these

// Strand lines: thin dark partings that run down from the crown, and a broken highlight.
const strands = (n, amt = 1, wave = 0) => (x, y, z, p) => {
  const a = atan2(x, z) + (wave ? sin(y * 5) * wave : 0), s = sin(a * n + sin(a * 2.3) * 1.6);
  if (s < -0.86 && y < 0.86) p.b -= amt; else if (s > 0.9 && y > 0.1 && y < 0.7) p.b += 0.5;
};
const curls = (x, y, z, p) => { const v = sin(x * 9 + sin(y * 7) * 1.4) * cos(y * 10 + z * 5); if (v < -0.5) p.b -= 1; else if (v > 0.62) p.b += 0.5; };
const coil = (x, y, z, p) => { const v = sin(x * 15) * sin(y * 15 + z * 9); if (v < -0.45) p.b -= 0.5; else if (v > 0.7) p.b += 0.5; };

export function drawHair(R, spec, J, pose) {
  const acc = spec.acc || [], worn = spec.worn || {}, style = spec.hair || 'crop', m = R.m('hair');
  if (acc.includes('headscarf') || acc.includes('turban')) return;
  const at = J.at, M = J.Mh, hid = worn.avatar === 'wizard' ? 'wizard' : worn.hat || spec.hat, hat = !!hid, under = hat && !OPEN_HATS.has(hid) ? 5.2 : 99;
  const L = pose.lag, lag = k => [L[0] * k, L[1] * k, L[2] * k];
  const ell = (c, r, o) => R.ell(at(c), r, M, m, HG, o);
  // a lock from one head-space point to another; the end trails by k
  const lock = (a, b, ra, rb, k = 0, o = {}) => R.cone(at(a), add(at(b), lag(k)), ra, rb, m, HG, { side: M[0], ...o });
  // The cap: hair over the skull, cut away where the face, temples and neck are.
  // front(x): hairline height over the forehead; side: how far sideburns come down; back: how far down the neck.
  const cap = (r, c, front, side, back, tex) => R.ell(at(c), r, M, m, HG, { paint: (x, y, z, p) => {
    const Y = y * r[1] + c[1], X = x * r[0];
    if (Y > under) return false;                       // tucked under a hat
    const f = typeof front === 'function' ? front(X) : front;
    if (z > 0.12) { if (Y < f) return false; if (Y < f + 0.9) p.b -= 0.5; } else if (z > -0.32) { if (Y < side + (z + 0.32) * 5) return false; } else if (Y < back) return false;
    if (tex) tex(x, y, z, p);
    return true;
  } });
  const C = [0, 0.9, -0.7];
  // the back of long hair: a slab from the crown to below the shoulders
  const fall = (len, w, k, tex, thick = 0.5) => {
    R.cone(at([0, -1, -3.4]), add(at([0, -1 - len, -4.6]), lag(k)), w, w * 0.82, m, HG, { side: M[0], sz: thick, paint: tex });
  };

  switch (style) {
    case 'bald': cap([8.3, 8.4, 8.2], [0, 0.6, -0.4], 99, -2.4, -4.2, (x, y, z, p) => { if (y > -0.02) return (p.m = R.m('skin')); }); return;
    case 'buzz': cap([8.45, 8.7, 8.4], [0, 0.8, -0.4], x => 4.4 - x * x * 0.012, -0.6, -4.4, (x, y, z, p) => { p.b -= 0.5; coil(x, y, z, p); }); return;
    case 'crop':
      cap([8.8, 9.0, 8.8], C, x => 5.0 - max(0, abs(x) - 5) * 0.3, -0.8, -4.4, strands(7));
      if (!hat) { lock([5.0, 7.8, 3.2], [-4.6, 7.2, 5.8], 2.5, 1.9); lock([-3, 7.4, 5.4], [3.4, 5.8, 6.8], 1.9, 1.0); }
      return;
    case 'sidepart':
      cap([8.9, 9.3, 8.9], C, x => 4.9 + max(0, x - 2) * 0.2, -1.2, -4.6, strands(6));
      if (!hat) {
        lock([3.8, 8.8, 3.0], [-5.4, 7.2, 5.4], 2.8, 2.2); lock([3.4, 7.8, 5.4], [-6.2, 4.9, 6.0], 2.2, 1.0); lock([4.4, 7.4, 4.6], [7.6, 4.2, 3.0], 1.8, 0.9);
      }
      return;
    case 'slick':
      cap([8.8, 9.2, 9.2], [0, 1.0, -0.9], x => 5.0 - x * x * 0.03, -1.4, -5.0, (x, y, z, p) => { if (sin(x * 13) < -0.8) p.b -= 0.5; });
      if (!hat) for (const x of [-4, 0, 4]) lock([x, 6.8, 5.4], [x * 0.9, 8.0, -3], 2.0, 1.9);
      return;
    case 'quiff':
      cap([8.8, 9.0, 8.9], C, x => 4.4, -1.4, -4.6, strands(7));
      if (!hat) { lock([4.4, 7.4, 4.4], [-3.4, 9.6, 6.0], 2.9, 2.3); lock([3.0, 6.6, 6.0], [-5.0, 7.6, 5.4], 2.2, 1.7); }
      return;
    case 'spiky':
      cap([8.8, 8.9, 8.8], C, x => 4.4, -1.0, -4.4, strands(9));
      if (!hat) for (const [x, y, z, a, b, c] of [[-5, 5.6, 4.6, -7.6, 9.2, 5.4], [-1.6, 7, 5, -2.6, 11.4, 6], [2.4, 7, 4.6, 3.2, 11.2, 5.4], [5.4, 5.6, 3, 8.4, 9.4, 3.4], [-4, 7, -1.4, -5.8, 11, -2.6], [2, 8, -1, 2.4, 12, -2.4], [5, 5, -4, 7.8, 8.8, -5.8], [-1, 6, -6, -1.4, 9.6, -8.4]]) lock([x, y, z], [a, b, c], 2.6, 0.5);
      return;
    case 'pixie':
      cap([9.0, 9.2, 9.0], C, x => 3.4, -2.6, -5.4, strands(7));
      if (!hat) { lock([4.6, 7.8, 3.8], [-6.2, 3.0, 6.0], 2.8, 1.0); lock([1.6, 7.4, 5.4], [-3.0, 2.6, 7.8], 2.1, 0.8); }
      lock([7.6, 2.4, 1.6], [7.7, -3.2, 2.4], 1.7, 0.6); lock([-7.6, 2.4, 1.6], [-7.7, -3.2, 2.4], 1.7, 0.6);
      return;
    case 'bob':
    case 'shag': {
      const tex = strands(style === 'bob' ? 8 : 6, 1, style === 'bob' ? 0 : 0.2);
      cap([9.6, 9.5, 9.4], [0, 0.9, -0.8], x => 3.4 + abs(x) * 0.05, -7, -8, tex);
      if (!hat) { lock([1.4, 8.2, 4.6], [-7.0, 3.4, 5.4], 2.6, 1.6); lock([1.4, 8.0, 4.8], [7.4, 3.6, 4.6], 2.4, 1.6); }
      for (const s of [1, -1]) lock([s * 8.0, 3, 0.8], [s * (style === 'bob' ? 7.7 : 8.6), -7.2, 2.0], 2.6, style === 'bob' ? 2.2 : 1.0, 0.3, { sz: 1.3 });
      R.cone(at([0, 0, -3.4]), add(at([0, -6.6, -3.6]), lag(0.4)), 8.6, 8.0, m, HG, { side: M[0], sz: 0.66, paint: (x, y, z, p) => { if (sin(x * 1.5) < -0.84) p.b -= 1; if (y > 6.4) p.b -= 0.5; } });
      return;
    }
    case 'long':
    case 'wavy': {
      const wv = style === 'wavy', tex = strands(7, 1, wv ? 0.25 : 0);
      cap([9.5, 9.5, 9.3], [0, 0.9, -0.8], x => 3.8 + abs(x) * 0.02, -7, -9, tex);
      if (!hat) { lock([0.8, 8.4, 4.4], [-7.4, 2.6, 5.0], 2.5, 1.5); lock([0.8, 8.4, 4.4], [7.4, 2.6, 5.0], 2.5, 1.5); }
      fall(wv ? 13 : 15, 8.4, 1.4, (x, y, z, p) => { const v = sin(x * 1.35 + (wv ? sin(y * 0.9) * 0.9 : 0)); if (v < -0.82) p.b -= 1; else if (v > 0.9) p.b += 0.5; }, 0.42);
      for (const s of [1, -1]) {
        if (wv) { lock([s * 8.0, 2, 1.6], [s * 8.8, -5, 2.6], 2.3, 2.2, 0.5); lock([s * 8.8, -5, 2.6], [s * 7.4, -11.5, 3.2], 2.2, 1.0, 1.2); } else lock([s * 7.9, 2, 1.6], [s * 7.2, -13, 2.8], 2.3, 1.1, 1.1);
      }
      return;
    }
    case 'curly':
      cap([9.3, 9.6, 9.3], C, x => 4.2, -1.6, -5.2, curls);
      for (const [x, y, z, r] of [[-6, 6, 4.4, 3], [-2, 7.8, 5.4, 3], [2.6, 7.6, 5.2, 3.1], [6.4, 5.6, 3.8, 2.9], [-7.8, 3.4, 0, 2.7], [7.8, 3.2, 0, 2.7], [-5, 8.4, -1, 3.1], [0, 10, 0.6, 3.2], [5, 8.2, -1.4, 3.1], [-6.6, 4, -5, 3], [6.6, 4, -5, 3], [0, 7, -7, 3.4], [-3.6, 1, -8, 3], [3.6, 1, -8, 3]]) if (y < under - 1) ell([x, y, z], [r, r, r], { paint: (a, b, c, p) => { if (sin(a * 4 + b * 5) < -0.75) p.b -= 1; } });
      return;
    case 'curlylong':
      cap([9.5, 9.6, 9.4], C, x => 4.2, -4, -8, curls);
      for (const [x, y, z, r, k] of [[-6, 6.6, 4.2, 3.2, 0], [-2, 8.2, 5.2, 3.2, 0], [2.6, 8, 5, 3.2, 0], [6.4, 6.2, 3.6, 3.2, 0], [-8.8, 2.6, 0.6, 3.4, 0.1], [8.8, 2.4, 0.6, 3.4, 0.1], [-9.6, -2.6, 0.4, 3.5, 0.3], [9.6, -2.8, 0.4, 3.5, 0.3], [-9, -7.4, 0.8, 3.2, 0.7], [9, -7.6, 0.8, 3.2, 0.7], [-5.4, -8.4, -4.6, 3.8, 0.8], [5.4, -8.4, -4.6, 3.8, 0.8], [0, -9.4, -5.4, 4, 0.8], [-6, -2, -6, 4, 0.3], [6, -2, -6, 4, 0.3], [0, -2, -8, 4.2, 0.3], [0, 5, -7.4, 4.4, 0], [-5, 8.4, -2, 3.6, 0], [4.6, 8.6, -2, 3.6, 0]]) {
        if (hat && y > 5) continue;
        R.ell(add(at([x, y, z]), lag(k)), [r, r, r], M, m, HG, { paint: (a, b, c, p) => { if (sin(a * 4 + b * 5) < -0.75) p.b -= 1; } });
      }
      return;
    case 'afro':
      R.ell(at([0, 2.6, -1.3]), [11.8, 11.2, 11], M, m, HG, { paint: (x, y, z, p) => { const X = x * 11.8, Y = y * 11.2 + 2.6; if (Y > under) return false; if (z > 0.2 && Y < 5.0 - X * X * 0.012 && abs(X) < 8.4) return false; if (z > -0.1 && Y < -3.4) return false; if (Y < -5.6) return false; coil(x, y, z, p); return true; } });
      return;
    case 'afropuff':
      cap([8.7, 9.0, 8.8], C, x => 4.8 - x * x * 0.014, -1.2, -4.6, coil);
      if (!hat) { ell([0, 9.6, -4.4], [6.4, 5.8, 6.0], { paint: coil }); R.ell(at([0, 6.4, -3.6]), [4.6, 1.5, 4.6], M, R.m('accent'), HG); } else ell([0, 0, -8.6], [5.0, 5, 3.6], { paint: coil });
      return;
    case 'twists':
    case 'locs': {
      const long = style === 'locs';
      cap([9.0, 9.4, 9.0], C, x => 4.4, -1.6, -5, (x, y, z, p) => { if (sin(atan2(x, z) * 12) < -0.4 || sin(y * 12) < -0.8) p.b -= 1; });
      const n = long ? 15 : 12;
      for (let i = 0; i < n; i++) {
        const a = long ? PI * (0.42 + 1.16 * i / (n - 1)) : 2 * PI * i / n, x = sin(a), z = cos(a);
        if (long) lock([x * 7.8, 3.6, z * 7.6 - 0.8], [x * 8.4, -10.6 + (i % 2) * 2.2, z * 5.6 - 1.2], 1.35, 1.05, 1.0, { paint: (u, v, w, p) => { if (((v + 40) % 2.6) < 0.8) p.b -= 1; } });
        else if (!hat) lock([x * 5.4, 7.2, z * 5.2 - 0.6], [x * 9.4, 6.6 - (z > 0 ? 0 : 2), z * 8.8 - 0.4], 1.9, 1.3, 0, { paint: (u, v, w, p) => { if (((v + 40) % 2.2) < 0.7) p.b -= 1; } });
      }
      return;
    }
    case 'braids':
      cap([9.0, 9.2, 9.0], C, x => 4.6 - abs(x) * 0.02, -3, -5.4, (x, y, z, p) => { if (sin(x * 16) < -0.55) p.b -= 1; else if (sin(y * 14 + z * 6) < -0.7) p.b -= 0.5; });
      for (const s of [1, -1]) {
        const pts = [[s * 7.4, -2.4, -2.4], [s * 8.4, -7, 0.2], [s * 7.8, -11.4, 2.2], [s * 7.2, -15.4, 3.0]];
        for (let i = 0; i < 3; i++) R.cone(add(at(pts[i]), lag(i * 0.45)), add(at(pts[i + 1]), lag((i + 1) * 0.45)), 2.0 - i * 0.25, 1.8 - i * 0.25, m, HG, { side: M[0], paint: (x, y, z, p) => { if (((y + x * 0.8 + 40) % 2.2) < 0.7) p.b -= 1; } });
        R.ell(add(at([s * 7.2, -15.2, 3.0]), lag(1.35)), [1.5, 0.9, 1.5], M, R.m('accent'), HG);
      }
      return;
    case 'braidbun':
      cap([8.9, 9.1, 8.9], C, x => 4.8, -2.4, -5, (x, y, z, p) => { if (sin(x * 16 + y * 3) < -0.55) p.b -= 1; });
      if (!hat) { R.ell(at([0, 11.8, -3.8]), [4.6, 3.9, 4.4], M, m, HG, { paint: (x, y, z, p) => { if (sin(x * 8 + y * 8) < -0.5) p.b -= 1; } }); R.ell(at([0, 9.0, -3.4]), [3.6, 1.1, 3.4], M, R.m('accent'), HG); } else ell([0, -2, -8.8], [4.2, 4, 3]);
      return;
    case 'bun':
    case 'lowbun': {
      cap([9.0, 9.2, 9.0], C, x => 4.4 + abs(x) * 0.03, -2.8, -5.2, (x, y, z, p) => { if (sin(atan2(x, -z) * 9) < -0.86) p.b -= 1; });
      if (!hat) { lock([0.6, 8.0, 4.8], [-7.0, 3.4, 4.8], 2.1, 1.2); lock([0.6, 8.0, 4.8], [7.0, 3.6, 4.6], 2.1, 1.2); }
      const low = style === 'lowbun' || hat;
      if (low) ell([0, -3.4, -8.8], [4.4, 3.9, 3.4], { paint: (x, y, z, p) => { if (sin(x * 5 + y * 6) < -0.7) p.b -= 1; } });
      else { ell([0, 11.4, -3.2], [4.4, 4.0, 4.2], { paint: (x, y, z, p) => { if (sin(x * 4 - y * 7) < -0.7) p.b -= 1; } }); R.ell(at([0, 8.6, -2.8]), [3.2, 1.1, 3.2], M, R.m('accent'), HG); }
      return;
    }
    case 'ponytail':
    case 'highpony': {
      const hi = style === 'highpony' && !hat;
      cap([9.0, 9.2, 9.0], C, x => 4.4 + abs(x) * 0.03, -2.4, -5.0, (x, y, z, p) => { if (sin(atan2(x, -z) * 9) < -0.86) p.b -= 1; });
      if (!hat) { lock([2.2, 8.0, 4.4], [-7.0, 3.0, 5.0], 2.4, 1.0); lock([2.6, 7.6, 4.6], [7.4, 3.0, 4.2], 1.8, 0.9); }
      const y0 = hi ? 6.4 : 1.6, z0 = hi ? -7.4 : -8.6;
      R.ell(at([0, y0, z0]), [1.9, 1.7, 1.6], M, R.m('accent'), HG);
      const a = [0, y0 + (hi ? 0.6 : 0), z0 - 1.6], b = [0, y0 - (hi ? 5 : 5.4), z0 - (hi ? 4.2 : 2.2)], c = [0, y0 - (hi ? 12 : 12.4), z0 - (hi ? 3.0 : 0.8)];
      const tex = { side: M[0], paint: (x, y, z, p) => { if (sin(x * 2.4) < -0.75) p.b -= 1; } };
      R.cone(at(a), add(at(b), lag(0.9)), 2.2, 3.1, m, HG, tex); R.cone(add(at(b), lag(0.9)), add(at(c), lag(2.0)), 3.1, 0.9, m, HG, tex);
      return;
    }
    case 'halfup':
      cap([9.4, 9.4, 9.2], [0, 0.9, -0.8], x => 4.4, -6, -8, strands(8));
      fall(11, 8.0, 1.1, (x, y, z, p) => { if (sin(x * 1.4) < -0.82) p.b -= 1; }, 0.42);
      if (!hat) { ell([0, 11.6, -4.0], [3.7, 3.4, 3.5]); R.ell(at([0, 9.2, -3.8]), [2.8, 1.0, 2.8], M, R.m('accent'), HG); }
      for (const s of [1, -1]) lock([s * 7.8, 2, 1.0], [s * 7.4, -9, 2.2], 2.0, 0.9, 0.9);
      return;
    case 'mohawk':
      cap([8.4, 8.6, 8.3], C, x => 4.8, -1, -4.4, (x, y, z, p) => { p.b -= 0.5; });
      if (!hat) for (const [y, z, r] of [[8.2, 5.4, 2.6], [10.6, 2.2, 3.0], [11, -1.4, 3.1], [9.4, -5, 3.0], [5.4, -7.8, 2.7]]) ell([0, y, z], [2.9, r + 0.6, r + 0.4], { paint: (a, b, c, p) => { if (sin(c * 6) < -0.7) p.b -= 1; } });
      return;
    default: cap([9.0, 9.2, 9.0], C, 4.0, -1.4, -4.8, strands(7));
  }

}

// ------------------------------------------------------------------ headwear ---
// Everyday headwear (spec.acc: headscarf, turban; spec.hat) and earned hats (spec.worn.hat).
export function drawHeadwear(R, spec, J, pose) {
  const at = J.at, M = J.Mh, acc = spec.acc || [], worn = spec.worn || {}, id = worn.avatar === 'wizard' ? 'wizard' : worn.hat || spec.hat;
  const L = pose.lag, lag = k => [L[0] * k, L[1] * k, L[2] * k];
  const mat = (n, c, kind = 'cloth', pr = 7) => R.mat(n, typeof c === 'string' ? pick(CLOTH, c, 'navy') : c, kind, pr);
  if (acc.includes('headscarf')) {
    const s = R.m('scarf');
    // wraps the head and neck, one end over the shoulder
    R.ell(at([0, 0.5, -0.9]), [9.5, 9.9, 9.6], M, s, HAT, { paint: (x, y, z, p) => {
      const X = x * 9.5, Y = y * 9.9 + 0.5;
      if (z > 0.1 && (X * X) / 50 + ((Y + 0.6) * (Y + 0.6)) / 40 < 1) return false;
      if (z > 0.1 && (X * X) / 62 + ((Y + 0.6) * (Y + 0.6)) / 50 < 1) p.b += 0.5;
      const v = sin(y * 9 + x * 5 + z * 2); if (v < -0.84) p.b -= 1;
    } });
    R.cone(at([0, -6.6, -0.2]), J.chest([0, J.torso - 1.6, 0.4]), 6.4, 7.2, s, HAT, { side: M[0], sz: 0.86, paint: (x, y, z, p) => { if (sin(y * 1.9 + x * 0.6) < -0.6) p.b -= 1; } });
    R.cone(J.chest([-3.6, J.torso - 0.6, 3.2]), add(J.chest([-4.6, J.torso - 8.5, 5.0]), lag(0.5)), 2.6, 2.0, s, HAT, { side: M[0], sz: 0.5 });
  }
  if (acc.includes('turban')) {
    const s = R.m('scarf');
    R.ell(at([0, 4.6, -0.9]), [10.0, 7.6, 9.8], M, s, HAT, { paint: (x, y, z, p) => {
      if (z > 0.1 && y * 7.6 + 4.6 < 3.4 + Math.abs(x) * 2.2) return false;
      const v = sin((y * 7.6 + Math.abs(x) * 6) * 1.5); if (v < -0.55) p.b -= 1; else if (v > 0.8) p.b += 0.5;
    } });
  }
  if (!id) return;
  switch (id) {
    case 'beanie': {
      const r = mat('beanie', 'red'), w = mat('pom', 'white');
      R.ell(at([0, 3.6, -0.7]), [9.8, 8.6, 9.6], M, r, HAT, { paint: (x, y, z, p) => { if (y < -0.18) return false; if (y < 0.24) { p.b += sin(atan2(x, z) * 14) < 0 ? -1 : 0.5; } else if (sin(atan2(x, z) * 9) < -0.75) p.b -= 1; } });
      R.ell(add(at([0, 13.4, -0.9]), lag(0.5)), [3.1, 3.0, 3.1], M, w, HAT, { paint: (x, y, z, p) => { if (sin(x * 9) * sin(y * 9) < -0.4) p.b -= 1; } });
      return;
    }
    case 'cap': case 'workcap': {
      const u = mat('cap', id === 'cap' ? 'royal' : spec.hatColor || 'navy'), g = R.m('gold');
      R.ell(at([0, 2.4, -0.8]), [9.6, 9.4, 9.6], M, u, HAT, { paint: (x, y, z, p) => { if (y < 0.08) return false; if (y < 0.2) p.b -= 0.5; if (Math.abs(x) < 0.05 || Math.abs(sin(atan2(x, z) * 3)) > 0.985) p.b -= 1; if (z > 0.6 && (x * 9.6) ** 2 + (y * 9.4 - 4.6) ** 2 < 5) { p.m = id === 'cap' ? g : R.m('white'); p.b = 0; } } });
      R.ell(at([0, 11.8, -0.8]), [1.1, 0.8, 1.1], M, g, HAT);
      R.ell(at([0, 3.2, 8.4]), [6.8, 1.0, 6.0], M, u, HAT, { bias: -0.5, paint: (x, y, z) => z > -0.35 });
      return;
    }
    case 'hardhat': case 'helmet': {
      const y = mat('hard', id === 'hardhat' ? 'mustard' : 'white', 'shine'), w = mat('hardw', 'white', 'shine');
      R.ell(at([0, 2.6, -0.6]), [10.2, 9.8, 10.4], M, y, HAT, { paint: (x, v, z, p) => { if (v < 0.08) return false; if (Math.abs(x) < 0.13) p.b += 0.5; else if (Math.abs(x) < 0.21) p.b -= 1; } });
      R.cup(at([0, 3.0, 0]), at([0, 4.0, 0]), 11.4, 10.8, y, HAT, { side: M[0], sz: 1.1, bias: -0.5 });
      R.ell(at([0, 6.4, 9.0]), [2.0, 1.6, 1.4], M, w, HAT); R.ell(at([0, 6.4, 9.8]), [1.1, 0.9, 1.0], M, R.mat('lamp', CLOTH.hivis, 'glow', 7), HAT);
      return;
    }
    case 'crown': {
      const g = R.m('gold');
      R.cup(at([0, 5.6, -0.6]), at([0, 11.6, -0.6]), 8.8, 9.6, g, HAT, { side: M[0], open: true, paint: (x, y, z, p) => {
        const a = atan2(x, z), t = Math.abs(((a / PI * 4 + 8.5) % 1) - 0.5) * 2;        // points round the rim
        if (y > 2.4 + t * 3.7) return false;
        if (y < 0.9 || (y > 1.9 && y < 2.4)) p.b += 0.5;
        if (y > 0.9 && y < 1.9) { const q = ((a / PI * 4 + 8) % 1); if (q > 0.32 && q < 0.68) { p.m = R.m(Math.floor(a / PI * 4 + 8) % 2 ? 'gemr' : 'gemb'); p.b = 0.5; } }
      } });
      for (let i = 0; i < 8; i++) { const a = PI * (i + 0.5) / 4; R.ell(at([sin(a) * 9.6, 11.9, cos(a) * 9.6 - 0.6]), [0.95, 0.95, 0.95], M, g, HAT); }
      return;
    }
    case 'headphones': {
      const s = R.m('steel'), t = mat('cup', 'teal', 'shine'), k = R.m('ink');
      for (let i = 0; i < 12; i++) { const a = PI * (i + 0.5) / 12, b = PI * (i + 1.5) / 12; if (i < 11) R.cone(at([cos(a) * 9.8, 1 + sin(a) * 9.6, -0.8]), at([cos(b) * 9.8, 1 + sin(b) * 9.6, -0.8]), 1.0, 1.0, i > 3 && i < 7 ? k : s, HAT); }
      for (const sd of [1, -1]) { R.ell(at([sd * 9.0, -0.6, -0.5]), [1.9, 3.7, 3.5], M, k, HAT); R.ell(at([sd * 10.2, -0.6, -0.5]), [1.5, 3.0, 2.8], M, t, HAT); }
      return;
    }
    case 'visor': case 'eyeshade': {
      const g = mat('visor', 'forest', 'shine');
      R.cup(at([0, 3.4, -0.6]), at([0, 5.8, -0.6]), 9.5, 9.3, g, HAT, { side: M[0], open: true });
      R.ell(at([0, 3.8, 8.0]), [7.4, 0.9, 6.0], M, g, HAT, { bias: 0.5, paint: (x, y, z) => z > -0.3 }); return;
    }
    case 'beret': {
      const b = mat('beret', spec.hatColor || 'burgundy');
      R.ell(at([-1.6, 7.4, -0.8]), [10.6, 4.4, 10.2], rotTilt(M), b, HAT, { paint: (x, y, z, p) => { if (y < -0.3) p.b -= 1; } }); R.ell(at([-2.4, 11.8, -0.8]), [0.7, 1.2, 0.7], M, b, HAT); return;
    }
    case 'fedora': case 'deerstalker': {
      const b = mat('fedora', spec.hatColor || 'charcoal'), band = mat('band', 'burgundy');
      R.cup(at([0, 4.2, -0.6]), at([0, 5.0, -0.6]), 13, 12.6, b, HAT, { side: M[0], sz: 1.06 });
      R.cup(at([0, 4.8, -0.6]), at([0, 12.6, -0.6]), 9.4, 7.6, b, HAT, { side: M[0], sz: 1.05, paint: (x, y, z, p, H) => { if (!H.cap && y < 2.2) { p.m = band; p.b = 0; } if (H.cap && Math.abs(x) < 1.6) p.b -= 1; } }); return;
    }
    case 'tophat': {
      const b = mat('topper', 'black', 'shine'), band = mat('band', 'burgundy');
      R.cup(at([0, 4.4, -0.6]), at([0, 5.3, -0.6]), 12.2, 11.8, b, HAT, { side: M[0], sz: 1.05 });
      R.cup(at([0, 5.0, -0.6]), at([0, 15.2, -0.6]), 8.8, 9.3, b, HAT, { side: M[0], sz: 1.02, paint: (x, y, z, p, H) => { if (H.cap) { p.b -= 0.5; return; } if (y < 2.9) { p.m = band; p.b = 0; } else if (x > 3.2 && x < 5 && z > 0) p.b += 1; } }); return;
    }
    case 'captain': {
      const w = mat('capw', 'white'), k = mat('capk', 'navy'), g = R.m('gold');
      R.cup(at([0, 3.4, -0.6]), at([0, 6.6, -0.6]), 9.5, 9.7, k, HAT, { side: M[0], paint: (x, y, z, p) => { if (y > 2.3) { p.m = g; p.b = 0; } } });
      R.ell(at([0, 8.4, -0.9]), [11.8, 3.5, 11.4], M, w, HAT, { paint: (x, y, z, p) => { if (y < -0.45) p.b -= 1; } });
      R.ell(at([0, 3.7, 8.2]), [6.9, 1.0, 5.2], M, R.m('ink'), HAT, { paint: (x, y, z) => z > -0.35 });
      R.ell(at([0, 6.6, 9.3]), [1.9, 2.2, 1.0], M, g, HAT, { bias: 0.5 }); return;
    }
    case 'trailhat': {
      const b = mat('trail', 'olive'), band = mat('band', 'orange'), f = mat('feather', 'red');
      R.ell(at([0, 4.8, -0.6]), [14.4, 1.5, 13.4], M, b, HAT, { paint: (x, y, z, p) => { if (y < 0) p.b -= 1; else if (Math.abs(x) > 0.82) p.b += 1; } });
      R.cup(at([0, 5.0, -0.6]), at([0, 12.4, -0.6]), 9.2, 7.4, b, HAT, { side: M[0], sz: 1.04, paint: (x, y, z, p, H) => { if (!H.cap && y < 1.9) { p.m = band; p.b = 0; } if (H.cap && Math.abs(x) < 1.5) p.b -= 1; } });
      R.cone(at([8.4, 6.2, 0.4]), add(at([10.6, 15.0, -2.6]), lag(0.4)), 1.5, 0.6, f, HAT, { paint: (x, y, z, p) => { if (Math.abs(x) < 0.3) p.b += 1; } }); return;
    }
    case 'scrubcap': {
      const b = mat('scap', spec.top || 'teal');
      R.ell(at([0, 2.2, -0.9]), [9.5, 9.0, 9.6], M, b, HAT, { paint: (x, y, z, p) => { if (z > 0.1 ? y < 0.24 : y < -0.2) return false; if (z > 0.1 && y < 0.36) p.b += 0.5; if (sin(x * 9) * sin(y * 9 + z * 6) > 0.72) p.m = R.m('white'); } }); return;
    }
    case 'strawhat': {
      const b = mat('straw', 'khaki'), band = mat('band', 'red');
      R.cup(at([0, 4.4, -0.6]), at([0, 5.4, -0.6]), 14, 13.4, b, HAT, { side: M[0], paint: (x, y, z, p) => { if (sin(Math.hypot(x, z) * 2.6) < -0.4) p.b -= 0.5; } });
      R.cup(at([0, 5.2, -0.6]), at([0, 11, -0.6]), 9.2, 8.2, b, HAT, { side: M[0], paint: (x, y, z, p, H) => { if (!H.cap && y < 1.8) p.m = band; else if (sin(y * 3) < -0.5) p.b -= 0.5; } }); return;
    }
    case 'laurel': { // two branches of long leaves, meeting at the back, with a gap over the brow
      const g = R.m('gold');
      for (const sd of [1, -1]) for (let i = 0; i < 7; i++) {
        const a = sd * (0.34 + i * 0.42), p = [sin(a) * 9.0, 4.4 + i * 0.1, cos(a) * 9.0 - 0.6], f = a - sd * 0.42;
        R.cone(at(p), at([sin(f) * 9.6, 7.6 + i * 0.1, cos(f) * 9.6 - 0.6]), 1.1, 0.35, g, HAT, { bias: i % 2 ? -0.5 : 0.5 });
        R.cone(at(p), at([sin(f) * 9.9, 3.0 + i * 0.1, cos(f) * 9.9 - 0.6]), 0.9, 0.3, g, HAT, { bias: -0.5 });
      }
      return;
    }
    case 'wizard': {
      const p1 = mat('wiz', 'plum'), g = R.m('gold');
      R.cup(at([0, 4.0, -0.6]), at([0, 4.9, -0.6]), 14.5, 13.8, p1, HAT, { side: M[0] });
      const stars = (x, y, z, p, H) => { if (!H.cap && y < 1.9) { p.m = g; p.b = 0; } else if (sin(atan2(x, z) * 3 + y * 1.4) > 0.93) { p.m = g; p.b = 0.5; } };
      R.cup(at([0, 4.8, -0.6]), at([0.4, 12.6, -1.2]), 9.6, 5.6, p1, HAT, { side: M[0], paint: stars });
      const mid = at([0.4, 12.4, -1.2]), tip = add(at([3.4, 19.0, -3.2]), lag(1.3));
      R.cone(mid, tip, 5.4, 1.0, p1, HAT); R.ell(tip, [1.2, 1.2, 1.2], M, g, HAT); return;
    }
    default:
  }
}
const rotTilt = M => { const c = cos(0.22), s = sin(0.22); return [[M[0][0] * c + M[1][0] * s, M[0][1] * c + M[1][1] * s, M[0][2] * c + M[1][2] * s], [M[1][0] * c - M[0][0] * s, M[1][1] * c - M[0][1] * s, M[1][2] * c - M[0][2] * s], M[2]]; };
