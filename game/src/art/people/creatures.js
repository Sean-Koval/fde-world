// The two avatars that are not people: a chicken and a robot. Same renderer, same movements, their own bodies.
import { add, sub, mv, mm, euler, rotY, rotX, rad, ik } from './rig.js';
import { CLOTH, STEEL, SHOES } from './colours.js';

const { sin, cos, abs, PI } = Math;
export function drawCreature(R, id, spec, anim, frame, pose) { (id === 'chicken' ? chicken : robot)(R, spec, anim, frame, pose); }

function chicken(R, spec, anim, frame, p) {
  const w = R.mat('feather', ['#8a7466', '#cdc3b4', '#f4efe4', '#fffdf8'], 'cloth', 5), c = R.mat('comb', CLOTH.red, 'cloth', 6), y = R.mat('beak', ['#7a3a20', '#d07c2c', '#f5b13c', '#fde08a'], 'shine', 4), k = R.mat('eye', SHOES.dark, 'shine', 9), wing = R.mat('wing', ['#6e5c55', '#a89a88', '#dcd2c2', '#f3ecdf'], 'cloth', 5);
  const go = anim === 'walk' || anim === 'run', a = go ? frame / 8 * 2 * PI : 0, stand = { bob: go ? 0.8 * cos(2 * a) : (p.breath || 0) * 0.5 };
  const up = Math.max(0, p.py > 1 ? p.py : 0), flap = go ? 0.35 + 0.35 * sin(2 * a) : p.py > 1 ? 1.5 : p.face === 'delight' ? 1 : 0;
  const B = [0, 13 + stand.bob + up, -1], M = euler(3 * sin(a), 6 + (p.lean || 0) * 0.4, 3 * sin(a));
  const at = q => add(B, mv(M, q));
  // legs
  for (const [f, s] of [[p.fL, 1], [p.fR, -1]]) {
    const hip = at([s * 2.6, -4.6, 0.4]), an = [s * 2.8, f[1] * 0.8 + 0.8 + up, f[2] * 0.62], [kn] = ik(hip, an, 4.4, 4.4, [0, 0, -1]);
    R.cone(hip, kn, 1.3, 0.8, y, s > 0 ? 6 : 7); R.cone(kn, an, 0.75, 0.75, y, s > 0 ? 6 : 7);
    for (const t of [-0.6, 0, 0.6]) R.cone(an, add(an, [sin(t) * 3, -0.3, cos(t) * 3]), 0.65, 0.45, y, s > 0 ? 6 : 7);
    R.cone(an, add(an, [0, -0.2, -1.6]), 0.6, 0.4, y, s > 0 ? 6 : 7);
  }
  R.ell(at([0, 0.4, 0.6]), [7.0, 6.8, 8.0], M, w, 3, { paint: (x, v, z, o) => { if (sin(v * 11 + sin(x * 9) * 1.6) < -0.82 && z > -0.4) o.b -= 0.5; } });
  // tail feathers
  for (const [x, h, z] of [[0, 7.6, -9], [1.6, 6.2, -9.6], [-1.6, 6.2, -9.6], [0, 4, -10]]) R.cone(at([x * 0.6, 2.4, -5.6]), at([x, h, z]), 2.4, 0.9, z < -9.5 ? wing : w, 10);
  // wings
  for (const s of [1, -1]) { const lift = flap * 5; R.cone(at([s * 6.0, 2.2, 1.4]), at([s * (6.6 + lift * 0.8), -1.6 + lift * 1.3, -4.4]), 3.4, 1.5, wing, s > 0 ? 4 : 5, { sx: 0.5, side: [1, 0, 0], paint: (x, v, z, o) => { if (((v + 40) % 2.2) < 0.7) o.b -= 1; } }); }
  // head: it holds still, then snaps forward, the way hens walk
  const jab = go ? (sin(2 * a) > 0 ? 1.4 : -0.6) : 0, Mh = mm(rotY(rad((p.hYaw || 0) * 1.4)), rotX(rad((p.hPitch || 0) * 1.6)));
  const H = add(B, [0, 11.8 - (p.hPitch > 10 ? 2.4 : 0), 4.4 + jab]), hd = q => add(H, mv(Mh, q));
  R.cone(at([0, 4, 3.4]), hd([0, -1.2, -0.6]), 4.8, 3.5, w, 1); R.ell(H, [4.4, 4.8, 4.5], Mh, w, 1);
  R.cone(hd([0, -0.5, 3.8]), hd([0, -1.2, 7.4]), 1.5, 0.4, y, 9, { sx: 1.1 });
  for (const [h, z, r] of [[5.0, 2.4, 1.4], [5.9, 0.4, 1.8], [5.2, -1.8, 1.5]]) R.ell(hd([0, h, z]), [0.95, r + 0.3, r], Mh, c, 2);
  for (const s of [1, -1]) { R.ell(hd([s * 0.8, -3.4, 3.6]), [0.8, 1.5, 0.9], Mh, c, 2); if (p.blink < 0.5) { R.ell(hd([s * 3.2, 0.8, 2.6]), [0.9, 1.25, 1.1], Mh, k, 8, { lift: 0.4 }); } }
}

function robot(R, spec, anim, frame, p) {
  const st = R.mat('hull', ['#3b3d52', '#8790a8', '#c3cad8', '#f2f5fa'], 'shine', 5), dk = R.mat('joint', STEEL, 'shine', 5), t = R.mat('trim', CLOTH[spec.top] || CLOTH.teal, 'shine', 5), gl = R.mat('visorg', ['#0f3237', '#2fae9c', '#7ff0d8', '#d8fff4'], 'glow', 3), bk = R.mat('visor', ['#0f0c16', '#1b1726', '#2a2638', '#4b475c'], 'shine', 4), red = R.mat('bulb', CLOTH.red, 'glow', 4), go = R.m('gold');
  const P = [p.px, (p.seat ? p.seat + 1 : 14) + p.py * 1.0, p.pz], Mc = mm(euler(p.pYaw, 0, p.pRoll), euler(p.yaw * 0.7, p.lean, p.roll)), at = q => add(P, mv(Mc, q));
  for (const [f, s] of [[p.fL, 1], [p.fR, -1]]) {
    const hip = add(P, [s * 3.4, -0.6, 0]), an = [s * (3.4 + f[0]), f[1] + 2, f[2] - 0.4], [kn, e] = ik(hip, an, 6.4, 6.2, p.seat ? [0, 1, 0.6] : [0, 0, 1]);
    R.cone(hip, kn, 1.6, 1.5, dk, s > 0 ? 6 : 7); R.cone(kn, e, 2.3, 2.6, st, s > 0 ? 6 : 7); R.ell(kn, [2.0, 2.0, 2.0], Mc, t, s > 0 ? 6 : 7);
    R.box(add(e, [0, -0.8, 1.2]), [2.5, 1.4, 3.6], rotX(rad(-f[3])), dk, s > 0 ? 6 : 7);
  }
  R.box(at([0, 6.8, 0]), [6.6, 6.6, 4.2], Mc, st, 3, { paint: (x, y, z, o, H) => {
    if (abs(x) > 5.9 || abs(y) > 5.9) o.b += 0.5;
    if (H.face === 4) { if (abs(x) < 4 && y > -1.4 && y < 3.4) { o.m = bk; o.b = 0; if (y > 0.2 && y < 2 && ((x + 40) % 2.6) < 1.4) { o.m = [red, go, gl][Math.floor((x + 5) / 2.6 + frame) % 3] || gl; } } else if (y < -2.6 && y > -5 && ((x + 40) % 2) < 0.9) o.b -= 1; }
    if (H.face === 5 && abs(x) < 4 && abs(y) < 4 && ((y + 40) % 2.4) < 1) o.b -= 1.5;
  } });
  R.box(at([0, 0, 0]), [4.6, 1.2, 3.2], Mc, dk, 3);
  for (const [a, el, s] of [[p.aL, p.eL, 1], [p.aR, p.eR, -1]]) {
    const sh = at([s * 8.0, 11, 0]), h = add(sh, mv(Mc, [s * a[0], a[1] * 0.92, a[2]])), [kn, e] = ik(sh, h, 6, 6, mv(Mc, [s * el[0], el[1], el[2]])), g = s > 0 ? 4 : 5;
    R.ell(sh, [2.3, 2.3, 2.3], Mc, t, g); R.cone(sh, kn, 1.3, 1.3, dk, g); R.cone(kn, e, 1.9, 2.2, st, g);
    const d = sub(e, kn), l = Math.hypot(...d) || 1; for (const q of [1, -1]) R.cone(e, add(e, add([d[0] / l * 2.2, d[1] / l * 2.2, d[2] / l * 2.2], mv(Mc, [q * 1.1, 0, 0]))), 0.8, 0.6, dk, g);
  }
  const Mh = mm(rotY(rad(p.pYaw + p.yaw * 0.7)), euler(p.hYaw, p.hPitch, p.hRoll)), H = add(at([0, 14.4, 0]), mv(Mh, [0, 6.6, 0])), hd = q => add(H, mv(Mh, q));
  R.cone(at([0, 12.8, 0]), hd([0, -5, 0]), 1.9, 1.9, dk, 11);
  const f = p.face, shut = p.blink >= 0.5, talk = p.mouth;
  R.box(H, [7.4, 5.8, 6.2], Mh, st, 1, { paint: (x, y, z, o, F) => {
    if (abs(x) > 6.7 || abs(y) > 5.1) o.b += 0.5;
    if (F.face !== 4) { if (F.face === 5 && abs(x) < 4 && abs(y) < 3 && ((y + 40) % 2) < 0.8) o.b -= 1; return; }
    if (abs(x) < 6 && y > -3.9 && y < 4) {
      o.m = bk; o.b = 0;
      const ex = abs(abs(x) - 3), ey = y - 0.9 - (p.gaze[1] || 0) * 0.5;
      if (shut ? ex < 1.5 && abs(ey) < 0.5 : f === 'happy' || f === 'delight' ? ex < 1.9 && abs(ey - (1.1 - ex * ex * 0.5)) < 0.62 : f === 'worried' || f === 'tired' ? ex < 1.4 && ey < 1.0 && ey > -1.0 : ex < 1.35 && abs(ey) < 1.6) o.m = gl;
      if (talk ? abs(x) < 1.8 && abs(y + 2.4) < 0.3 + talk * 0.25 : abs(x) < 1.6 && abs(y + 2.6 - (f === 'happy' || f === 'delight' ? x * x * 0.3 - 0.3 : f === 'worried' ? 0.3 - x * x * 0.25 : 0)) < 0.4) o.m = gl;
    }
  } });
  for (const s of [1, -1]) R.cone(hd([s * 7.4, 0, 0]), hd([s * 8.8, 0, 0]), 2.0, 1.6, t, 1);
  const tip = add(hd([0, 10.4, 0]), [p.lag[0] * 0.8, 0, p.lag[2] * 0.6]);
  R.cone(hd([0, 5.6, 0]), tip, 0.6, 0.5, dk, 2); R.ell(tip, [1.4, 1.4, 1.4], Mh, red, 2, { bias: frame % 2 ? 1 : 0 });
}
