// What people wear on top and carry: lanyards, medals, scarves, bags, backpacks, capes, tools of the trade, things in
// their hands, rides, and the wizard's robe and staff. Placed on the joints from body.js, so all of it moves with them.
import { add, sub, mul, mv, norm } from './rig.js';
import { CLOTH, SHOES, pick, GOLD, SILVER, BRONZE } from './colours.js';
import { MEDAL_ART } from './medal-art.js';

const T = 3, BACK = 10, PROP = 9, RIDE = 13, SK = 12;
const { sin, abs, atan2, PI } = Math;
const lagOf = pose => k => [pose.lag[0] * k, pose.lag[1] * k, pose.lag[2] * k];

export function drawGear(R, spec, J, pose) {
  const acc = spec.acc || [], Mc = J.Mc, h = J.torso, B = J.B, ch = J.chest, worn = spec.worn || {}, w = new Set([...(spec.gear || []), ...(worn.neck ? [worn.neck] : [])]);
  const front = Math.max(B.ch * 0.78, 3.3) + (B.belly > 1 ? 0.6 : 0);
  if (acc.includes('lanyard')) {
    const cord = R.mat('cord', pick(CLOTH, spec.lanyard || spec.accent, 'orange'), 'cloth', 2), low = [0, h * 0.42, front + 0.5];
    const sw = add(low, mul(pose.lag, 0.25));
    for (const s of [1, -1]) { R.cone(ch([s * 2.7, h - 0.7, 1.6]), ch([s * 2.3, h - 3.6, front - 0.4]), 0.48, 0.48, cord, T, { lift: 0.8 }); R.cone(ch([s * 2.3, h - 3.6, front - 0.4]), ch(sw), 0.48, 0.48, cord, T, { lift: 0.8 }); }
    R.box(ch(add(sw, [0, -1.7, 0.2])), [1.9, 2.3, 0.3], Mc, R.m('white'), T, { lift: 0.9, paint: (x, y, z, p) => { if (y > 1.5) { p.m = cord; } else if (y < 0.9 && y > -1.1 && x < 0.2 && x > -1.4) { p.m = R.m('ink'); p.b = 1; } else if (y < -1.1 && y > -1.7) p.b -= 2; } });
  }
  if (w.has('stethoscope')) {
    const k = R.mat('tube', SHOES.dark, 'shine', 3);
    const p = [[3.0, h - 0.2, -0.6], [3.2, h - 3, 3.0], [1.8, h * 0.52, front + 0.3], [1.4, h * 0.36, front + 0.3]], q = [[-3.0, h - 0.2, -0.6], [-3.2, h - 3, 3.0], [-1.6, h * 0.56, front + 0.3]];
    for (const a of [p, q]) for (let i = 0; i < a.length - 1; i++) R.cone(ch(a[i]), ch(a[i + 1]), 0.62, 0.62, k, T, { lift: 0.7 });
    R.ell(ch([1.4, h * 0.3, front + 0.5]), [1.25, 1.25, 0.6], Mc, R.m('silver'), T, { lift: 0.8 });
  }
  if (w.has('scarf') || w.has('redscarf') || w.has('collegescarf')) {
    const c = R.mat('nscarf', pick(CLOTH, w.has('redscarf') ? 'red' : w.has('collegescarf') ? 'navy' : spec.scarfColor || spec.accent, 'red'), 'cloth', 6), alt = R.mat('nscarf2', w.has('collegescarf') ? GOLD : CLOTH.cream, 'cloth', 6);
    const knit = (x, y, z, p) => { if (w.has('collegescarf') && ((y + 40) % 3.6) < 1.8) p.m = alt; if (sin(x * 3) < -0.7) p.b -= 1; };
    R.cone(ch([-2.7, h + 0.7, 0.5]), ch([2.7, h + 0.7, 0.5]), 2.3, 2.3, c, T, { side: [0, 1, 0], sz: 1.75, paint: (x, y, z, p) => { if (sin(y * 1.7 + x) < -0.7) p.b -= 1; } });
    const lg = lagOf(pose);
    R.cone(ch([1.8, h - 0.6, front - 0.2]), add(ch([2.4, h * 0.36, front + 0.7]), lg(0.6)), 1.5, 1.6, c, T, { side: Mc[0], sz: 0.5, lift: 0.4, paint: knit });
  }
  if (w.has('bowtie')) { const c = R.mat('bow', worn.neck === 'bowtie' ? CLOTH.red : pick(CLOTH, spec.accent, 'red'), 'cloth', 4); for (const s of [1, -1]) R.ell(ch([s * 2.0, h - 1.7, 4.0]), [2.0, 1.6, 0.8], Mc, c, T, { lift: 0.6, paint: (x, y, z, p) => { if (abs(y) < 0.2) p.b -= 1; } }); R.ell(ch([0, h - 1.7, 4.4]), [0.8, 1.0, 0.7], Mc, c, T, { lift: 0.8, bias: -1 }); }
  if (w.has('cravat')) { const c = R.mat('crav', CLOTH.burgundy, 'cloth', 5); R.ell(ch([0, h - 0.9, 3.4]), [2.7, 1.3, 1.1], Mc, c, T, { lift: 0.6 }); R.ell(ch([0, h - 3.2, 4.0]), [1.9, 2.5, 0.9], Mc, c, T, { lift: 0.7, paint: (x, y, z, p) => { if (sin(x * 5) < -0.6) p.b -= 1; } }); R.ell(ch([0, h - 2.2, 4.7]), [0.75, 0.75, 0.5], Mc, R.m('gold'), T, { lift: 1 }); }
  if (worn.top === 'capecoat') { const c = R.mat('capelet', CLOTH.camel, 'cloth', 5); R.cup(ch([0, h - 7.6, 0]), ch([0, h + 0.4, 0]), 11.2, 4.4, c, T, { side: Mc[0], sz: 0.74, open: true, lift: 1.4, paint: (x, y, z, p) => { if (z > 0 && abs(x) < 0.6) p.b -= 1.5; if (y < 1.1) { p.m = R.mat('capehem', CLOTH.brown, 'cloth', 5); p.b = 0; } else if (abs(sin(atan2(x, z) * 3.5)) > 0.93) p.b -= 1; } }); }
  if (w.has('pearls') || w.has('necklace')) { const c = R.m(w.has('pearls') ? 'white' : 'gold'); for (let i = -4; i <= 4; i++) R.ell(ch([i * 0.72, h - 0.8 - (16 - i * i) * 0.1, 3.1 + (16 - i * i) * 0.045]), [0.62, 0.62, 0.62], Mc, c, T, { lift: 0.8 }); }
  if (w.has('toolbelt')) { const c = R.m('leather'); R.cup(ch([0, -0.6, 0]), ch([0, 1.5, 0]), B.hw * 1.3, B.wa * 1.18, c, T, { side: Mc[0], sz: 0.82, open: true }); R.box(ch([B.hw * 1.15, -1.8, 1.6]), [1.3, 2.0, 1.7], Mc, c, SK); R.box(ch([B.hw * 1.15, 0.6, 1.6]), [0.4, 1.4, 0.5], Mc, R.m('steel'), SK); }
  if (w.has('radio')) { R.box(ch([-3.6, h - 4.2, front - 0.2]), [1.1, 1.6, 0.7], Mc, R.m('ink'), T, { lift: 0.5 }); R.cone(ch([-4.2, h - 2.6, front - 0.2]), ch([-4.2, h - 0.2, front - 0.2]), 0.4, 0.4, R.m('ink'), T, { lift: 0.5 }); }
  if (w.has('penpocket')) for (const x of [2.2, 3.4]) R.box(ch([x, h * 0.7, front - 0.1]), [0.4, 1.3, 0.4], Mc, x < 3 ? R.mat('penr', CLOTH.red, 'cloth', 2) : R.mat('penu', CLOTH.royal, 'cloth', 2), T, { lift: 0.6 });
  if (w.has('brooch')) R.ell(ch([3.2, h - 3.8, front - 0.4]), [1.2, 1.2, 0.6], Mc, R.m('gold'), T, { lift: 0.8 });
  if (w.has('hoops') || acc.includes('earrings')) for (const s of [1, -1]) R.ell(J.at([s * 8.3 * (J.face ? J.face.w : 1), -3.9, -0.2]), w.has('hoops') ? [0.6, 1.5, 1.3] : [0.75, 1.0, 0.75], J.Mh, R.m('gold'), 1, { lift: 0.4 });
  // bags
  const bag = worn.back === 'satchel' ? 'satchel' : worn.bag || spec.bag;
  if (bag === 'messenger' || bag === 'tote' || bag === 'satchel') {
    const c = R.mat('bag', bag === 'tote' ? CLOTH.cream : bag === 'satchel' ? SHOES.brown : pick(CLOTH, spec.bagColor, 'olive'), 'cloth', 5), st = R.mat('strap', SHOES.brown, 'cloth', 4), lg = lagOf(pose);
    const at = add(add(J.P, mv(J.Mp, [-B.hw * 1.45, 0.6, -1.4])), lg(0.35));
    if (bag === 'tote') { R.cone(J.arm.R.sh, add(at, [0, 3, 0]), 0.6, 0.6, c, PROP); } else {
      R.cone(ch([4.2, h - 0.4, 0.4]), ch([0.6, h * 0.55, front + 0.2]), 0.72, 0.72, st, T, { lift: 0.5 }); R.cone(ch([0.6, h * 0.55, front + 0.2]), add(at, [0.6, 2.6, 1.0]), 0.72, 0.72, st, T, { lift: 0.5 });
      R.cone(ch([4.2, h - 0.4, -0.6]), ch([0.6, h * 0.55, -front]), 0.72, 0.72, st, T, { lift: -0.2 }); R.cone(ch([0.6, h * 0.55, -front]), add(at, [0.6, 2.6, -1]), 0.72, 0.72, st, T);
    }
    R.box(at, [1.7, 3.6, 4.3], J.Mp, c, PROP, { paint: (x, y, z, p) => { if (bag !== 'tote') { if (y > 0.2) p.b += 0.5; if (abs(y - 0.1) < 0.45) p.b -= 1.5; if (abs(z) < 0.7 && y < 0.6 && y > -0.9) { p.m = R.m('gold'); p.b = 0; } } else if (abs(y) < 1.4 && abs(z) < 1.8) { p.m = R.m('scarf'); p.b = 0; } } });
  }
}

// Up to three medals on the heart side: a ribbon and a disc, so they catch the eye from across a square.
export function drawMedals(R, spec, J) {
  const ids = (spec.worn && spec.worn.medals) || []; if (!ids.length) return;
  const h = J.torso, z = Math.max(J.B.ch * 0.70, 3.2), Mc = J.Mc, n = Math.min(3, ids.length);
  const xs = n === 1 ? [3.2] : n === 2 ? [2.2, 4.6] : [0.9, 3.3, 5.6], rr = n === 3 ? 1.22 : 1.55;
  for (let i = 0; i < n; i++) {
    const a = MEDAL_ART[ids[i]]; if (!a) continue;
    const rb = R.mat('rib' + i, pick(CLOTH, a.ribbon[0], 'red'), 'cloth', 3), r2 = R.mat('ribb' + i, pick(CLOTH, a.ribbon[1], 'white'), 'cloth', 3), me = R.mat('disc' + i, a.metal === 'gold' ? GOLD : a.metal === 'silver' ? SILVER : BRONZE, 'shine', 3);
    const x = xs[i], zz = z * Math.sqrt(Math.max(0.2, 1 - (x / 7.6) ** 2)) + 0.9;
    R.box(J.chest([x, h - 3.6, zz]), [n === 3 ? 0.85 : 1.0, 1.35, 0.3], Mc, rb, T, { lift: 1.0, paint: (u, v, w, p) => { if (abs(u) < 0.36) p.m = r2; p.b = 0.5; } });
    R.ell(J.chest([x, h - 6.2, zz + 0.2]), [rr, rr, 0.6], Mc, me, T, { lift: 1.2, paint: (u, v, w, p) => { if (R.k > 1.5) { const q = u * u + v * v; if (q > 0.62) p.b -= 1; else if (a.star && abs(atan2(u, v)) % (2 * PI / 5) < 0.5 && q < 0.4) p.b += 1; } } });
  }
}

export function drawBack(R, spec, J, pose) {
  const worn = spec.worn || {}, id = worn.back || spec.back, ch = J.chest, h = J.torso, Mc = J.Mc, lg = lagOf(pose);
  if (id === 'backpack' || id === 'pack' || id === 'courier') {
    const c = R.mat('pack', pick(CLOTH, id === 'backpack' ? 'forest' : id === 'courier' ? 'orange' : spec.bagColor || 'slateblue', 'forest'), 'cloth', 5), st = R.mat('packs', SHOES.brown, 'cloth', 4), g = R.m('gold');
    const o = lg(0.3), big = id === 'courier' ? 2.15 : 1.6, up = id === 'courier' ? 4.6 : 0.8;
    R.cone(add(ch([0, h * 0.22, -6.4]), o), add(ch([0, h - 1.8 + up, -5.8]), o), 4.9 * big, 4.5 * big, c, BACK, { side: Mc[0], sz: 0.72 / big * 1.15, paint: (x, y, z, p) => { if (id === 'courier') { if (y > 3.4 && y < 5.6) { p.m = R.m('silver'); p.b = 0; } return; } if (abs(y - h * 0.5) < 0.5) { p.m = st; } if (z < -1 && y > h * 0.5) p.b += 0.5; if (z < 0 && abs(x) < 0.8 && abs(y - h * 0.5) < 1.2) { p.m = g; p.b = 0; } } });
    if (id !== 'courier') { R.cone(add(ch([0, h * 0.2, -9.0]), o), add(ch([0, h * 0.4, -8.8]), o), 3.1, 2.8, c, BACK, { side: Mc[0], sz: 0.6, bias: 0.5 }); R.cone(add(ch([-8.6, h + 1.9, -5.4]), o), add(ch([8.6, h + 1.9, -5.4]), o), 2.2, 2.2, R.mat('roll', CLOTH.camel, 'cloth', 5), BACK); }
    for (const s of [1, -1]) { R.cone(ch([s * 4.0, h - 0.4, -2]), ch([s * 4.3, h - 2.6, 3.2]), 1.0, 1.0, st, T, { lift: 0.5 }); R.cone(ch([s * 4.3, h - 2.6, 3.2]), ch([s * 4.9, h * 0.42, 2.6]), 1.0, 0.9, st, T, { lift: 0.5 }); }
  }
  if (id === 'cratepack') { // three crates, the smallest on top: big work, cut into slices
    const st = R.mat('packs', SHOES.brown, 'cloth', 4), g = R.m('gold'), o = lg(0.3);
    [[6.6, 3.3, 'rust', 0.9], [5.2, 2.8, 'mustard', 7.0], [3.7, 2.3, 'sky', 12.1]].forEach(([w, t, c, y], i) => R.box(add(ch([i === 1 ? 0.7 : i === 2 ? -0.6 : 0, y + t * 0.3, -7.0]), mul(o, 1 + i * 0.6)), [w, t, 3.4], Mc, R.mat('crate' + i, CLOTH[c], 'cloth', 5), BACK, { paint: (x, v, z, p) => { if (abs(v) > t - 0.7 || abs(x) > w - 0.7) p.b += 0.5; else if (abs(v) < 0.4) p.b -= 1; if (z < 0 && abs(x) < 0.8 && abs(v) < 0.8) { p.m = g; p.b = 0; } } }));
    for (const s of [1, -1]) { R.cone(ch([s * 4.0, h - 0.4, -2]), ch([s * 4.3, h - 2.6, 3.2]), 1.0, 1.0, st, T, { lift: 0.5 }); R.cone(ch([s * 4.3, h - 2.6, 3.2]), ch([s * 4.9, h * 0.42, 2.6]), 1.0, 0.9, st, T, { lift: 0.5 }); }
  }
  if (id === 'banner') { // a small standard: a white tick on green, flying behind
    const f = R.mat('flag', CLOTH.green, 'cloth', 5), w = R.m('white'), a = ch([-5.6, h * 0.1, -5.0]), b = add(ch([-7.4, h + 18.5, -6.2]), lg(0.4));
    R.cone(a, b, 0.75, 0.65, R.m('leather'), BACK); R.ell(b, [1.2, 1.2, 1.2], Mc, R.m('gold'), BACK);
    const top = add(b, mv(Mc, [-5.6, -5.0, 0])), sway = lg(0.7);
    R.box(add(top, sway), [5.2, 4.4, 0.5], Mc, f, BACK, { paint: (x, y, z, p) => { const d = x > 0.6 ? abs(y + 1.1 - (0.6 - x) * -0.9) : abs(y + 1.1 + (x - 0.6) * 1.1); if (abs(x) < 3.4 && d < 0.95 && y < 3) { p.m = w; p.b = 0.5; } else if (abs(y) > 3.6) { p.m = R.m('gold'); p.b = 0; } } });
    R.cone(ch([4.4, h - 0.6, 1.4]), ch([-3.6, h * 0.34, 3.6]), 0.9, 0.9, R.m('leather'), T, { lift: 0.5 });
  }
  if (id === 'cape') {
    const c = R.mat('cape', CLOTH.red, 'cloth', 5), g = R.m('gold');
    // panels of cloth from the shoulders down: each row hangs a little further behind the last, so it streams
    const rows = 5, cols = 7, pt = (i, j) => {
      const v = j / rows, u = (i / (cols - 1)) * 2 - 1, w = 8.2 + v * 4.2, back = -5.4 - v * 1.6;
      const wave = sin(v * 5 - pose.lag[0] * 2 + u * 2.4) * v * (0.5 + abs(pose.lag[2]) * 0.35);
      return add(ch([u * w, h - 0.8 - v * 20 + (abs(pose.lag[2]) * v * v * 1.6), back + abs(u) * 2.8 * (1 - v * 0.5)]), add(lg(v * 2.1), [0, 0, wave]));
    };
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) R.cone(pt(i, j), pt(i, j + 1), 2.1, 2.1, c, BACK, { side: Mc[0], sz: 0.42, bias: (i % 2) && j > 0 ? -0.5 : 0 });
    R.cone(ch([-4.8, h - 0.7, 0]), ch([4.8, h - 0.7, 0]), 2.4, 2.4, c, BACK, { side: [0, 1, 0], sz: 1.5, lift: 0.3, paint: (x, y, z) => x > -0.6 });
    R.ell(ch([0, h - 1.4, 4.0]), [1.2, 1.2, 0.6], Mc, g, T, { lift: 1 });
  }
  if (id === 'wings' || id === 'jetpack') {
    const s0 = R.m('steel'), k = R.mat('jet', CLOTH.red, 'shine', 5);
    for (const s of [1, -1]) { const x = s * 8.2; R.cone(ch([x, h * 0.2, -5.4]), ch([x, h + 1.6, -5.4]), 2.9, 2.9, s0, BACK); R.ell(ch([x, h + 3.4, -5.4]), [2.8, 3.4, 2.8], Mc, k, BACK); R.cup(ch([x, h * -0.06, -5.4]), ch([x, h * 0.12, -5.4]), 2.9, 2.0, R.m('ink'), BACK); R.cone(ch([s * 10.4, h * 0.25, -5.4]), ch([s * 13.2, h * -0.02, -5.4]), 1.4, 0.9, k, BACK); R.cone(ch([s * 4.4, h - 0.6, 1.5]), ch([s * 4.7, h * 0.45, 3.2]), 0.9, 0.9, R.m('ink'), T, { lift: 0.5 }); }
    R.cone(ch([-6, h * 0.55, -5.2]), ch([6, h * 0.55, -5.2]), 2.4, 2.4, s0, BACK);
  }
}

// Things in the hands. pose.prop comes from the movement (a paper to hand over); spec.hold is what they always carry.
export function drawHeld(R, spec, J, pose) {
  const L = J.arm.L.hand, Rr = J.arm.R.hand, Mc = J.Mc, w = R.m('white'), prop = pose.prop, worn = spec.worn || {};
  if (prop === 'paper') { const c = mul(add(L, Rr), 0.5); R.box(add(c, mv(Mc, [0, 1.6, 1.4])), [3.6, 0.35, 2.7], Mc, w, PROP, { paint: (x, y, z, p) => { if (abs(z % 1.4) < 0.35 && abs(x) < 2.8) p.b -= 1; } }); }
  if (prop === 'clipboard') { const c = add(L, mv(Mc, [-1.8, 1.4, 1.0])), M = [Mc[0], norm(add(Mc[1], mul(Mc[2], 0.6))), norm(sub(Mc[2], mul(Mc[1], 0.6)))]; R.box(c, [2.9, 3.6, 0.4], M, R.m('leather'), PROP, { paint: (x, y, z, p) => { if (abs(x) < 2.3 && y < 2.4 && y > -3) { p.m = w; if (((y + 40) % 1.5) < 0.5 && abs(x) < 1.7) p.b -= 1; else p.b = 0.5; } } }); R.cone(Rr, add(Rr, mv(Mc, [0.8, 2.6, -0.4])), 0.4, 0.4, R.m('ink'), PROP); }
  if (prop === 'food') { const c = add(Rr, mv(Mc, [1.0, 0.9, 1.0])); R.box(c, [1.9, 1.0, 1.5], Mc, R.mat('bread', ['#5c3830', '#b37548', '#e0aa66', '#f7dca0'], 'cloth', 5), PROP, { paint: (x, y, z, p) => { if (abs(y) < 0.4) p.m = R.mat('salad', CLOTH.green, 'cloth', 4); } }); }
  if (prop === 'rod') { const a = add(Rr, mv(Mc, [0, -1.6, -1.6])), b = add(Rr, mv(Mc, [0, 9.5, 11.5])), t = add(Rr, mv(Mc, [0, 15.5, 16.5])); R.cone(a, b, 0.75, 0.5, R.m('leather'), PROP, { lift: 0.5 }); R.cone(b, t, 0.5, 0.4, R.m('leather'), PROP, { lift: 0.5 }); R.ell(add(Rr, mv(Mc, [0, -0.6, 1.0])), [0.7, 1.1, 1.1], Mc, R.m('steel'), PROP, { lift: 0.8 }); }
  if (prop === 'phone') { R.box(add(Rr, mv(Mc, [0.8, 1.2, 0.8])), [1.1, 1.9, 0.4], Mc, R.m('ink'), PROP, { paint: (x, y, z, p, H) => { if (H.face === 5) { p.m = R.mat('screen', CLOTH.sky, 'glow', 2); } } }); }
  const hold = prop ? null : worn.hand || spec.hold;
  if (hold && !(pose.pYaw > 30)) {
    if (hold === 'cup' || hold === 'mug') { const c = add(Rr, mv(Mc, [0, 0.6, 1.0])); R.cup(c, add(c, [0, 4.4, 0]), 1.6, 2.1, w, PROP, { paint: (x, y, z, p, H) => { if (H.cap === 1) { p.m = R.m('leather'); p.b = 0; } else if (y > 0.9 && y < 2.6) { p.m = R.m('leather'); p.b = 0; } } }); }
    if (hold === 'briefcase') { const c = add(Rr, [0, -3.6, 0]); R.box(c, [1.3, 2.7, 4.2], J.Mp, R.m('leather'), PROP, { paint: (x, y, z, p) => { if (abs(y - 0.9) < 0.35) p.b -= 1; if (abs(abs(z) - 2) < 0.5 && y > 0.4 && y < 1.6) { p.m = R.m('gold'); } } }); R.box(add(c, [0, 3.1, 0]), [0.5, 0.5, 1.4], J.Mp, R.m('ink'), PROP); }
    if (hold === 'tablet') { const c = add(L, mv(Mc, [-1.4, 0.6, 1.2])); R.box(c, [2.5, 3.2, 0.5], Mc, R.m('ink'), PROP, { paint: (x, y, z, p, H) => { if (H.face === 4 && abs(x) < 2 && abs(y) < 2.6) { p.m = R.mat('screen', CLOTH.sky, 'glow', 2); } } }); }
    if (hold === 'folder' || hold === 'binder') { const c = add(L, mv(Mc, [-1.0, 1.0, 0.6])); R.box(c, [2.7, 3.6, hold === 'binder' ? 1.1 : 0.6], Mc, R.mat('fold', pick(CLOTH, spec.holdColor || 'mustard', 'mustard'), 'cloth', 5), PROP, { paint: (x, y, z, p, H) => { if (H.face === 4 && y > 0.4 && y < 1.8 && abs(x) < 1.5) { p.m = w; } else if (H.face === 2) { p.m = w; } } }); }
    if (hold === 'magnifier') { const a = add(Rr, mv(Mc, [0, -0.6, 0.6])), c = add(Rr, mv(Mc, [-0.6, 5.4, 1.8])); R.cone(a, add(Rr, mv(Mc, [-0.3, 2.4, 1.2])), 0.85, 0.7, R.m('leather'), PROP); R.ell(c, [3.6, 3.6, 0.8], Mc, R.m('gold'), PROP, { lift: 0.8, paint: (x, y, z, p) => { const q = x * x + y * y; if (q < 0.52) { p.m = R.mat('lensg', CLOTH.sky, 'glow', 3); p.b = x < -0.05 && y > 0.1 ? 1 : 0; } } }); }
    if (hold === 'notebook') { const c = add(L, mv(Mc, [-1.8, 1.4, 1.2])), M = [Mc[0], norm(add(Mc[1], mul(Mc[2], 0.6))), norm(sub(Mc[2], mul(Mc[1], 0.6)))]; R.box(c, [4.2, 3.0, 0.5], M, R.mat('nbk', CLOTH.red, 'cloth', 5), PROP, { paint: (x, y, z, p) => { if (abs(x) < 3.6 && abs(y) < 2.4) { p.m = w; p.b = 0.5; if (abs(x) < 0.4) p.b = -1; else if (((y + 40) % 1.5) < 0.5 && abs(x) > 0.9 && abs(x) < 3.1) p.b = -1; } } }); R.cone(add(Rr, mv(Mc, [0, -0.6, 0.4])), add(Rr, mv(Mc, [0.8, 3.0, 1.2])), 0.5, 0.5, R.mat('pencil', CLOTH.mustard, 'cloth', 3), PROP); }
    if (hold === 'checklist') { const c = add(L, mv(Mc, [-1.6, 1.2, 1.0])), gr = R.mat('tickg', CLOTH.green, 'cloth', 3); R.box(c, [3.2, 4.2, 0.5], Mc, R.m('leather'), PROP, { paint: (x, y, z, p) => { if (abs(x) < 2.6 && y < 3 && y > -3.6) { p.m = w; p.b = 0.5; const r = ((y + 40.4) % 2.2); if (r < 1.1) { if (x < -1) p.m = gr; else if (x > -0.4 && x < 2.1 && r < 0.6) p.b = -1; } } else if (y > 3 && abs(x) < 1.3) { p.m = R.m('silver'); } } }); }
    if (hold === 'cane') { R.cone(add(Rr, [0, 0.4, 0]), [Rr[0] - 0.4, 0.4, Rr[2] + 1.4], 0.65, 0.55, R.m('leather'), PROP); R.cone(add(Rr, [0, 0.6, -1]), add(Rr, [0, 0.6, 1.2]), 0.8, 0.8, R.m('leather'), PROP); }
    if (hold === 'wrench') { const c = add(Rr, [0, -1, 0]); R.cone(c, add(c, mv(Mc, [0, -4.4, 1.0])), 0.65, 0.65, R.m('steel'), PROP); R.ell(add(c, mv(Mc, [0, -5, 1.2])), [0.8, 1.4, 1.4], Mc, R.m('steel'), PROP); }
    if (hold === 'trophy') { const c = add(L, mv(Mc, [-1, 1, 1])); const g = R.m('gold'), hi = add(c, [0, 1.6, 0]); R.cup(add(c, [0, -1.6, 0]), add(c, [0, -0.6, 0]), 2.0, 1.4, R.m('leather'), PROP); R.cone(add(c, [0, -0.6, 0]), hi, 0.7, 0.7, g, PROP); R.cup(hi, add(hi, [0, 4.4, 0]), 1.5, 3.0, g, PROP); for (const s of [1, -1]) R.ell(add(hi, mv(Mc, [s * 3.2, 2.7, 0])), [1.1, 1.5, 0.5], Mc, g, PROP); }
    if (hold === 'rolls') { const c = add(L, mv(Mc, [-0.6, 1.4, 0.4])); for (const [x, y] of [[0, 0], [1.4, 0.8], [-1, 1.2]]) R.cone(add(c, mv(Mc, [x, y - 2.6, x * 0.4])), add(c, mv(Mc, [x + 1.4, y + 5.4, x * 0.4 - 0.6])), 0.95, 0.95, R.mat('roll' + x, x ? CLOTH.sky : CLOTH.white, 'cloth', 4), PROP); }
    if (hold === 'umbrella') { R.cone(Rr, [Rr[0], 1.2, Rr[2] + 1], 0.9, 0.4, R.mat('umb', CLOTH.navy, 'cloth', 4), PROP); }
    if (hold === 'keys') { R.ell(add(Rr, [0, -1.6, 0.4]), [0.5, 1.4, 1.3], J.Mp, R.m('gold'), PROP); }
    if (hold === 'lantern') { const c = add(Rr, [0, -3.6, 0.4]); R.box(add(c, [0, 2.6, 0]), [0.3, 1, 0.3], J.Mp, R.m('ink'), PROP); R.cup(add(c, [0, -2.4, 0]), add(c, [0, 2, 0]), 2.5, 2, R.mat('lampl', CLOTH.hivis, 'glow', 4), PROP, { paint: (x, y, z, p, H) => { if (y < 0.6 || y > 3 || H.cap) { p.m = R.m('ink'); p.b = 0; } } }); }
  }
  if (worn.avatar === 'wizard') {
    const w1 = R.m('leather'), top = add(Rr, [0, 15, 1.6]), foot = [Rr[0] - 0.4, 0.2, Rr[2] + 0.8];
    R.cone(foot, top, 0.85, 0.95, w1, PROP); for (const s of [1, -1]) R.cone(top, add(top, [s * 2.2, 2.6, 0]), 0.8, 0.5, w1, PROP);
    R.ell(add(top, [0, 2.6, 0]), [1.9, 2.1, 1.9], J.Mp, R.mat('orb', CLOTH.mint, 'glow', 4), PROP);
  }
}

export function wizardRobe(R, spec, J, pose) {
  const c = R.mat('wiz', CLOTH.plum, 'cloth', 7), g = R.m('gold'), lg = lagOf(pose), ch = J.chest, B = J.B;
  const hemY = Math.max(1.0, pose.seat ? 5 : 1.0), a = [J.P[0] + lg(0.5)[0], hemY, J.P[2] + lg(0.5)[2] + (J.leg.L.an[2] + J.leg.R.an[2]) * 0.16];
  R.cup(a, ch([0, 3.4, 0]), 9.2, B.wa * 1.1, c, SK, { side: J.Mc[0], sz: 0.84, open: true, paint: (x, y, z, p) => { if (y < 1.3) { p.m = g; p.b = 0; return; } const s = sin(atan2(x, z) * 5); if (s < -0.72) p.b -= 1; if (z > 0 && abs(x) < 0.5) p.b -= 1; } });
  R.cone(ch([0, 2, 0]), ch([0, J.torso - 3.6, 0]), B.wa * 1.08, B.ch * 1.08, c, SK, { side: J.Mc[0], sz: 0.76, paint: (x, y, z, p) => { if (y < 2.4 && y > 0.8) { p.m = g; p.b = 0; } else if (sin(x * 1.7 + y * 2.2) > 0.95) { p.m = g; } } });
}

// ------------------------------------------------------------------- rides ---
// Drawn under the feet in figure space; the caller lifts the figure. t is 0..1 over the loop, moving or standing.
export const RIDES = { skateboard: 4.6, hoverboard: 6.4, scooter: 3.6 };
export function drawRide(R, id, t, moving) {
  const M = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], a = t * 2 * PI;
  if (id === 'skateboard') {
    const d = R.mat('deck', CLOTH.red, 'cloth', 6), k = R.m('ink'), w = R.m('white');
    R.box([0, 3.6, 0], [3.0, 0.7, 7.6], M, d, RIDE, { paint: (x, y, z, p, H) => { if (H.face === 2) { p.m = k; p.b = abs(abs(z) - 5) < 0.8 ? 1 : 0; } } });
    for (const s of [1, -1]) {
      R.cone([-2.4, 3.8, s * 7.4], [2.4, 3.8, s * 7.4], 0.9, 0.9, d, RIDE); R.cone([-2.1, 4.4, s * 9.4], [2.1, 4.4, s * 9.4], 0.8, 0.8, d, RIDE); R.box([0, 4.2, s * 8.4], [2.7, 0.6, 1.3], M, d, RIDE);
      R.box([0, 2.4, s * 5], [2.4, 0.5, 0.6], M, R.m('steel'), RIDE);
      for (const q of [1, -1]) R.ell([q * 2.8, 1.4, s * 5], [0.9, 1.45, 1.45], M, w, RIDE, { paint: (x, y, z, p) => { if (moving && sin(atan2(y, z) * 2 + a * 2) > 0.3) p.b -= 1; } });
    }
  } else if (id === 'scooter') {
    const d = R.mat('sdeck', CLOTH.mint, 'shine', 6), s = R.m('steel'), k = R.m('ink'), g = R.m('gold');
    R.box([0, 2.7, -0.6], [2.3, 0.6, 6.6], M, d, RIDE, { paint: (x, y, z, p, H) => { if (H.face === 2 && abs(x) < 1.7) { p.m = k; p.b = abs(z) < 3.6 && abs(x) < 0.5 ? 1 : 0; } } });
    R.cone([0, 2.4, 7.0], [0, 24.5, 5.4], 0.85, 0.75, s, RIDE); R.cone([-4.6, 24.6, 5.2], [4.6, 24.6, 5.2], 0.8, 0.8, k, RIDE); for (const q of [1, -1]) R.ell([q * 4.9, 24.6, 5.2], [1.0, 1.0, 1.0], M, R.mat('grip', CLOTH.orange, 'cloth', 5), RIDE);
    R.ell([0, 21.6, 6.6], [1.4, 1.4, 1.1], M, R.mat('lamps', CLOTH.hivis, 'glow', 5), RIDE);
    for (const z of [7.6, -7.4]) R.ell([0, 1.9, z], [0.9, 2.0, 2.0], M, k, RIDE, { paint: (x, y, w, p) => { const q = y * y + w * w; if (q < 0.3) { p.m = g; p.b = 0; } else if (moving && sin(atan2(y, w) * 2 + a * 2) > 0.5) p.b += 1; } });
  } else if (id === 'hoverboard') {
    const c = R.mat('hov', CLOTH.teal, 'shine', 6), l = R.mat('hovl', CLOTH.mint, 'glow', 6), y = 5.0 + 0.5 * sin(a);
    R.cone([0, y, -7.4], [0, y, 7.4], 3.4, 3.4, c, RIDE, { sz: 0.36, side: [1, 0, 0], paint: (x, v, z, p) => { if (abs(x) > 2.6) { p.m = l; } else if (z > 0 && abs(abs(v - 7.4) - 5.6) < 0.7) { p.m = R.m('gold'); } } });
    for (const s of [1, -1]) R.ell([0, y - 1.3, s * 4.8], [2.3, 0.8 + 0.3 * sin(a * 2), 2.3], M, l, RIDE);
    R.glow = { x: 0, y: 0.6, r: 6.5, rgb: [143, 220, 195] };
  }
}
