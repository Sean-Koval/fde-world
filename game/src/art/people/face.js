// Faces. EXPR says what each expression does to brows, lids and mouth; stampFace draws it on a sprite as a few hand-
// placed pixels; facePaint draws it on a portrait's head as shapes, so it turns with the head.
import { mv, mm, norm, clamp } from './rig.js';
import { SKIN, HAIR, pick, CLOTH } from './colours.js';
import { hexRgb } from './rig.js';

const { sin, abs, max, min, sqrt, PI } = Math;
// brow: [inner, outer] height (+ up), lid: how open the eyes are, low: lower lid pushed up (a smile in the eyes),
// mouth: shape, blush: colour in the cheeks, tilt: one brow higher than the other
export const EXPR = {
  neutral: { brow: [0, 0], lid: 1, low: 0, mouth: 'soft' },
  content: { brow: [0.7, 0.3], lid: 1, low: 0, mouth: 'side' },
  happy: { brow: [0.5, 0.3], lid: 0.92, low: 0.35, mouth: 'smile', blush: 0.5 },
  delight: { brow: [1.1, 0.8], lid: 0.25, low: 1, mouth: 'grin', blush: 1 },
  think: { brow: [0.2, 0.2], tilt: 0.9, lid: 0.8, low: 0.1, mouth: 'side' },
  worried: { brow: [1.1, -0.7], lid: 1, low: 0, mouth: 'frown' },
  skeptical: { brow: [-0.8, 0.1], tilt: 1.2, lid: 0.68, low: 0.2, mouth: 'flat' },
  annoyed: { brow: [-1.3, 0.6], lid: 0.7, low: 0.25, mouth: 'frown' },
  surprised: { brow: [1.4, 1.3], lid: 1.25, low: 0, mouth: 'o' },
  confused: { brow: [0.7, -0.4], tilt: 1.1, lid: 0.95, low: 0, mouth: 'wavy' },
  proud: { brow: [1.2, 1.0], lid: 0.15, low: 0.4, mouth: 'smile', blush: 0.3 },
  tired: { brow: [0.4, -0.6], lid: 0.45, low: 0.1, mouth: 'flat', bags: 1 },
  impressed: { brow: [1.0, 0.8], lid: 1.1, low: 0.1, mouth: 'smile' },
  relieved: { brow: [0.8, -0.3], lid: 0.3, low: 0.5, mouth: 'smile', blush: 0.3 },
};
export const EXPRESSIONS = Object.keys(EXPR);
// The old mood names still work everywhere.
export const MOOD_TO_EXPR = { neutral: 'neutral', talk: 'neutral', think: 'think', happy: 'happy', worried: 'worried' };
export const exprOf = name => EXPR[name] || EXPR[MOOD_TO_EXPR[name]] || EXPR.neutral;
export const EYES = { brown: ['#241214', '#5a3324'], hazel: ['#2a1d14', '#7a5a2c'], blue: ['#1c2440', '#4b86b8'], green: ['#16301f', '#4f8a57'], grey: ['#262a3a', '#6c7a90'], dark: ['#140d12', '#33211f'] };

const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t].map(Math.round);
const HEAD = [1];

// ------------------------------------------------------------------ sprites ---
export function stampFace(R, spec, J, pose) {
  const e = exprOf(pose.face || spec.rest), M = mm([[1, 0, 0], [0, 1, 0], [0, 0, 1]], J.Mh), V = R.V, fw = J.face.w;
  const skin = SKIN[((spec.skin | 0) % SKIN.length + SKIN.length) % SKIN.length].map(hexRgb), hair = pick(HAIR, spec.hairColor, 'brown').map(hexRgb);
  const eye = (EYES[spec.eyes] || EYES.brown).map(hexRgb), dark = mixc(eye[0], [20, 12, 20], 0.35), white = [250, 247, 240];
  const [hx, hy] = R.project(J.HC), HX = Math.round(hx - 0.5), HY = Math.round(hy - 0.5);
  const rel = p => { const v = mv(V, mv(M, p)); return [HX + Math.round(v[0]), HY - Math.round(v[1])]; };
  const facing = n => mv(V, mv(M, norm(n)))[2];
  const turn = mv(V, mv(M, [0, 0, 1]))[0];              // -1 looking left .. 1 looking right
  const dab = (x, y, c) => R.dab(x, y, c, HEAD);
  const old = spec.age === 'old', brow = spec.age === 'old' && (spec.hairColor === 'white' || spec.hairColor === 'grey') ? hair[1] : mixc(hair[1], skin[0], 0.25);
  const blink = pose.blink >= 0.5, lid = blink ? 0 : e.lid, gx = pose.gaze[0] || 0;
  const cheek = mixc(skin[2], [226, 104, 98], 0.42), line = mixc(skin[0], skin[1], 0.35), shade = skin[1];
  const beard = (spec.acc || []).includes('beard'), stub = spec.beard;

  // beard first: the mouth goes on top
  if (beard || stub) beardStamp(R, spec, J, rel, facing, dab, hair, skin);

  for (const s of [1, -1]) {
    const f = facing([s * 0.40, 0, 0.92]);
    if (f < 0.27) continue;
    const side = abs(turn) > 0.9, W = side ? 2 : f < 0.52 ? 2 : 3;
    const ex = rel([s * 3.55 * fw, -0.2, 7.4])[0], y = rel([0, -0.2, 7.4])[1] + (pose.hRoll > 6 ? (s > 0 ? 0 : -0) : 0);
    // on screen: which way is the outside of this eye; sideways the nose side counts as the inside
    const outer = side ? (turn > 0 ? -1 : 1) : s, col = i => ex + (W === 3 ? outer : side ? 0 : s === (turn > 0 ? 1 : -1) ? 0 : outer) - outer * i;
    const far = W === 2 && !side, T = lid > 1.15 ? -3 : lid < 0.75 ? -1 : -2;       // top row of the eye
    if (lid < 0.2) { for (let i = 0; i < W; i++) dab(col(i), y, dark); if (W === 3) dab(col(0), y, mixc(dark, skin[2], 0.3)); }
    else if (e.low >= 0.9) { dab(col(0), y, dark); dab(col(W - 1), y, dark); for (let i = 1; i < W - 1 || (W === 2 && i < 2); i++) dab(col(W === 2 ? i - 1 : i), y - 1, dark); }
    else {
      for (let i = 0; i < W; i++) dab(col(i), y + T, dark);
      for (let j = T + 1; j <= 1; j++) {
        const low = j === 1;
        if (low && e.low > 0.3) break;                                             // a smile lifts the lower lid
        if (W === 3) {
          const out = gx * outer > 0, w = out ? 2 : 0;                             // white of the eye on the far side of the look
          for (let i = 0; i < 3; i++) dab(col(i), y + j, i === w ? (low ? mixc(white, skin[1], 0.35) : white) : low ? eye[1] : dark);
          if (j === T + 1 && lid >= 0.75) dab(col(out ? 0 : 1), y + j, mixc(dark, white, 0.72));  // catch light
        } else if (side) { dab(col(0), y + j, low ? mixc(white, skin[1], 0.35) : white); dab(col(1), y + j, low ? eye[1] : dark); }
        else { dab(col(0), y + j, low ? eye[1] : dark); dab(col(1), y + j, low ? eye[1] : dark); if (j === T + 1) dab(col(1), y + j, mixc(dark, white, 0.5)); }
      }
      if (e.bags || old) { dab(col(0), y + 2, shade); dab(col(1), y + 2, shade); }
      if (spec.lashes && !far) dab(col(0) + outer, y + T, dark);
    }
    const lift = e.tilt && s === 1 ? 1 : 0, by = y - 4 - (lid > 1.15 ? 1 : 0) - lift, bi = Math.round(e.brow[0] * 0.8), bo = Math.round(e.brow[1] * 0.8), n = W === 3 ? 4 : 2;
    for (let i = 0; i < n; i++) { const q = i / (n - 1), yy = by - Math.round(bo + (bi - bo) * q); dab(col(i - (n === 4 ? 0 : 0)), yy, brow); if (spec.brows === 'thick' && i > 0) dab(col(i), yy - 1, brow); }
    if (e.blush && W === 3) { const [bx, yb] = rel([s * 5.4 * fw, -3.0, 6.2]); dab(bx, yb, cheek); dab(bx - s, yb, cheek); }
  }
  // mouth
  if (facing([0, -0.35, 0.93]) > 0.32) {
    const [mx, my] = rel([0.0, -4.7, 7.2]), side = abs(turn) > 0.9, d = turn > 0 ? 1 : -1, v = pose.mouth;
    const lip = spec.lips ? mixc(skin[1], hexRgb(LIPS[spec.lips] || LIPS.rose), 0.6) : line, red = [150, 52, 60];
    const at = (i, j, c) => dab(mx + (side ? d * (i < 0 ? 0 : -0) + (side ? i * -d : 0) : i), my + j, c);
    const pts = side ? { a: 0, b: 2 } : { a: -1, b: 2 };
    if (v === 3) { for (let i = pts.a; i < pts.b; i++) { at(i, 0, dark); at(i, 1, red); } if (!side) { at(-1, 0, white); at(0, 0, white); at(1, 0, white); at(-1, 1, red); } } else if (v === 2) { at(0, 0, dark); at(side ? 1 : -1, 0, dark); at(0, 1, red); if (!side) at(-1, 1, red); } else if (v === 1) { at(0, 0, dark); at(side ? 1 : -1, 0, dark); } else switch (e.mouth) {
      case 'smile': if (side) { at(0, 0, lip); at(1, 0, lip); at(2, -1, lip); } else { at(-2, -1, lip); at(-1, 0, lip); at(0, 0, lip); at(1, 0, lip); at(2, -1, lip); } break;
      case 'grin': if (side) { at(0, 0, white); at(1, 0, white); at(2, -1, lip); at(1, 1, lip); at(0, 1, lip); } else { at(-2, -1, lip); at(2, -1, lip); for (const i of [-1, 0, 1]) { at(i, 0, white); at(i, 1, red); } at(-2, 0, lip); at(2, 0, lip); } break;
      case 'frown': if (side) { at(0, 0, lip); at(1, 0, lip); at(2, 1, lip); } else { at(-2, 1, lip); at(-1, 0, lip); at(0, 0, lip); at(1, 0, lip); at(2, 1, lip); } break;
      case 'o': at(0, 0, dark); at(0, 1, dark); if (!side) { at(-1, 0, dark); at(-1, 1, dark); } break;
      case 'side': at(0, 0, lip); at(1, 0, lip); if (!side) at(2, -1, lip); break;
      case 'wavy': if (side) { at(0, 0, lip); at(1, -1, lip); } else { at(-2, 0, lip); at(-1, -1, lip); at(0, 0, lip); at(1, 0, lip); at(2, -1, lip); } break;
      case 'flat': at(0, 0, lip); at(1, 0, lip); if (!side) at(-1, 0, lip); break;
      default: at(0, 0, lip); at(1, 0, lip); if (!side) at(-1, 0, lip);
    }
  }
  if ((spec.acc || []).includes('glasses') || (spec.worn && spec.worn.face)) glassesStamp(R, spec, J, rel, facing, turn);
}
export const LIPS = { rose: '#b4545c', red: '#a8323c', berry: '#7f2e48', nude: '#a5685a' };

function beardStamp(R, spec, J, rel, facing, dab, hair) {
  const kind = spec.beard || 'full', [, , , ] = hair;
  const w = R.w, h = R.h, M = J.Mh, V = R.V;
  // walk the head's pixels and keep the ones low on the jaw
  const inv = p => { const a = mv(V, mv(M, [1, 0, 0])), b = mv(V, mv(M, [0, 1, 0])), c = mv(V, mv(M, [0, 0, 1])); return [a[0] * p[0] + a[1] * p[1] + a[2] * p[2], b[0] * p[0] + b[1] * p[1] + b[2] * p[2], c[0] * p[0] + c[1] * p[1] + c[2] * p[2]]; };
  const [hx, hy, hz] = R.project(J.HC);
  for (let y = max(0, Math.floor(hy - 4)); y < min(h, hy + 14); y++) for (let x = max(0, Math.floor(hx - 12)); x < min(w, hx + 12); x++) {
    const i = y * w + x; if (!R.pm[i] || R.pg[i] !== 1) continue;
    const q = inv([x + 0.5 - hx, hy - y - 0.5, R.pz[i] - hz]), X = q[0], Y = q[1], Z = q[2];
    if (Z < -2.4) continue;
    const full = Y < -3.0 - (abs(X) < 3 ? 0.7 : 0) + max(0, abs(X) - 4.4) * 1.15 && !(Z > 5 && abs(X) < 1.7 && Y > -5.6);
    const goatee = abs(X) < 3.2 && Y < -3.2 && !(abs(X) < 1.6 && Y > -5.6);
    const tash = Z > 4 && abs(X) < 3.4 && Y < -2.9 && Y > -4.3 - abs(X) * 0.25;
    if (kind === 'full' || kind === 'short' ? full : kind === 'goatee' ? goatee || tash : kind === 'moustache' ? tash : kind === 'stubble' ? full : full) {
      const t = R.tone[i]; let c = hair[t <= 1 ? 0 : t === 2 ? 1 : t === 3 ? 1 : 2];
      if (kind === 'full' && (spec.hairColor === 'grey' || spec.hairColor === 'white' || spec.hairColor === 'salt')) c = hair[t <= 1 ? 1 : t <= 3 ? 2 : 3]; if (kind === 'stubble') { const s = R.mats[R.pm[i]].ramp[t]; c = mixc(s, hair[1], 0.28); } else if (kind === 'short') { const s = R.mats[R.pm[i]].ramp[t]; c = mixc(s, hair[1], 0.72); }
      dab(x, y, c);
    }
  }
}
function glassesStamp(R, spec, J, rel, facing, turn) {
  const worn = spec.worn || {}, gog = worn.face === 'goggles', shades = worn.face === 'shades' || gog, mono = worn.face === 'monocle', fr = hexRgb(gog ? '#6b3a24' : mono ? '#ffe08a' : GLASS[spec.glasses] || (shades ? '#1b1726' : '#2e2738'));
  const fw = J.face.w, H = [1, 2], lens = [70, 78, 112], shine = [190, 225, 245];
  for (const s of [1, -1]) {
    if (mono && s < 0) continue;
    const f = facing([s * 0.40, 0, 0.92]); if (f < 0.3) continue;
    const [x, y] = rel([s * 3.45 * fw, -0.4, 7.4]), side = abs(turn) > 0.9, w = side ? 1 : f < 0.62 ? 1 : 2, l = side ? x - 1 : x - w, r = side ? x + 2 : x + w;
    if (shades) { for (let j = -1; j <= 2; j++) for (let i = l; i <= r; i++) { if (j === 2 && (i === l || i === r)) continue; R.dab(i, y + j, j === -1 ? fr : j === 0 && i === l + 1 ? (gog ? [255, 240, 190] : shine) : gog ? (j > 0 ? [217, 120, 50] : [245, 170, 70]) : [40, 34, 56], H); } if (gog) { R.dab(l - 1, y, fr, H); R.dab(r + 1, y, fr, H); for (let i = l; i <= r; i++) R.dab(i, y + 2, fr, H); } } else {
      for (let i = l; i <= r; i++) { R.dab(i, y - 2, fr, H); if (spec.glasses !== 'half') R.dab(i, y + 2, i === l || i === r ? null || fr : fr, H); }
      for (let j = -1; j <= 1; j++) { R.dab(l, y + j, fr, H); R.dab(r, y + j, fr, H); }
      if (spec.glasses === 'round' || mono) for (const [i, j] of [[l, -2], [r, -2], [l, 2], [r, 2]]) { const k = (y + j) * R.w + i; if (k >= 0 && k < R.over.length) R.over[k] = 0; }
    }
  }
  void lens;
  if (!mono && facing([0, 0, 1]) > 0.5) { const [bx, by] = rel([0, -0.2, 8]); R.dab(bx, by - 1, fr, H); if (abs(turn) < 0.4) R.dab(bx - 1, by - 1, fr, H); }
  // the arm runs back to the ear
  if (!mono) for (const s of [1, -1]) if (facing([s, 0, 0.05]) > 0.35) { const a = rel([s * 7.0 * fw, 0.2, 5.0]), b = rel([s * 8.0 * fw, 0.2, 0.4]); const n = max(1, abs(b[0] - a[0])); for (let i = 0; i <= n; i++) R.dab(Math.round(a[0] + (b[0] - a[0]) * i / n), Math.round(a[1] + (b[1] - a[1]) * i / n), fr, H); }
}
export const GLASS = { dark: '#2e2738', tortoise: '#6b3a24', gold: '#c08030', red: '#a8323c', blue: '#2c4d86', silver: '#767c94', round: '#2e2738', half: '#767c94', clear: '#9da2b6' };
void clamp; void sin; void sqrt; void PI; void CLOTH;
