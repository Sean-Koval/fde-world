// Builds one person: joints from a pose (solve), then body, clothes, hair and what they carry as solids (build).
// Everything a person wears is a layer here, so it shows in every direction, every movement and the portrait.
import { add, sub, mul, mv, mm, euler, rotY, rotX, rad, ik, lerp3, clamp, len } from './rig.js';
import { SKIN, HAIR, CLOTH, SHOES, GOLD, SILVER, STEEL, INK, pick } from './colours.js';
import { drawHair, drawHeadwear } from './hair.js';
import { drawGear, drawBack, drawHeld, drawMedals, wizardRobe } from './gear.js';

export const G = { head: 1, hair: 2, torso: 3, armL: 4, armR: 5, legL: 6, legR: 7, hat: 8, prop: 9, back: 10, neck: 11, skirt: 12, ride: 13, handL: 14, handR: 15 };

// shoulder half-width, hip half-width, chest and waist size, belly, limb thickness
export const BUILDS = {
  slim: { sw: 6.0, hw: 4.7, ch: 5.5, wa: 4.5, belly: 0, limb: 0.88 },
  mid: { sw: 6.6, hw: 5.0, ch: 6.1, wa: 5.1, belly: 0, limb: 1 },
  broad: { sw: 7.7, hw: 5.2, ch: 7.1, wa: 5.6, belly: 0.3, limb: 1.14 },
  soft: { sw: 6.3, hw: 5.9, ch: 6.1, wa: 5.3, belly: 0.5, limb: 1.04 },
  heavy: { sw: 7.4, hw: 6.4, ch: 7.2, wa: 7.0, belly: 1.8, limb: 1.16 },
};
const HIP = 17, TORSO = 14, UP = 6.6, FORE = 6.4, THIGH = 7.5, SHIN = 7.0;

export function solve(pose, spec) {
  const B = BUILDS[spec.build] || BUILDS.mid, T = clamp(spec.tall || 1, 0.86, 1.1), stoop = spec.stoop || 0;
  const hipY = HIP * T, torso = TORSO * (0.5 + 0.5 * T);
  const P = [pose.px, (pose.seat ? pose.seat + 0.8 : hipY + pose.py), pose.pz];
  const Mp = euler(pose.pYaw, 0, pose.pRoll);
  const Mc = mm(Mp, euler(pose.yaw, pose.lean + stoop, pose.roll));
  const br = pose.breath || 0;
  const C = add(P, mv(Mc, [0, torso + 0.25 * br, 0]));
  const N = add(C, mv(Mc, [0, 0.2, 0.1]));
  const Mh = mm(rotY(rad(pose.pYaw + pose.yaw)), euler(pose.hYaw, pose.hPitch + (pose.lean + stoop) * 0.35, pose.hRoll + pose.roll * 0.3));
  const HC = add(N, add(mv(Mc, [0, 2.6, 0.2 + stoop * 0.06]), mv(Mh, [0, 7.9, 0.6])));
  const J = { B, T, P, Mp, C, Mc, N, Mh, HC, torso, pose, arm: {}, leg: {} };
  const Mf0 = pose.pYaw > 30 || pose.pYaw < -30 ? rotY(rad(pose.pYaw)) : [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (const [k, s] of [['L', 1], ['R', -1]]) {
    const sh = add(C, mv(Mc, [s * (B.sw + 0.15 * br), -1.5 + 0.15 * br, 0]));
    const a = pose['a' + k], e = pose['e' + k];
    const t = add(sh, mv(Mc, [s * a[0], a[1] * (0.35 + 0.65 * T), a[2]]));
    const [el, hd] = ik(sh, t, UP * (0.5 + 0.5 * T), FORE * (0.5 + 0.5 * T), mv(Mc, [s * e[0], e[1], e[2]]));
    J.arm[k] = { s, sh, el, hd };
    const f = pose['f' + k], hip = add(P, mv(Mp, [s * B.hw * 0.56, -0.4, 0]));
    const ank = mv(Mf0, [s * (B.hw * 0.56 + f[0]), f[1] + 2.3, f[2] - 0.6]);
    if (!pose.turn) ank[0] += 0;
    const [kn, an] = ik(hip, ank, THIGH * T, SHIN * T, mv(Mp, pose.seat ? [s * 0.1, 1, 0.8] : [s * 0.18, 0, 1]));
    J.leg[k] = { s, hip, kn, an, M: mm(Mf0, mm(rotY(rad(s * 6)), rotX(rad(-f[3])))) };
  }
  J.at = p => add(HC, mv(Mh, p));        // head space -> figure space
  J.chest = p => add(P, mv(Mc, p));      // chest space (origin at the pelvis) -> figure space
  return J;
}

export function setMats(R, spec) {
  R.resetMats();
  const top = pick(CLOTH, spec.top, 'navy');
  R.mat('skin', SKIN[((spec.skin | 0) % SKIN.length + SKIN.length) % SKIN.length], 'soft', 3);
  R.mat('hair', pick(HAIR, spec.hairColor, 'brown'), 'hair', 6);
  R.mat('top', top, 'cloth', 5);
  R.mat('inner', pick(CLOTH, spec.inner, 'white'), 'cloth', 4);
  R.mat('accent', pick(CLOTH, spec.accent, 'red'), 'cloth', 4);
  R.mat('bottom', pick(CLOTH, spec.bottom, 'charcoal'), 'cloth', 4);
  R.mat('shoes', pick(SHOES, spec.shoes, 'dark'), 'shine', 5);
  R.mat('sole', spec.shoes === 'white' || spec.shoes === 'orange' || spec.shoes === 'red' || spec.shoes === 'teal' ? CLOTH.white : INK, 'flat', 5);
  R.mat('tights', spec.tights ? pick(CLOTH, spec.tights, 'black') : SKIN[((spec.skin | 0) % SKIN.length + SKIN.length) % SKIN.length], 'soft', 3);
  R.mat('gold', GOLD, 'shine', 2); R.mat('silver', SILVER, 'shine', 2); R.mat('steel', STEEL, 'shine', 2);
  R.mat('white', CLOTH.white, 'cloth', 3); R.mat('ink', INK, 'shine', 4); R.mat('leather', SHOES.brown, 'shine', 5);
  if (DECO[spec.pattern]) R.mat('chalk', CLOTH.sky, 'flat', 3);
  R.mat('scarf', pick(CLOTH, spec.scarfColor || spec.accent, 'plum'), 'cloth', 6);
}

// Which clothes have which parts.
const JACKET = new Set(['blazer', 'suit', 'coat', 'bomber', 'parka', 'trench', 'varsity', 'overshirt']);
const SHORT = new Set(['scrubs', 'tee', 'polo', 'dress']);
export const isJacket = o => JACKET.has(o);
const HEM = { blazer: -2.6, suit: -3.0, cardigan: -3.0, sweater: -1.2, hoodie: -1.4, scrubs: -2.6, coat: -9.5, vest: -0.8, bomber: -0.6, varsity: -0.6, parka: -7.0, trench: -10.0, overshirt: -2.6, tunic: -6.0, tee: -1.4, polo: -1.4 };

// Cloth with a figure all over it (coats you earn): the same marks on the chest, the skirt of the coat and the sleeves.
// u runs across, v up, both in body units.
export const DECO = {
  grid: (u, v, p, R) => { if (((u + 60) % 2.9) < 0.7 || ((v + 60) % 2.9) < 0.7) { p.m = R.m('chalk'); p.b = 0; } },
  stars: (u, v, p, R) => { const c = Math.floor((v + 60) / 3.9), a = (u + 60 + (c % 2) * 2.7) % 5.4, b = (v + 60) % 3.9; if (Math.abs(a - 2.7) + Math.abs(b - 1.9) < 1) { p.m = R.m('gold'); p.b = 0.5; } },
  tartan: (u, v, p) => { const a = ((u + 60) % 3.6) < 1.1, b = ((v + 60) % 3.6) < 1.1; if (a || b) p.b -= a && b ? 1.6 : 0.8; },
};

// The front of the trunk, painted by where a point is: x across (figure's left is +), y up from the hips, z forward.
function trunkPaint(R, spec, J) {
  const o = spec.outfit, h = J.torso, m = n => R.m(n);
  const top = m('top'), inner = m('inner'), accent = m('accent'), skin = m('skin'), gold = m('gold'), white = m('white'), bottom = m('bottom'), leather = m('leather');
  const tie = !!spec.tie, pat = spec.pattern || '';
  const pattern = (x, y, p) => {
    if (!pat) return;
    if (DECO[pat]) { DECO[pat](x, y, p, R); return; }
    if (pat === 'pin' && ((x + 40) % 2.6) < 0.7) p.b += 0.5;
    else if (pat === 'stripe' && ((y + 40) % 3.4) < 1.5) p.m = p.m === top ? inner : p.m;
    else if (pat === 'check' && (((x + 40) % 3.4) < 0.9 || ((y + 40) % 3.4) < 0.9)) p.b -= 1;
    else if (pat === 'knit' && ((x + 40.5) % 2.4) < 0.9 && y > 1.5) p.b -= 0.5;
    else if (pat === 'dots' && ((x + 40) % 3) < 1 && ((y + 40 + (Math.floor((x + 40) / 3) % 2) * 1.5) % 3) < 1) p.m = white;
    else if (pat === 'band' && y > h * 0.5 && y < h * 0.72) p.m = inner;
    else if (pat === 'yoke' && y > h * 0.66) p.m = inner;
  };
  const folds = (x, y, z, p) => { // creases: at the waist, and under the arms
    if (y < 2.4 && y > 1.2 && Math.abs(x) < 4 && z > 0 && ((x + 40) % 3.7) < 1) p.b -= 0.5;
    if (y > h * 0.52 && y < h * 0.62 && Math.abs(x) > 3.4) p.b -= 0.5;
  };
  // open-front jackets: a V down to the button, lapels either side of it, a shirt (and tie) inside
  const vee = (low, wide, lap, opts = {}) => (x, y, z, p) => {
    if (z > 0) {
      const v = clamp((y - low) / (h - low), 0, 1.1) * wide, ax = Math.abs(x);
      if (y > low && ax < v) {
        p.m = opts.skin && y > h * 0.72 && ax < (y - h * 0.72) * 0.9 ? skin : inner;
        if (tie && ax < (y > h - 2.6 ? 1.15 : 0.95 + (h - y) * 0.03)) { p.m = accent; if (y > h - 2.4 && y < h - 1.4) p.b -= 1; }
        else if (!opts.skin && ax < 0.42 && !tie) p.b -= 1;
        else if (y > h - 2.4 && ax > v - 1.4) p.b += 1;     // shirt collar
        if (ax > v - 0.55) p.b -= 1;                         // the jacket's shadow on the shirt
        return;
      }
      if (y > low - 0.3 && ax < v + lap) { p.b += 1; if (ax > v + lap - 0.8) p.b -= 2.6; if (y > h * 0.64 && y < h * 0.71) p.b -= 2; return; }
      if (ax < 0.55 && y <= low) { p.b -= 1; }
      if (opts.buttons && x < -0.6 && x > -1.7) for (const by of opts.buttons) if (Math.abs(y - by) < 0.55) p.m = gold;
      if (opts.pocket && ax > 2.6 && ax < 5.2 && y > 2.6 && y < 3.4) p.b -= 1;
      if (opts.breast && x > 2.2 && x < 4.8 && y > h * 0.62 && y < h * 0.67) p.b -= 1;
    }
    pattern(x, y, p); folds(x, y, z, p);
  };
  const crew = (col, opts = {}) => (x, y, z, p) => {
    const ax = Math.abs(x);
    if (opts.vneck && z > 0 && y > h * 0.7 && ax < (y - h * 0.7) * 0.75) { p.m = opts.vneck; return; }
    if (y > h - col) { if (opts.shirt && z > 0 && ax > 0.6 && ax < 3.2 && y > h - 1.6) { p.m = inner; p.b += 0.5; return; } p.b -= 0.5; return; }
    if (opts.placket && z > 0 && ax < 1) { p.b += ax < 0.5 ? -0.5 : 0.5; if (((y + 40) % 2.6) < 0.8 && ax < 0.5) { p.m = opts.buttonMat || white; p.b = 0; } return; }
    if (opts.zip && z > 0 && ax < 0.5) { p.m = m('silver'); return; }
    if (opts.strings && z > 0 && ax > 0.9 && ax < 1.7 && y > h * 0.58 && y < h - 1) { p.m = white; return; }
    if (opts.kanga && z > 0 && y < h * 0.42 && y > 1.6) { const e = 4.4 - Math.max(0, y - h * 0.22) * 0.7; if (Math.abs(ax - e) < 0.45 || (ax < e && Math.abs(y - h * 0.42) < 0.5)) p.b -= 1; }
    if (opts.pocket && z > 0 && x > 1.6 && x < 4.8 && y > h * 0.48 && y < h * 0.68) { if (y > h * 0.63) p.b -= 1; else p.b += 0.5; }
    if (opts.rib && y < 1.8) { p.b -= 0.5; return; }
    pattern(x, y, p); folds(x, y, z, p);
  };
  switch (o) {
    case 'suit': return vee(h * 0.44, 3.3, 1.7, { buttons: [h * 0.36, h * 0.2], pocket: true, breast: true, skin: spec.shirt === 'shell' });
    case 'blazer': return vee(h * 0.34, 3.6, 1.6, { buttons: [h * 0.26], pocket: true, breast: true, skin: spec.shirt === 'shell' });
    case 'overshirt': return vee(0.4, 3.0, 0.9, { pocket: true });
    case 'coat': return vee(h * 0.22, 3.9, 1.7, { pocket: true, breast: true });
    case 'trench': return (x, y, z, p) => { vee(h * 0.52, 3.2, 2.0, { buttons: [h * 0.42, h * 0.24] })(x, y, z, p); if (y > 1.4 && y < 3) { p.m = leather; p.b = 0; } };
    case 'parka': return (x, y, z, p) => { crew(1.4, { zip: true })(x, y, z, p); if (z > 0 && Math.abs(y - h * 0.4) < 0.45 && Math.abs(x) > 1.6) p.b -= 1; };
    case 'bomber': return crew(1.5, { zip: true, rib: true });
    case 'varsity': return (x, y, z, p) => { crew(1.5, { placket: true, rib: true, buttonMat: gold })(x, y, z, p); if (z > 0 && x > 2 && x < 4.4 && y > h * 0.58 && y < h * 0.76) { p.m = accent; p.b = 0; } };
    case 'cardigan': return (x, y, z, p) => {
      const ax = Math.abs(x), v = y > h * 0.3 ? 1.1 + (y - h * 0.3) * 0.19 : 1.0;
      if (z > 0 && ax < v) { p.m = inner; if (ax > v - 0.6) p.b -= 1; if (y > h * 0.82 && ax < (y - h * 0.82) * 0.9) p.m = skin; return; }
      if (z > 0 && ax < v + 1.1) { p.b -= 0.5; if (x < 0 && ((y + 40) % 3) < 0.9) { p.m = gold; p.b = 0; } return; }
      if (y < 1.6 && ((x + 40) % 1.8) < 0.8) p.b -= 1;
      pattern(x, y, p); folds(x, y, z, p);
    };
    case 'sweater': return crew(1.5, { shirt: spec.shirt === 'collar', rib: true });
    case 'turtleneck': return crew(0.5, { rib: true });
    case 'hoodie': return crew(1.2, { strings: true, kanga: true, rib: true });
    case 'scrubs': return crew(0, { vneck: skin, pocket: true });
    case 'tee': return crew(1.0, {});
    case 'polo': return (x, y, z, p) => { if (z > 0 && Math.abs(x) < 0.6 && y > h * 0.66) { p.b -= 1; return; } if (y > h - 1.6) { p.b += 0.5; return; } pattern(x, y, p); folds(x, y, z, p); };
    case 'blouse': return (x, y, z, p) => { if (z > 0 && y > h * 0.7 && Math.abs(x) < 1.5 && y < h) { p.m = accent; p.b = Math.abs(x) < 0.5 ? -1 : 0; return; } pattern(x, y, p); folds(x, y, z, p); };
    case 'dress': return (x, y, z, p) => { if (z > 0 && y > h * 0.78 && Math.abs(x) < 2.6 && y - h * 0.78 > Math.abs(x) * 0.7) { p.m = skin; return; } if (y > 2.2 && y < 3.6) { p.m = accent; p.b = -0.5; return; } pattern(x, y, p); folds(x, y, z, p); };
    case 'vest': return (x, y, z, p) => {
      const ax = Math.abs(x);
      if (ax > J.B.ch * 0.86 && y > h * 0.5) { p.m = inner; return; }
      vee(h * 0.5, 2.9, 0.5, { buttons: [h * 0.42, h * 0.27, h * 0.12] })(x, y, z, p);
    };
    case 'hivis': return (x, y, z, p) => { if (z > 0 && Math.abs(x) < 0.5) { p.b -= 1; return; } if ((y > h * 0.28 && y < h * 0.42) || (Math.abs(Math.abs(x) - 3.1) < 0.8 && y > h * 0.42)) { p.m = m('silver'); p.b = 0.5; } };
    case 'coverall': return (x, y, z, p) => { crew(1.4, { placket: true, pocket: true })(x, y, z, p); if (y > 1 && y < 2.2) p.b -= 1; };
    case 'apron': return (x, y, z, p) => { if (z > -0.5 && Math.abs(x) < 4.4 - Math.max(0, y - h * 0.6) * 0.35 && y < h * 0.86) { p.m = accent; if (Math.abs(x) < 2.4 && y < h * 0.42 && y > h * 0.2 && (y > h * 0.36 || Math.abs(x) > 1.8)) p.b -= 1; return; } if (y > h * 0.8 && Math.abs(Math.abs(x) - 2.6) < 0.6) { p.m = accent; return; } pattern(x, y, p); folds(x, y, z, p); };
    default: return crew(1.3, { placket: true });  // buttondown
  }
  void bottom;
}

export function build(R, spec, pose) {
  const J = solve(pose, spec), { B, Mc, Mp, P } = J, h = J.torso, m = n => R.m(n);
  const o = spec.outfit, skin = m('skin'), top = m('top'), L = B.limb;
  const worn = spec.worn || {}, wizard = worn.avatar === 'wizard';
  const sleeve = o === 'vest' || o === 'hivis' || o === 'apron' ? 'inner' : 'top';
  const sm = o === 'varsity' ? m('inner') : m(sleeve), shortS = SHORT.has(o) || spec.sleeves === 'short', rolled = spec.sleeves === 'rolled';
  const skirt = spec.legs === 'skirt' || spec.legs === 'longskirt' || o === 'dress';

  // ---- legs
  for (const k of ['L', 'R']) {
    const g = J.leg[k], grp = k === 'L' ? G.legL : G.legR;
    const pm = skirt ? m('tights') : m('bottom');
    const wide = skirt ? 0.8 : spec.fit === 'wide' ? 1.2 : spec.fit === 'slim' ? 0.92 : 1.04;
    const crease = skirt ? null : { paint: (x, y, z, p) => { if (y > 7 && z < 0.5) p.b -= 0.5; if (y < 1.4 && Math.abs(x) < 3) p.b -= 0.5; } };
    R.cone(g.hip, g.kn, 3.05 * L * wide, 2.55 * L * wide, pm, grp, crease);
    R.cone(g.kn, sub(g.an, [0, skirt ? 0 : 0.2, 0]), 2.5 * L * wide, (skirt ? 1.7 : 2.25) * L * wide, pm, grp, skirt ? null : { paint: (x, y, z, p) => { if (y > 6.3 && y < 7.2) p.b -= 0.5; } });
    // shoe: heel to toe, a sole under it
    const F = v => add(g.an, mv(g.M, v)), boots = spec.footwear === 'boots', sneaker = m('sole') && spec.shoes !== 'dark' && spec.shoes !== 'brown' && spec.shoes !== 'tan';
    const so = m('sole');
    const paint = (x, y, z, p) => { if (z < -1.0) { p.m = so; p.b = sneaker ? 0 : -1; } else if (sneaker && z > 0.7 && y > 2.0 && y < 3.6 && Math.abs(x) < 1.1) { p.m = m('white'); p.b = 0; } };
    R.cone(F([0, -0.35, -0.9]), F([0, -0.75, 3.3]), 1.95, 1.75, m('shoes'), grp, { sx: 1.1, side: g.M[0], paint });
    if (boots) R.cone(F([0, 0, -0.3]), F([0, 2.6, -0.3]), 2.35 * L, 2.5 * L, m('shoes'), grp);
  }

  // ---- trunk
  const paint = trunkPaint(R, spec, J), hipM = skirt && o !== 'dress' ? m('bottom') : o === 'dress' ? top : m('bottom');
  R.ell(add(P, mv(Mp, [0, 0.2, 0])), [B.hw * 1.04, 3.4, B.hw * 0.78], Mp, hipM, G.torso, { bias: 0, paint: o === 'dress' || JACKET.has(o) ? null : (x, y, z, p) => { if (y > 0.35 && !skirt) { p.m = m('leather'); if (z > 0 && Math.abs(x) < 0.2) p.m = m('gold'); } } });
  const jk = JACKET.has(o) ? 1.05 : 1;
  R.cone(J.chest([0, 1.6, 0]), J.chest([0, h - 4.6, 0.2]), B.wa * jk, B.ch * jk, top, G.torso, { side: Mc[0], sz: 0.74, paint: (x, y, z, p, H) => paint(x, y + 1.6, z, p, H) });
  // chest and shoulders: a flat round block, so the shoulders are square and not a hill
  R.cone(J.chest([-B.sw + 1.7, h - 2.9, 0]), J.chest([B.sw - 1.7, h - 2.9, 0]), 2.75, 2.75, top, G.torso, { side: [0, 1, 0], sz: 1.15, paint: (x, y, z, p, H) => paint(y - (B.sw - 1.7), h - 2.9 + x, -z, p, H) });
  if (B.belly > 0.2) R.ell(J.chest([0, 4.6, B.wa * 0.3]), [B.wa * 0.96, 4.6, B.wa * 0.62 + B.belly * 0.4], Mc, top, G.torso, { paint: (x, y, z, p, H) => paint(x * B.wa, 4.6 + y * 4.6, z * 3, p, H) });
  if (spec.bust) R.ell(J.chest([0, h * 0.6, B.ch * 0.42]), [B.ch * 0.74, 2.5, 2.6], Mc, top, G.torso, { paint: (x, y, z, p, H) => { paint(x * B.ch * 0.74, h * 0.6 + y * 2.5, 2, p, H); if (y < -0.62) p.b -= 0.5; } });

  // ---- hems, tails and skirts: open cups that swing with the stride
  const fz = (J.leg.L.an[2] + J.leg.R.an[2]) * 0.18, lag = pose.lag;
  const sway = d => [lag[0] * d * 0.12, 0, fz * d * 0.12 + lag[2] * d * 0.1];
  const cupTo = (from, drop, r0, r1, mat, opts = {}) => {
    const a = J.chest([0, from, 0]), b = add(P, add(mv(Mp, [0, drop, 0]), sway(-drop)));
    if (pose.seat) { b[1] = Math.max(b[1], pose.seat - 1.4); b[2] += Math.min(7, -drop * 0.8); }
    R.cup(b, a, r1, r0, mat, G.skirt, { side: Mc[0], sz: 0.8, open: true, ...opts });
  };
  if (skirt) {
    const long = spec.legs === 'longskirt', drop = o === 'dress' ? (long ? -13 : -8.6) : long ? -12.6 : -7.4, sm2 = o === 'dress' ? top : m('bottom');
    const pencil = spec.fit === 'slim';
    cupTo(3, drop, B.wa * 1.0, B.hw * (pencil ? 1.12 : long ? 1.45 : 1.6), sm2, { paint: (x, y, z, p) => { const a = Math.atan2(x, z) * 4; if (!pencil && Math.sin(a) < -0.62 && y < -drop * 0.8) p.b -= 1; if (y < 0.9) p.b -= 0.5; if (o === 'dress' && spec.pattern === 'dots' && Math.sin(a * 1.4) > 0.8 && Math.sin(y * 2) > 0.5) p.m = m('white'); } });
  }
  const hem = HEM[o];
  if (hem != null && !wizard) {
    const longCoat = hem < -5, cut = o === 'suit' || o === 'blazer' || o === 'coat' || o === 'trench' || o === 'parka' || o === 'cardigan' || o === 'overshirt';
    const fl = longCoat ? 1.5 : 1.17, open = o === 'trench' || o === 'parka' ? 0.35 : longCoat ? 1.0 : 0.62;
    cupTo(3.2, hem, B.wa * 1.06, Math.max(B.hw * 1.13, B.wa * 1.05) * (longCoat ? fl / 1.17 : 1), top, {
      paint: (x, y, z, p) => {
        const w = open * (longCoat ? 1.6 : 1.2) * clamp(1.25 - y / (3.2 - hem), 0, 1.3);
        if (cut && z > 0 && Math.abs(x) < w) return false;
        if (cut && z > 0 && Math.abs(x) < w + 0.8) p.b += 0.5;
        if (z < 0 && Math.abs(x) < 0.5 && y < 4) p.b -= 1;     // back vent
        if (!cut && y < 1.7) { p.b -= y > 1.0 ? 1 : 0.5; return true; }
        if (y < 0.7) p.b -= 0.5;
        if (DECO[spec.pattern]) { DECO[spec.pattern](Math.atan2(x, z) * 7, y + hem, p, R); if (spec.pattern === 'stars' && y < 1.1) { p.m = m('gold'); p.b = 0; } }
        if (longCoat && Math.abs(Math.sin(Math.atan2(x, z) * 3)) > 0.94) p.b -= 0.5;
        return true;
      },
    });
  }
  if (o === 'apron') cupTo(3.2, -6.5, B.wa * 1.08, B.hw * 1.2, m('accent'), { paint: (x, y, z) => z > 0.4 });

  // ---- arms and hands
  for (const k of ['L', 'R']) {
    const a = J.arm[k], grp = k === 'L' ? G.armL : G.armR, r = L * (JACKET.has(o) ? 1.1 : 1);
    if (shortS) {
      const mid = lerp3(a.sh, a.el, 0.72);
      R.cone(a.sh, a.el, 2.1 * L, 1.8 * L, skin, grp);
      R.cone(a.sh, mid, 2.6 * L, 2.55 * L, sm, grp, { paint: (x, y, z, p) => { if (y > len(sub(mid, a.sh)) - 0.4) p.b -= 1; } });
      R.cone(a.el, a.hd, 1.8 * L, 1.45 * L, skin, grp);
    } else {
      R.cone(a.sh, a.el, 2.6 * r, 2.2 * r, sm, grp, { paint: (x, y, z, p) => { if (o === 'hivis' && y > 5) p.b -= 0.5; if (y > 5.2 && y < 6) p.b -= 0.5; if (DECO[spec.pattern]) DECO[spec.pattern](x, y, p, R); } });
      const wr = lerp3(a.el, a.hd, rolled ? 0.32 : 0.86);
      if (rolled) R.cone(a.el, a.hd, 1.8 * L, 1.45 * L, skin, grp);
      const wl = len(sub(wr, a.el));
      R.cone(a.el, wr, 2.2 * r, (rolled ? 2.3 : 1.95) * r, sm, grp, { paint: (x, y, z, p) => {
        if (!rolled && y > wl + 0.55) { if (o === 'suit' || o === 'blazer' || o === 'coat') { p.m = m('inner'); p.b += 0.5; } else p.b -= 0.5; } else if (rolled && y > wl - 0.8) p.b += 0.5; else if (y < 0.9) p.b -= 0.5;
      } });
      if (o === 'parka' && !rolled) R.ell(wr, [2.5, 1.2, 2.5], Mc, m('leather'), grp);
    }
    const hp = lerp3(a.el, a.hd, 1.06), hg = k === 'L' ? G.handL : G.handR, dir = sub(a.hd, a.el), dl = len(dir) || 1;
    R.cone(sub(hp, mul(dir, 0.7 / dl)), add(hp, mul(dir, 0.9 / dl)), 1.6 * Math.max(0.95, L), 1.42 * Math.max(0.95, L), spec.gloves ? m('leather') : skin, grp, { lift: 0.2 });
    if (R.k > 1.5 || true) R.ell(add(hp, mv(Mc, [-a.s * 1.2, 0.3, 0.9])), [0.75, 1.1, 0.75], Mc, spec.gloves ? m('leather') : skin, grp, { lift: 0.2 }); // thumb
    J.arm[k].hand = hp; void hg;
    if (spec.watch && k === 'L') R.ell(lerp3(a.el, a.hd, 0.84), [1.9, 0.8, 1.9], Mc, m('gold'), grp);
  }

  // ---- neck, collar
  R.cone(J.chest([0, h - 1.4, 0]), J.at([0, -5.8, -0.8]), 2.5 * Math.max(0.94, L * 0.96), 2.35 * Math.max(0.94, L * 0.96), skin, G.neck, { bias: -0.5 });
  const collar = (mat, r, y0, y1, opt = {}) => R.cup(J.chest([0, h - 0.9 + y0, 0.1]), J.chest([0, h - 0.9 + y1, 0.2]), r * 1.12, r, mat, G.neck, { side: Mc[0], open: true, ...opt });
  if (o === 'turtleneck') collar(top, 3.0, 0, 2.6);
  else if (['suit', 'blazer', 'coat', 'vest', 'overshirt'].includes(o) && spec.shirt !== 'shell') { collar(m('inner'), 3.0, 0, 1.7, { paint: (x, y, z, p) => (z > 0 && Math.abs(x) < 0.5 ? (p.b -= 1, tieGap(p)) : true) }); collar(top, 3.7, -0.4, 1.0, { paint: (x, y, z) => z < 1.2 }); }
  else if (o === 'buttondown' || o === 'polo' || o === 'coverall' || o === 'apron') collar(o === 'apron' ? m('inner') : top, 3.2, -0.2, 1.4, { bias: 0.5, paint: (x, y, z) => !(z > 0 && Math.abs(x) < 0.8 - y * 0.2) });
  else if (['bomber', 'varsity', 'trench', 'parka'].includes(o)) collar(top, 3.6, -0.3, 1.8, { bias: -0.5, paint: (x, y, z) => !(z > 0 && Math.abs(x) < 1.2) });
  else if (o === 'blouse') { R.ell(J.chest([1.4, h - 1.4, 3.4]), [1.6, 1.0, 0.8], Mc, m('accent'), G.neck); R.ell(J.chest([-1.4, h - 1.4, 3.4]), [1.6, 1.0, 0.8], Mc, m('accent'), G.neck); }
  if (o === 'hoodie' || o === 'parka') R.ell(J.chest([0, h - 0.4, -2.9]), [4.6, 2.2, 2.3], Mc, o === 'parka' ? m('leather') : top, G.neck, { paint: (x, y, z, p) => { if (y > 0.4) p.b -= 1; } });
  function tieGap(p) { if (spec.tie) { p.m = m('accent'); p.b = 0; } return true; }

  drawGear(R, spec, J, pose);
  drawMedals(R, spec, J);
  drawBack(R, spec, J, pose);
  if (wizard) wizardRobe(R, spec, J, pose);

  // ---- head: skull, jaw, ears, nose
  const face = FACES[spec.face] || FACES.oval, at = J.at, Mh = J.Mh;
  R.ell(at([0, 0.7, -0.3]), [8.1 * face.w, 8.3, 8.0], Mh, skin, G.head);
  R.ell(at([0, -3.3 - face.chin * 0.5, 1.5]), [6.5 * face.jaw, 5.0 + face.chin, 6.1], Mh, skin, G.head);
  for (const s of [1, -1]) R.ell(at([s * 7.9 * face.w, -0.9, -0.5]), [1.15, 1.9, 1.5], Mh, skin, 16, { paint: (x, y, z, p) => { if (R.k > 1.5) { if (y * y + z * z < 0.42) p.b -= 1; } else p.b -= 0.5; } });
  R.ell(at([0, -1.9, 7.9]), [0.95 * face.nose, 1.1, 1.25 * face.nose], Mh, skin, G.head);
  J.face = face;
  drawHair(R, spec, J, pose);
  drawHeadwear(R, spec, J, pose);
  drawHeld(R, spec, J, pose);
  return J;
}

// Head shapes: width, jaw width, chin length, nose size.
export const FACES = {
  oval: { w: 1, jaw: 1.02, chin: 0, nose: 1 },
  round: { w: 1.05, jaw: 1.1, chin: -0.5, nose: 0.9 },
  square: { w: 1.02, jaw: 1.14, chin: 0.2, nose: 1.1 },
  long: { w: 0.95, jaw: 0.92, chin: 0.9, nose: 1.15 },
  heart: { w: 1.02, jaw: 0.84, chin: 0.2, nose: 0.85 },
  strong: { w: 1.0, jaw: 1.06, chin: 0.7, nose: 1.25 },
};
