// Paints a hilly side zone's terrain (world/terrain.js) at two art pixels per unit: poured concrete and coursed limestone
// retaining walls under a coping, earth banks with turf hanging over them, worn stairs between cheeks, ramps, loose
// ballast that thins out at its edges, the test pad, platform edges, a plank bridge, fences and puddles. The lawns, paths
// and water under it are the baked ground (world/ground). Pure: works in node, so tools/ground-preview.mjs can show it.
import { T, dropEdges } from './terrain.js';
import { noises, at, rnd } from './ground/noise.js';
import { ramp, C, mix } from './ground/materials.js';

const U = 32;                                             // art pixels per tile
const OVER = '#0b0c14';
const RAMPS = {
  concrete: ['#4a4e62', '#9b9eab', '#dfe2ea'], limestone: ['#5f5040', '#c8b896', '#fbf1d6'], earth: ['#38261f', '#7c573a', '#c08f5e'], turf: ['#1f4a2c', '#4f8f3f', '#a8d468'],
  ballast: ['#3a3641', '#8b8489', '#d6cfca'], plank: ['#3f2724', '#8d5a3d', '#d59d69'], rail: ['#252a3a', '#6d7890', '#c3cede'],
};

export function paintTerrain(t, season, { extra = 24, puddles = [] } = {}) {
  const w = (t.W + 2 * extra) * U, h = t.H * U, out = new Uint32Array(w * h), nz = noises(), O = extra * U;
  const winter = season === 'winter', fall = season === 'fall';
  const R = Object.fromEntries(Object.entries(RAMPS).map(([k, v]) => [k, ramp(v[0], winter && k === 'turf' ? '#8fa79c' : fall && k === 'turf' ? '#8c9440' : v[1], v[2], 0.16)]));
  const snow = C('#f6f8fc'), snowB = C('#cfd9ea'), dark = C(OVER);
  const st = (x, y) => t.inside(x, y) ? t.style[y][x] : null, kd = (x, y) => t.inside(x, y) ? t.kind[y][x] : null;
  const set = (x, y, c) => { if (x >= 0 && y >= 0 && x < w && y < h) out[y * w + x] = c; };
  const over = (x, y, c, a) => {                          // paint c at strength a over what is there (which may be clear)
    if (x < 0 || y < 0 || x >= w || y >= h || a <= 0) return;
    const i = y * w + x, d = out[i], da = (d >>> 24) / 255, oa = a + da * (1 - a), m = (s) => Math.round((((c >> s) & 255) * a + ((d >> s) & 255) * da * (1 - a)) / oa);
    out[i] = ((Math.round(oa * 255) << 24) | (m(16) << 16) | (m(8) << 8) | m(0)) >>> 0;
  };
  const tone = (r, q) => R[r][Math.max(0, Math.min(10, Math.round(q)))];
  const N = (k, x, y) => at(nz[k], x & 255, y & 255) / 255;

  // ------------------------------------------------------------ what lies on the ground
  const LOOSE = new Set(['ballast', 'siding', 'stock', 'sleepers', 'tower']);
  const loose = (x, y) => LOOSE.has(st(x, y));
  for (let ty = 0; ty < t.H; ty++) for (let tx = 0; tx < t.W; tx++) {
    const s = st(tx, ty), k = kd(tx, ty), X = O + tx * U, Y = ty * U, h2 = rnd(tx, ty, 5);
    if (loose(tx, ty)) {
      const nb = { l: loose(tx - 1, ty), r: loose(tx + 1, ty), u: loose(tx, ty - 1), d: loose(tx, ty + 1) };
      const fade = (x, y) => Math.min(nb.l || kd(tx - 1, ty) === 'face' ? 99 : x, nb.r || kd(tx + 1, ty) === 'face' ? 99 : U - 1 - x, nb.u || kd(tx, ty - 1) === 'face' ? 99 : y, nb.d || kd(tx, ty + 1) === 'face' ? 99 : U - 1 - y);
      for (let y = 0; y < U; y++) for (let x = 0; x < U; x++) { const f = Math.min(1, (fade(x, y) + 2 + N('fine', X + x, Y + y) * 5) / 9); over(X + x, Y + y, tone('ballast', 3.4 + N('mid', X + x, Y + y) * 1.8), 0.62 * f * f); }
      for (let cy = 0; cy < U; cy += 4) for (let cx = 0; cx < U; cx += 4) {                      // the stones
        const a = rnd(X + cx, Y + cy, 11), px = cx + Math.floor(rnd(X + cx, Y + cy, 12) * 3), py = cy + Math.floor(rnd(X + cx, Y + cy, 13) * 3), f = fade(px, py);
        if (a > 0.74 || (f < 7 && a > 0.25 + f * 0.08)) continue;
        const q = 4 + Math.floor(a * 9) % 4, sw = a < 0.3 ? 4 : 3, warm = rnd(cx + X, cy + Y, 14) < 0.1;
        for (let j = 0; j < 3; j++) for (let i = 0; i < sw; i++) {
          if ((j === 0 || j === 2) && i === sw - 1) continue;
          set(X + px + i, Y + py + j, tone(warm ? 'limestone' : 'ballast', (j === 0 ? q + 1.4 : j === 2 ? q - 2 : q - 0.6) + (i === 0 && j < 2 ? 1 : 0) - (warm ? 1 : 0)));
        }
        over(X + px + 1, Y + py + 3, dark, 0.3); over(X + px + 2, Y + py + 3, dark, 0.3);
      }
      if (winter) for (let y = 0; y < U; y++) for (let x = 0; x < U; x++) if (N('mid', X + x, Y + y) + N('fine', X + x, Y + y) * 0.4 > 0.78) over(X + x, Y + y, snow, 0.85);
      if (s === 'ballast' && h2 < 0.08) for (let y = -6; y <= 6; y++) for (let x = -11; x <= 11; x++) { const e = (x / 11) ** 2 + (y / 6) ** 2 + (N('fine', X + x, Y + y) - 0.5) * 0.7; if (e < 1) over(X + 16 + x, Y + 16 + y, C('#17141d'), 0.42 * (1 - e * 0.6)); }
      if (s === 'ballast' && !winter && h2 > 0.82) for (let b = 0; b < 9; b++) {                  // weeds coming up through it
        const bx = X + 8 + Math.floor(rnd(b, tx, ty) * 14), len = 4 + Math.floor(rnd(b, ty, tx) * 6), by = Y + 20 + (b % 3), lean = b % 2 ? 1 : -1;
        for (let i = 0; i < len; i++) set(bx + (i > len / 2 ? lean : 0), by - i, tone('turf', 3 + i * 0.7));
      }
    } else if (s === 'pad' || s === 'napkin') {             // the test pad: poured slabs with a hatched line at its north edge
      const mine = (x, y) => st(x, y) === 'pad' || st(x, y) === 'napkin', top = !mine(tx, ty - 1);
      for (let y = 0; y < U; y++) for (let x = 0; x < U; x++) {
        const jx = (tx * U + x) % 96, jy = (ty * U + y) % 64, joint = jx === 0 || jy === 0, lit = jx === 1 || jy === 1;
        over(X + x, Y + y, tone('concrete', joint ? 1.5 : 4.6 + (N('big', X + x, Y + y) - 0.5) * 2.4 + (N('fine', X + x, Y + y) > 0.86 ? 1 : 0) + (lit ? 1.4 : 0)), 0.94);
      }
      if (top && s === 'pad') for (let y = 1; y < 7; y++) for (let x = 0; x < U; x++) { const on = ((tx * U + x + y) >> 3) & 1; set(X + x, Y + y, N('fine', X + x, Y + y) > 0.9 ? tone('concrete', 4) : C(on ? (y < 2 ? '#ffe08a' : '#f0b93f') : (y < 2 ? '#4a4c5c' : '#2a2b38'))); }
      if (winter) for (let y = 0; y < U; y++) for (let x = 0; x < U; x++) if (N('big', X + x, Y + y) * 0.7 + N('mid', X + x, Y + y) * 0.5 > 0.72) over(X + x, Y + y, snow, 0.8);
    } else if (s === 'platform' && st(tx, ty - 1) === 'track') { // the platform's edge: a stone nosing and a studded yellow line
      for (let x = 0; x < U; x++) {
        set(X + x, Y, dark); set(X + x, Y + 1, tone('concrete', 9)); set(X + x, Y + 2, tone('concrete', 7)); set(X + x, Y + 3, tone('concrete', x % 16 === 0 ? 2 : 5));
        for (let y = 5; y < 11; y++) { const stud = (x % 4 === 1 || x % 4 === 2) && (y === 6 || y === 7 || y === 9); set(X + x, Y + y, C(y === 5 ? '#ffe89a' : y === 10 ? '#a86f24' : stud ? '#ffd968' : '#e8ab38')); }
      }
    } else if (s === 'bridge') {
      const l = st(tx - 1, ty) !== 'bridge', r = st(tx + 1, ty) !== 'bridge';
      for (let y = 0; y < U; y++) for (let x = 0; x < U; x++) {
        const row = (ty * U + y) % 8, b = Math.floor((ty * U + y) / 8), q = 4.4 + rnd(b, tx >> 2, 21) * 1.8 + (N('fine', X + x, (Y + y) * 5) - 0.5) * 2;
        set(X + x, Y + y, row === 7 ? tone('plank', 0.6) : tone('plank', row === 0 ? q + 1.6 : q));
        if (row === 3 && (x === (l ? 9 : 2) || x === (r ? 22 : 29))) set(X + x, Y + y, tone('rail', 2));
        if (winter && row < 3 && N('mid', X + x, Y + y) > 0.5) set(X + x, Y + y, snow);
      }
      for (const [on, x0] of [[l, 0], [r, U - 7]]) if (on) for (let y = 0; y < U; y++) for (let x = 0; x < 7; x++) set(X + x0 + x, Y + y, x === 0 || x === 6 ? dark : tone('plank', (x === 1 ? 9 : x < 4 ? 6 : 3) - (y % 16 === 0 ? 2 : 0)));
    } else if (k === 'block' && s === 'fence') {            // chain-link on steel posts
      for (let y = 0; y < U; y++) for (let x = 2; x < 30; x++) if (((x + y) % 7 === 0) || ((x - y + 98) % 7 === 0)) over(X + x, Y + y, tone('rail', (x + y) % 7 === 0 ? 9 : 6), 0.75);
      for (let y = 0; y < U; y++) for (let x = 14; x < 18; x++) set(X + x, Y + y, tone('rail', [8, 6, 4, 1][x - 14]));
      for (let x = 13; x < 19; x++) { set(X + x, Y, tone('rail', 9)); set(X + x, Y + 1, dark); }
    } else if (s === 'buffer') {                            // a buffer stop: a red beam on a timber frame
      for (let y = 5; y < 29; y++) for (let x = 3; x < 29; x++) {
        const edge = x === 3 || x === 28 || y === 5 || y === 28, beam = y < 16;
        let c = beam ? C(y < 8 ? '#f08a6a' : x > 23 ? '#8e3428' : '#cc4f3c') : (x < 9 || x > 22) ? tone('plank', x < 6 || (x > 22 && x < 25) ? 7 : 4) : (Math.abs(x - 16) + 14 - (y - 14)) < 3 ? tone('plank', 5) : null;
        if (beam && y > 9 && y < 14 && ((x > 6 && x < 12) || (x > 19 && x < 25))) c = C(y === 10 ? '#fff0b8' : '#f4c04a');
        if (edge && c != null) c = dark; if (c != null) set(X + x, Y + y, c);
      }
      for (let x = 4; x < 30; x++) { over(X + x, Y + 29, dark, 0.35); over(X + x + 1, Y + 30, dark, 0.2); }
    }
  }

  for (const p of puddles) {                               // rain left standing: damp gravel round it, the sky in it
    const cx = O + (p.x + p.w / 2) * 2, cy = (p.y + p.h / 2) * 2, rx = p.w, ry = p.h;
    for (let y = -ry - 5; y <= ry + 5; y++) for (let x = -rx - 6; x <= rx + 6; x++) {
      const X = Math.round(cx + x), Y = Math.round(cy + y), e = Math.hypot(x / rx, y / ry) + (N('mid', X * 2, Y * 2) - 0.5) * 0.42;
      if (e > 1.25) continue;
      if (e > 1) { over(X, Y, C('#2c2830'), 0.42); continue; }
      const k = (y / ry + 1) / 2, sheen = N('fine', X, Y * 3) > 0.72 && k > 0.35;
      set(X, Y, winter ? (N('mid', X, Y) > 0.6 ? snow : C('#c3d7ea')) : C(e > 0.86 && y < 0 ? '#27323f' : k < 0.3 ? '#4a6684' : sheen ? '#cfe6f4' : k < 0.62 ? '#7396b8' : '#97bad6'));
    }
  }

  // ------------------------------------------------------------ the faces: walls and banks, carried on past the map's sides
  const col = (x) => Math.max(0, Math.min(t.W - 1, x)), face = (x, y) => kd(col(x), y) === 'face';
  const stone = (gx, gy) => { // coursed ashlar: courses of 8 or 10, stones 13 to 26 wide. Returns [tone, joint]
    const c = Math.floor(gy / 9), v = gy - c * 9, block = 20, i = Math.floor((gx + (c % 2) * 11) / block), off = Math.floor(rnd(i, c, 31) * 7), u = gx + (c % 2) * 11 - i * block - off, left = u < 0;
    const id = left ? i - 1 : i, edge = u === 0 || (left && u === -1 && false);
    return [rnd(id, c, 32) * 2.4 - 1.2 + (v === 1 ? 1.5 : v === 8 ? -1 : 0) + (u === 1 ? 0.8 : 0), v === 0 || edge];
  };
  for (let ty = 0; ty < t.H; ty++) for (let tx = -extra; tx < t.W + extra; tx++) {
    if (!face(tx, ty)) continue;
    const sty = st(col(tx), ty), kind = sty === 'limestone' ? 'limestone' : sty === 'bank' ? 'bank' : 'concrete', X = O + tx * U, Y = ty * U;
    let run = 0; while (face(tx, ty - run - 1)) run++;      // how many face tiles stand above this one
    const foot = !face(tx, ty + 1), endL = !face(tx - 1, ty) && !(t.isStep(col(tx - 1), ty)), endR = !face(tx + 1, ty) && !(t.isStep(col(tx + 1), ty));
    for (let y = 0; y < U; y++) for (let x = 0; x < U; x++) {
      const gx = tx * U + x + 4096, v = run * U + y, wx = X + x, wy = Y + y, n = N('mid', gx, wy);
      let c;
      if (kind === 'bank') {
        const hang = 9 + Math.floor(N('fine', gx, 40) * 9) + (rnd(gx >> 1, 7, 3) < 0.25 ? 4 : 0);
        if (v < hang) c = tone('turf', v === 0 ? 3 : 7.5 - v * 0.42 + (rnd(gx, v, 8) - 0.5) * 2.4);
        else if (v < hang + 3) c = tone('earth', 1);
        else {
          const pebble = rnd(gx >> 2, wy >> 2, 44) < 0.09; c = pebble ? tone('limestone', 4 + ((gx & 3) < 2 ? 2 : 0) - ((wy & 3) > 1 ? 1 : 0)) : tone('earth', 5.6 - (v / ((run + 1) * U)) * 2.4 + (n - 0.5) * 3.4 + (N('fine', gx, wy) - 0.5) * 1.6);
          if (rnd(gx >> 3, 3, 9) < 0.24 && (gx + (wy >> 2)) % 8 === 3 && v < hang + 13) c = tone('earth', 2);    // roots
          if (foot && y > U - 3 - rnd(gx >> 1, 1, 12) * 7 && rnd(gx >> 1, 5, 13) < 0.7) c = tone('turf', 4 + (U - y) * 0.3);
        }
        if (winter && v < hang - 3) c = v < hang - 6 || n > 0.4 ? snow : snowB;
      } else {
        const cap = v < 9;                                  // the coping: a projecting slab with its own joints
        if (cap) { const jt = (gx % 48) === 0; c = v === 0 ? dark : v < 6 ? tone(kind, (v === 1 ? 10 : 8 - v * 0.25) + (n - 0.5) * 1.6 - (jt ? 4 : (gx % 48) === 1 ? -1 : 0)) : v === 6 ? tone(kind, 4) : tone(kind, 0.5); if (winter && v > 0 && v < 5 + n * 3) c = v < 4 ? snow : snowB; }
        else if (kind === 'limestone') {
          const [q, j] = stone(gx, wy + 3); const shade = v < 13 ? -1.6 : foot && y > U - 7 ? -1.1 : 0; c = tone('limestone', j ? 1.6 : 5.2 + q + (N('fine', gx, wy) - 0.5) * 1.8 + shade);
          if (!winter) { const moss = N('big', gx, wy * 2) * 0.6 + n * 0.5 + (j ? 0.1 : 0) + (foot && y > U - 10 ? 0.12 : 0); if (moss > 0.86) c = tone('turf', 3 + (moss - 0.86) * 22); }
        } else {
          const px = gx % 64, py = (wy + 8) % 32, j = px === 0 || py === 0, hole = (px === 16 || px === 17 || px === 47 || px === 48) && (py === 9 || py === 10 || py === 23 || py === 24);
          c = tone('concrete', j ? 2 : hole ? 1.5 : 5.2 + (N('big', gx, wy) - 0.5) * 2 + (N('fine', gx, wy) - 0.5) * 1.3 + (px === 1 || py === 1 ? 1.2 : 0) + (v < 13 ? -1.6 : foot && y > U - 6 ? -1 : 0));
          const sx = Math.floor(gx / 5), drip = rnd(sx, ty - run, 51); if (!j && drip < 0.13 && v < 14 + drip * 260 * n) c = C(drip < 0.06 ? mix('#8d6a55', '#9b9eab', 0.35 + v * 0.014) : mix('#6c7080', '#9b9eab', 0.2 + v * 0.018));
        }
      }
      if (foot && y === U - 1) c = tone(kind === 'bank' ? 'earth' : kind, 0);
      if ((endL && x < 2) || (endR && x > U - 3)) c = x === 0 || x === U - 1 ? dark : tone(kind === 'bank' ? 'earth' : kind, x < 2 ? 8 : 2);
      set(wx, wy, c);
    }
    if (foot) for (let x = 0; x < U; x++) for (let y = 0; y < 9; y++) over(X + x, Y + U + y, dark, 0.4 * (1 - y / 9) ** 1.4);  // its shadow on the ground below
  }

  // ------------------------------------------------------------ stairs and ramps
  for (let ty = 0; ty < t.H; ty++) for (let tx = 0; tx < t.W; tx++) {
    const k = kd(tx, ty); if (k !== 'stairs' && k !== 'ramp') continue;
    const sty = st(tx, ty), mat = sty === 'limestone' || sty === 'bank' ? 'limestone' : 'concrete', X = O + tx * U, Y = ty * U, L = !t.isStep(tx - 1, ty), Rr = !t.isStep(tx + 1, ty);
    for (let y = 0; y < U; y++) for (let x = 0; x < U; x++) {
      const gx = tx * U + x, gy = ty * U + y, n = N('mid', gx, gy); let c;
      if (k === 'stairs') { // eight units a tread: a lit nosing, the tread, then the riser in shade
        const v = gy % 8, step = Math.floor(gy / 8), jt = (gx + step * 23) % 46 === 0, wear = N('big', gx, step * 9) > 0.58 ? 0.8 : 0;
        c = v < 5 ? tone(mat, (v === 0 ? 5.4 : v === 4 ? 9.4 : 6.6) + (n - 0.5) * 1.8 + wear - (jt ? 3.4 : 0)) : tone(mat, v === 5 ? 3 : v === 6 ? 2.4 : 0.8);
        if (winter && v < 4 && n > 0.34) c = v < 3 ? snow : snowB;
      } else {
        const rib = gy % 8; c = tone(mat, (rib === 0 ? 2.6 : rib === 1 ? 7.4 : 5.4) + (n - 0.5) * 1.8);
        if (winter && rib > 1 && n > 0.62) c = snow;
      }
      set(X + x, Y + y, c);
    }
    for (const [on, x0] of [[L, 0], [Rr, U - 6]]) if (on) for (let y = 0; y < U; y++) for (let x = 0; x < 6; x++) {        // the cheeks it runs between
      const gy = ty * U + y; let c = x === 0 || x === 5 ? dark : tone(mat, (x === 1 ? 9 : x < 4 ? 7 : 4) - (gy % 32 === 0 ? 4 : 0));
      if (sty === 'hazard' && x > 0 && x < 5) c = C(((gy + x) >> 3) & 1 ? (x === 1 ? '#ffe08a' : '#f0b93f') : (x === 1 ? '#4a4c5c' : '#2a2b38'));
      else if (winter && x > 0 && x < 4) c = snow;
      set(X + x0 + x, Y + y, c);
      if (x === 5 && x0 === 0) { over(X + 6, Y + y, dark, 0.3); over(X + 7, Y + y, dark, 0.15); }
    }
  }

  // ------------------------------------------------------------ lips and side drops between ground you can stand on
  for (const e of dropEdges(t)) {
    const X = O + e.x * U, Y = e.y * U;
    if (e.dir === 'n') {
      const upper = e.high === 'b' ? e.y : e.y - 1, s = st(e.x, upper), grass = /^grass/.test(t.ground[upper][e.x]) && s !== 'platform' && s !== 'pad';
      for (let x = 0; x < U; x++) {
        const gx = e.x * U + x, n = N('fine', gx, 11);
        if (grass) { const hang = 3 + Math.floor(n * 5); for (let y = -hang; y < 5; y++) set(X + x, Y + y, winter ? (y > 2 ? snowB : snow) : y === -hang ? tone('turf', 1.5) : tone('turf', 6.6 - (y + hang) * 0.2 + (rnd(gx, y + 9, 4) - 0.5) * 2)); over(X + x, Y - hang - 1, dark, 0.4); }
        else { set(X + x, Y - 2, dark); for (let y = -1; y < 5; y++) set(X + x, Y + y, winter && y < 3 ? snow : tone('concrete', (gx % 48 === 0 ? 3 : y === -1 ? 10 : y < 3 ? 8 : 5) + (n - 0.5))); over(X + x, Y - 3, dark, 0.35); over(X + x, Y - 4, dark, 0.18); }
      }
    } else {
      const lowLeft = e.high === 'b', hx = lowLeft ? e.x : e.x - 1, bank = /^grass/.test(t.ground[e.y][hx]) && !/ballast|platform|pad/.test(st(hx, e.y) || ''), lime = st(hx, e.y - 1) === 'limestone' || st(hx, e.y + 1) === 'limestone', mat = bank ? 'earth' : lime ? 'limestone' : 'concrete';
      const dir = lowLeft ? -1 : 1, x0 = lowLeft ? X - 1 : X;
      for (let y = 0; y < U; y++) {
        const gy = e.y * U + y, ragged = bank ? Math.floor(N('fine', 5, gy) * 4) : 0, wide = 7;
        for (let i = 0; i < wide; i++) { const c = i === wide - 1 ? dark : bank && i < 2 + ragged ? (winter ? snow : tone('turf', 5 - i + (rnd(i, gy, 6) - 0.5) * 2)) : tone(mat, (lowLeft ? 6 : 3.4) - i * 0.35 + (N('mid', i * 3, gy) - 0.5) * 1.8 - (!bank && gy % 18 === 0 ? 3 : 0)); set(x0 + dir * i, Y + y, c); }
        for (let i = 0; i < 8; i++) over(x0 + dir * (wide + i), Y + y, dark, (lowLeft ? 0.2 : 0.36) * (1 - i / 8));
        if (!bank) for (let i = 1; i < 5; i++) set(x0 - dir * i, Y + y, winter ? snow : i === 4 ? tone('concrete', 3) : tone(mat, gy % 48 === 0 ? 4 : 9 - i * 0.6));
      }
    }
  }
  return { w, h, data: out };
}
