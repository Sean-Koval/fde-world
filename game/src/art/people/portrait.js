// Portraits: the same person, close up. The body, clothes, hair, hats and medals come from the same layers as the
// sprite, drawn four times larger; the face is drawn here in detail and follows the head as it turns.
import { Raster, mv, hexRgb, clamp } from './rig.js';
import { build, setMats } from './body.js';
import { drawCreature } from './creatures.js';
import { EXPR, exprOf, EYES, LIPS, GLASS } from './face.js';
import { SKIN, HAIR, pick } from './colours.js';
import { ANIMS, REST } from './poses.js';

export const PSIZE = 96;
const { abs, max, min, sqrt, sin, PI } = Math;
const mixc = (a, b, t) => [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t), Math.round(a[2] + (b[2] - a[2]) * t)];
let RP = null;

// How each expression holds the head and hands.
const HOLD = {
  neutral: {}, happy: { hRoll: 4, hPitch: -2 }, delight: { hRoll: 5, hPitch: -6 }, worried: { hPitch: 5, hRoll: 4, lean: 3 }, skeptical: { hRoll: -5, hYaw: -6, hPitch: 2 },
  annoyed: { hPitch: 6 }, surprised: { hPitch: -5 }, confused: { hRoll: 9 }, proud: { hPitch: -6 }, tired: { hPitch: 9, lean: 5 }, impressed: { hPitch: -4, hRoll: -3 }, relieved: { hPitch: 1, hRoll: 5 },
  think: { hRoll: -7, hPitch: -3, aR: [-3.4, 4.2, 9.2], eR: [0.6, -1, 0.1], gaze: [0.8, 0.7] },
};
// eyes: 'open' | 'half' | 'shut'; mouth: 0 as the expression has it, 1..3 speaking
export function drawBust(data, dw, dx, dy, spec, expr = 'neutral', { eyes = 'open', mouth = 0, breath = 0 } = {}) {
  const R = RP || (RP = new Raster(PSIZE, PSIZE, PSIZE / 2, 0, 2.55, 7 * PI / 180));
  const h = HOLD[expr] || {}, pose = { ...REST, ...ANIMS.idle.at(0), ...h, face: expr, breath };
  const av = spec.worn && spec.worn.avatar;
  if (av === 'chicken' || av === 'robot') { creatureBust(data, dw, dx, dy, spec, av, pose, eyes, mouth); return; }
  setMats(R, spec); R.mat('gemr', ['#4f1f2e', '#7f2e38', '#dc4b4e', '#ff9a90'], 'glow', 2); R.mat('gemb', ['#1e2a4f', '#2c4d86', '#4ba0e0', '#c0ecff'], 'glow', 2);
  // stand so the head lands in the same place whatever the height
  const T = clamp(spec.tall || 1, 0.86, 1.1), stoop = (spec.stoop || 0) * 0.3;
  R.ox = PSIZE / 2 - 2; R.oy = 47 + (17 * T + 14 * (0.5 + 0.5 * T) + 10.6 - stoop) * 2.55 * 0.985;
  R.begin(17);
  const J = build(R, spec, pose);
  R.settle();
  face(R, spec, J, exprOf(expr === 'neutral' && spec.rest ? spec.rest : expr), eyes, mouth, pose);
  R.ink(data, dw, dx, dy);
}

// The two avatars that are not people get their own close-up: the same figure, framed on its head.
let RC = null;
function creatureBust(data, dw, dx, dy, spec, id, pose, eyes, mouth) {
  const k = id === 'chicken' ? 3.5 : 2.55, R = RC && RC.k === k ? RC : (RC = new Raster(PSIZE, PSIZE, PSIZE / 2, 0, k, 7 * PI / 180));
  setMats(R, spec); R.ox = PSIZE / 2 - 2; R.oy = (id === 'chicken' ? 46 : 52) + (id === 'chicken' ? 23.5 : 35) * k * 0.985;
  R.begin(24); drawCreature(R, id, spec, 'idle', 0, { ...pose, mouth, blink: eyes === 'shut' ? 1 : 0 }); R.settle(); R.ink(data, dw, dx, dy);
}

function face(R, spec, J, e, eyes, mouth, pose) {
  const V = R.V, M = J.Mh, w = R.w, a = mv(V, M[0]), b = mv(V, M[1]), c = mv(V, M[2]), [hx, hy, hz] = R.project(J.HC), k = R.k, F = J.face;
  const sk = SKIN[((spec.skin | 0) % SKIN.length + SKIN.length) % SKIN.length].map(hexRgb), hr = pick(HAIR, spec.hairColor, 'brown').map(hexRgb), ey = (EYES[spec.eyes] || EYES.brown).map(hexRgb);
  const ink = mixc(sk[0], [22, 14, 22], 0.62), lash = mixc(ey[0], [18, 12, 20], 0.5), white = [252, 249, 243], greyw = mixc(white, sk[1], 0.32), line = mixc(sk[0], sk[1], 0.3);
  const old = spec.age === 'old', mid = spec.age === 'mid', greyb = spec.hairColor === 'white' || spec.hairColor === 'grey' || spec.hairColor === 'salt';
  const brow = greyb ? mixc(hr[1], hr[0], 0.3) : mixc(hr[1], hr[0], spec.hairColor === 'blonde' || spec.hairColor === 'sand' ? 0.1 : 0.35);
  const lipU = spec.lips ? mixc(sk[1], hexRgb(LIPS[spec.lips] || LIPS.rose), 0.75) : mixc(sk[1], [150, 62, 62], 0.34), lipL = spec.lips ? mixc(sk[2], hexRgb(LIPS[spec.lips] || LIPS.rose), 0.6) : mixc(sk[2], [196, 92, 86], 0.26);
  const inside = [92, 30, 40], tongue = [196, 96, 98], blush = mixc(sk[2], [226, 98, 92], 0.34);
  const lid = eyes === 'shut' ? 0 : eyes === 'half' ? min(0.45, e.lid * 0.5) : e.lid, EX = 3.55 * F.w, EY = -0.35;
  const beard = spec.beard || ((spec.acc || []).includes('beard') ? 'full' : null), shades = spec.worn && spec.worn.face === 'shades', mono = spec.worn && spec.worn.face === 'monocle', specs = shades || (spec.worn && spec.worn.face === 'goggles') || mono || (spec.acc || []).includes('glasses');
  const gx = (pose.gaze[0] || 0) * 0.55, gy = (pose.gaze[1] || 0) * 0.35, eyeW = (spec.eyeSize || 1) * 1.92, H = 1.62 * (spec.eyeSize || 1);
  const MY = -5.15 - F.chin * 0.4, set = (i, col) => { R.over[i] = ((col[0] << 16) | (col[1] << 8) | col[2]) + 1; };
  const mw = 2.1 * (spec.mouthW || 1);
  // mouth curve: height of the lip line at x (-1..1 across the mouth), and how far the jaw is open
  const curve = { smile: [0.75, 0], grin: [0.8, 1.7], frown: [-0.65, 0], soft: [0.12, 0], flat: [-0.05, 0], side: [0.1, 0], wavy: [0, 0], o: [0, 1.5] }[e.mouth] || [0.1, 0];
  const open = mouth ? [0, 0.7, 1.35, 1.9][mouth] : curve[1], wide = mouth === 2 ? 0.72 : mouth === 3 ? 0.95 : e.mouth === 'o' && !mouth ? 0.5 : e.mouth === 'grin' ? 1.15 : 1, bend = mouth ? curve[0] * 0.5 : curve[0];
  for (let y = R.Y0; y <= R.Y1; y++) for (let x = R.X0; x <= R.X1; x++) {
    const i = y * w + x; if (R.pg[i] !== 1 || !R.pm[i]) continue;
    const px = (x + 0.5 - hx) / k, py = (hy - y - 0.5) / k, pz = R.pz[i] - hz;
    const X = a[0] * px + a[1] * py + a[2] * pz, Y = b[0] * px + b[1] * py + b[2] * pz, Z = c[0] * px + c[1] * py + c[2] * pz;
    if (Z < -1.5) continue;
    const t = R.tone[i], base = R.mats[R.pm[i]].ramp[t], s = X > 0 ? 1 : -1, ax = abs(X), u = (ax - EX) / eyeW;       // u: -1 inner corner .. 1 outer corner
    let col = null;
    if (Z < 1.2 && ax > 6) { if (beard && Y < -2.4) { col = beardTone(beard, base, hr, t, X, Y); if (col) set(i, col); } continue; }

    // shading that shapes the face: eye sockets, under the nose, under the lip
    if (abs(u) < 1.15 && Y > EY + 1.5 && Y < EY + 2.35 && lid > 0.2) col = mixc(base, sk[1], 0.35);
    if (e.blush && ((ax - 5.3) / 1.7) ** 2 + ((Y + 3.0) / 1.05) ** 2 < 1) col = mixc(base, blush, 0.45 + 0.4 * e.blush);
    if (spec.freckles && Y < -1.3 && Y > -3.8 && ax > 1.1 && ax < 6 && sin(X * 5.1) * sin(Y * 6.3 + X) > 0.72) col = mixc(base, sk[1], 0.75);
    if ((old || mid) && ax > 2.5 && ax < 3.1 + (-2.4 - Y) * 0.3 && Y < -2.4 && Y > -4.9 && ax > 2.35 + (-2.4 - Y) * 0.22) col = mixc(base, sk[1], old ? 0.9 : 0.55);
    if (old && ((Y > 4.6 && Y < 5.0) || (Y > 3.5 && Y < 3.85)) && ax < 4.6 - (Y > 4 ? 0.6 : 0)) col = mixc(base, sk[1], 0.7);
    if ((old || e.bags) && abs(u) < 0.95 && Y < EY - 1.75 && Y > EY - 2.2 + u * u * 0.3) col = mixc(base, sk[1], 0.85);
    if (old && u > 1.12 && u < 1.6 && (abs(Y - EY - (u - 1.1) * 1.2) < 0.2 || abs(Y - EY + (u - 1.1) * 1.4) < 0.2)) col = mixc(base, sk[1], 0.8);
    // nose: a soft side shadow, a tip, two nostrils
    if (X > 0.25 && X < 1.05 && Y < 0.5 && Y > -2.2) col = mixc(base, sk[1], 0.45);
    if (ax < 1.5 * F.nose && Y < -2.25 && Y > -2.85) col = mixc(base, sk[1], 0.9);
    if (ax > 0.4 && ax < 1.05 * F.nose && Y < -2.35 && Y > -2.8) col = mixc(sk[0], sk[1], 0.35);
    if (beard) { const q = beardAt(beard, X, Y, Z, base, hr, t, MY); if (q) col = q; }

    // mouth
    const mu = (X - (e.mouth === 'side' && !mouth ? 0.5 : 0)) / (mw * wide), my = MY + (bend * (mu * mu - 0.45)) + (e.mouth === 'side' && !mouth ? mu * 0.35 : 0) + (e.mouth === 'wavy' && !mouth ? sin(mu * 6) * 0.28 : 0);
    if (abs(mu) < 1.04) {
      const half = sqrt(max(0, 1 - mu * mu)), top = my + (open ? open * 0.32 * half : 0), bot = my - (open ? open * 0.72 * half : 0);
      if (open > 0.3 && Y < top && Y > bot && abs(mu) < 1) { col = inside; if (Y > top - 0.5 && open > 0.9 && abs(mu) < 0.8) col = white; else if (Y < bot + open * 0.36 && open > 0.9) col = tongue; } else if (Y >= top - 0.05 && Y < top + 0.42 + 0.12 * half) col = open > 0.3 ? lipU : abs(mu) < 0.98 ? line : col; else if (!open && Y > my + 0.3 && Y < my + 0.8 * half + 0.1 && abs(mu) < 0.8 && spec.lips) col = lipU; else if (Y <= bot && Y > bot - 0.75 * half && abs(mu) < 0.82) col = lipL; else if (!open && Y < my - 1.05 && Y > my - 1.5 && abs(mu) < 0.42 && !beard) col = mixc(base, sk[1], 0.6);
      if (!open && (e.mouth === 'smile') && abs(mu) > 0.9 && abs(mu) < 1.12 && abs(Y - my) < 0.5) col = line;
    }

    // eyes
    if (abs(u) < 1.22) {
      const r = max(0, 1 - u * u), up = EY + H * lid * r ** 0.62 + 0.1 * u, lo = EY - H * 0.78 * r ** 0.7 * (1 - e.low * 0.75) + 0.12 * u, laugh = e.low >= 0.9 && eyes === 'open';
      if (lid < 0.12 || laugh) { const yy = laugh ? EY - 0.5 + 1.15 * r : EY - 0.55 - 0.55 * r; if (abs(u) < 1.08 && abs(Y - yy) < 0.32) col = lash; } else if (abs(u) < 1) {
        if (Y < up && Y > lo) {
          const ix = (X - s * EX * 1 - gx + s * 0.12), iy = Y - EY - gy - 0.05, q = ix * ix + iy * iy;
          col = Y > up - 0.42 ? greyw : white;
          if (q < 1.42) { col = q > 1.0 ? ey[0] : iy < -0.15 ? mixc(ey[1], white, 0.16) : ey[1]; if (q < 0.36) col = lash; }
          if ((ix + 0.42) ** 2 + (iy - 0.5) ** 2 < 0.17) col = white;
        }
        if (Y >= up && Y < up + 0.46 + (u > 0.3 ? 0.14 : 0)) col = lash;
        if (Y <= lo && Y > lo - 0.32 && u > -0.4) col = mixc(base, sk[0], 0.42);
      }
      if (spec.lashes && u > 0.8 && u < 1.3 && lid > 0.2 && !laugh && abs(Y - (EY + 0.55 + (u - 0.8) * 1.5)) < 0.32) col = lash;
      if (lid > 0.3 && abs(u) < 0.85 && !laugh) { const cr = EY + H * min(1, lid) * r ** 0.6 + 0.95; if (Y > cr && Y < cr + 0.33) col = mixc(base, sk[1], 0.85); }
    }
    // brows
    const bu = (ax - 1.55) / (4.35 * F.w); if (bu > 0 && bu < 1) {
      const ti = e.tilt && s > 0 ? e.tilt * 0.8 : 0, by = EY + 3.05 + ti + (e.brow[0] * (1 - bu) + e.brow[1] * bu) * 0.72 + sin(bu * PI) * 0.42 - bu * 0.25, th = (spec.brows === 'thick' ? 0.62 : spec.brows === 'thin' ? 0.27 : 0.42) * (1 - bu * 0.45);
      if (abs(Y - by) < th) col = brow;
    }
    if (specs) { const g = glasses(spec, shades, mono, X, Y, Z, ax, s, EX, EY, base, col); if (g) col = g; }
    if (col) set(i, col);
  }
  void ink;
}
function beardTone(kind, base, hr, t, X, Y) { if (kind === 'full') return hr[clamp(t - 1, 0, 2)]; if (kind === 'short') return mixc(base, hr[1], 0.7); if (kind === 'stubble' && Y < -3) return mixc(base, hr[1], 0.22); return null; }
function beardAt(kind, X, Y, Z, base, hr, t, MY) {
  const ax = abs(X), lipGap = ax < 2.0 && Y < MY + 0.6 && Y > MY - 1.25;
  const cheek = -2.9 - max(0, 3.4 - ax) * 0.25 + max(0, ax - 4.2) * 1.1;
  const tash = Y < -3.05 && Y > MY + 0.35 - ax * 0.12 && ax < 3.1;
  const jaw = Y < cheek && !lipGap && !(ax < 2.9 && Y > MY + 0.4);
  // soft strands along the jaw over one body tone, darker under the chin and at the edge of the lip
  const hair = () => {
    const v = sin(X * 3.4 + Y * 0.9), c = mixc(hr[1], hr[2], t >= 4 ? 0.75 : t >= 3 ? 0.35 : 0), low = Y < -7.2 || (kind === 'moustache' && Y < MY + 0.75);
    return low ? mixc(c, hr[0], 0.45) : v < -0.78 ? mixc(c, hr[0], 0.3) : v > 0.86 ? mixc(c, hr[2], 0.55) : c;
  };
  switch (kind) {
    case 'full': return tash || jaw ? hair() : null;
    case 'short': return tash || jaw ? mixc(base, hr[1], 0.74 - (sin(X * 9) * sin(Y * 9) > 0.4 ? 0.18 : 0)) : null;
    case 'stubble': return tash || jaw ? mixc(base, hr[1], 0.24) : null;
    case 'goatee': return tash || (ax < 2.7 && Y < MY - 0.9) || (ax > 2.0 && ax < 2.9 && Y < MY + 0.6 && Y > MY - 1.4) ? hair() : null;
    case 'moustache': return tash ? hair() : null;
    default: return null;
  }
}
function glasses(spec, shades, mono, X, Y, Z, ax, s, EX, EY, base, col) {
  if (spec.worn && spec.worn.face === 'goggles') { // brass rims, amber glass, a leather strap back over the ears
    const x = ax - EX + 0.1, y = Y - EY, d = sqrt(x * x + y * y) - 2.75;
    if (abs(d) < 0.5) return x + y < -0.6 ? [122, 74, 34] : x + y > 1.8 ? [253, 234, 160] : [217, 161, 58];
    if (d < 0) return x + y * 0.9 > 1.0 && x + y * 0.9 < 1.7 ? [255, 243, 205] : y < -0.5 ? [214, 116, 48] : [244, 168, 68];
    if (abs(y) < 0.95 && (ax > EX || ax < 0.95)) return ax < EX ? [192, 128, 48] : abs(y) > 0.65 ? [77, 44, 39] : [122, 70, 53];
    return null;
  }
  const fr = hexRgb(shades ? '#1b1726' : mono ? '#c08030' : GLASS[spec.glasses] || GLASS.dark), kind = spec.glasses;
  if (mono && s < 0) return null;
  const x = ax - EX - 0.05, y = Y - EY - 0.05, rw = 2.7, rh = kind === 'half' ? 1.9 : 2.25;
  let d;
  if (kind === 'round' || mono) d = sqrt(x * x + y * y) - 2.45; else { const qx = abs(x) - rw + 0.8, qy = abs(y) - rh + 0.8; d = sqrt(max(qx, 0) ** 2 + max(qy, 0) ** 2) + min(max(qx, qy), 0) - 0.8; }
  if (mono) { if (abs(d) < 0.46) return x + y < -0.4 ? [122, 74, 24] : x + y > 1.6 ? [255, 240, 176] : [226, 168, 60]; if (d < 0) return mixc(col || base, [214, 236, 250], x + y > 0.8 && x + y < 1.5 ? 0.75 : 0.28); if (abs(x - 1.9 - y * -0.06) < 0.26 && y < -2.4 && y > -7.5) return ((y * 3 | 0) % 2) ? [226, 168, 60] : [150, 96, 34]; return null; }
  if (abs(d) < 0.24 && !(kind === 'half' && y > 0.2 && false) && !(kind === 'half' && y < -0.6)) return fr;
  if (d < 0) {
    if (shades) return x + y * 0.8 > 0.9 && x + y * 0.8 < 1.6 ? [120, 150, 190] : [38, 32, 52];
    const g = x + y * 0.9; if (g > 1.5 && g < 1.95) return mixc(col || base, [255, 255, 255], 0.45);
  }
  if (!mono && ax < EX - rw + 0.1 && abs(y - 0.55 - (1 - ax) * 0.15) < 0.22) return fr;
  if (ax > EX + rw - 0.1 && abs(y - 0.7) < 0.24 && Z > -1) return fr;
  return null;
}
export { EXPR };
