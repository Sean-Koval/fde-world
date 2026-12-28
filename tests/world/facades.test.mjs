// What a player sees of the city's buildings, measured in the pictures themselves (docs/BUILDINGS_PLAN.md):
//   1. calm fronts: no building is a field of tiny marks. Counted as the share of pixels that differ sharply from the
//      next one, right or down. Halvorsen's old front was the busiest in town, and Sean said so.
//   2. outlines of their own: no two black shapes, laid foot on foot, are nearly the same.
//      Nor are any two cut from the same colours: Bayline, Pell County and Harborview once were.
//   3. a clear way in: the door is told apart from the wall round it, by day and by its light at night.
//   4. Halvorsen's helix turns: it starts as painted, stays inside its glass, never jumps, and comes round again.
//   node tests/world/facades.test.mjs [--print]
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { BLD } from '../../game/src/world/bld3d-meta.js';
import { unroll, paintHelix } from '../../game/src/world/helix.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const TINT = .60;
let fails = 0, checks = 0;
const check = (ok, msg) => { checks++; if (!ok) { fails++; console.error('FAIL', msg); } };

/** An 8-bit RGBA picture, as the art tool writes them. */
function png(file) {
  const b = readFileSync(file);
  let w = 0, h = 0, p = 8; const parts = [];
  while (p < b.length) {
    const n = b.readUInt32BE(p), t = b.toString('latin1', p + 4, p + 8), d = b.subarray(p + 8, p + 8 + n);
    if (t === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); if (d[8] !== 8 || d[9] !== 6 || d[12]) throw new Error('expected plain 8-bit RGBA'); }
    if (t === 'IDAT') parts.push(d);
    p += 12 + n;
  }
  const raw = inflateSync(Buffer.concat(parts)), s = w * 4, out = new Uint8Array(s * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (s + 1)], at = y * (s + 1) + 1, o = y * s;
    for (let x = 0; x < s; x++) {
      const a = x > 3 ? out[o + x - 4] : 0, u = y ? out[o - s + x] : 0, c = x > 3 && y ? out[o - s + x - 4] : 0;
      let v = raw[at + x];
      if (f === 1) v += a; else if (f === 2) v += u; else if (f === 3) v += (a + u) >> 1;
      else if (f === 4) { const q = a + u - c, i = Math.abs(q - a), j = Math.abs(q - u), k = Math.abs(q - c); v += i <= j && i <= k ? a : j <= k ? u : c; }
      out[o + x] = v;
    }
  }
  return { w, h, px: out };
}

const sheet = png(path.join(ROOT, 'game/src/assets/bld_city.png'));
/** A building's own picture, all its layers together, in art pixels. */
function picture(b, kind) {
  const W = b.w * 2, H = b.h * 2, px = new Uint8Array(W * H * 4);
  for (const [k, [ax, ay, w, h, ox, oy]] of Object.entries(b.frames)) {
    if (!k.startsWith(kind + ':')) continue;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = ((ay + y) * sheet.w + ax + x) * 4, o = ((oy + y) * W + ox + x) * 4;
      if (sheet.px[i + 3] > 127) for (let q = 0; q < 4; q++) px[o + q] = sheet.px[i + q];
    }
  }
  return { W, H, px };
}
const luma = (px, i) => px[i] * .3 + px[i + 1] * .59 + px[i + 2] * .11;
const city = Object.entries(BLD).filter(([, b]) => b.atlas === 'city').map(([id, b]) => ({ id, b, day: picture(b, 'day'), lit: picture(b, 'lit') }));

const rows = [];
for (const c of city) {
  const { W, H, px } = c.day;
  let all = 0, sharp = 0;
  for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) {
    const i = (y * W + x) * 4;
    if (!px[i + 3] || !px[i + 7] || !px[i + W * 4 + 3]) continue;
    all++;
    const l = luma(px, i);
    if (Math.abs(l - luma(px, i + 4)) > 34 || Math.abs(l - luma(px, i + W * 4)) > 34) sharp++;
  }
  c.busy = sharp / all;
  // the door's leaves against a frame of wall one unit out from it, 5 art pixels deep
  const o = c.b.opening, x0 = Math.round(o.x * 2), y0 = Math.round(o.y * 2), x1 = x0 + o.w * 2, y1 = y0 + o.h * 2;
  const mean = (inside) => {
    const s = [0, 0, 0]; let n = 0;
    for (let y = y0 - 10; y < y1; y++) for (let x = x0 - 10; x < x1 + 10; x++) {
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      const inn = x >= x0 && x < x1 && y >= y0, far = x < x0 - 3 || x >= x1 + 3 || y < y0 - 3;
      if (inside ? !inn : !far) continue;
      const i = (y * W + x) * 4; if (!px[i + 3]) continue;
      s[0] += px[i]; s[1] += px[i + 1]; s[2] += px[i + 2]; n++;
    }
    return s.map(v => v / Math.max(1, n));
  };
  const a = mean(true), w = mean(false);
  c.door = Math.hypot(a[0] - w[0], a[1] - w[1], a[2] - w[2]);
  let glow = 0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * W + x) * 4; if (c.lit.px[i + 3] && luma(c.lit.px, i) > 40) glow++; }
  c.glow = glow / ((x1 - x0) * (y1 - y0));
  rows.push([c.id, c.busy.toFixed(3), c.door.toFixed(0), c.glow.toFixed(2)]);
}
// how much of one picture's colour (in 512 coarse shades, green lawn and paving aside) is found in the other
const shades = (c) => { const h = new Float64Array(512); let n = 0; const { W, H, px } = c.day; for (let y = 0; y < H - 24; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; if (px[i + 3]) { h[(px[i] >> 5) * 64 + (px[i + 1] >> 5) * 8 + (px[i + 2] >> 5)]++; n++; } } return h.map(v => v / n); };
for (const c of city) c.shades = shades(c);
let same = [0, ''], tint = [0, ''];
for (let i = 0; i < city.length; i++) for (let j = i + 1; j < city.length; j++) {
  const a = city[i].day, b = city[j].day; let both = 0, any = 0;
  const w = Math.max(a.W, b.W), h = Math.max(a.H, b.H);
  for (let y = 1; y <= h; y++) for (let x = 0; x < w; x++) {
    const p = x < a.W && y <= a.H && a.px[((a.H - y) * a.W + x) * 4 + 3] > 0, q = x < b.W && y <= b.H && b.px[((b.H - y) * b.W + x) * 4 + 3] > 0;
    if (p && q) both++; if (p || q) any++;
  }
  const v = both / any, k = city[i].shades.reduce((t, q, n) => t + Math.min(q, city[j].shades[n]), 0);
  if (k > tint[0]) tint = [k, `${city[i].id} and ${city[j].id}`];
  check(k < TINT, `${city[i].id} and ${city[j].id} are nearly the same colours (${k.toFixed(2)})`);
  if (v > same[0]) same = [v, `${city[i].id} and ${city[j].id}`];
  check(v < .90, `${city[i].id} and ${city[j].id} have nearly the same outline (${v.toFixed(2)})`);
}
if (process.argv.includes('--print')) { console.log(rows.sort((a, b) => b[1] - a[1]).map(r => r.join('  ')).join('\n')); console.log('closest outlines', same, 'closest colours', tint); }
for (const c of city) {
  const most = c.id === 'co_halvorsen' ? .24 : .35;
  check(c.busy < most, `${c.id}: the picture is too busy (${c.busy.toFixed(3)} of its pixels are sharp edges, at most ${most})`);
  check(c.door > 40, `${c.id}: the door is lost in the wall (${c.door.toFixed(0)})`);
  check(c.glow > .12, `${c.id}: no light on the door at night (${c.glow.toFixed(2)})`);
}
{
  const c = city.find(c => c.id === 'co_halvorsen'), f = c.b.fx.find(f => f.type === 'helix'), [w, h] = f.size, bare = new Uint8ClampedArray(w * h * 4), still = new Uint8Array(w * h * 4);
  const [ax, ay, , , ox, oy] = c.b.frames['bare:main'];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let e = 3, o = (y * w + x) * 4; e >= 0; e--) { bare[o + e] = sheet.px[((ay + y) * sheet.w + ax + x) * 4 + e]; still[o + e] = bare[(y * w + x) * 4 + 3] ? c.day.px[((oy + y) * c.day.W + ox + x) * 4 + e] : 0; }
  check(ox === f.at[0] * 2 && oy === f.at[1] * 2, 'the helix hangs where its glass is');
  const map = unroll(f.drum, w, h), paint = (n) => { const day = new Uint8ClampedArray(w * h * 4), lit = new Uint8ClampedArray(w * h * 4); paintHelix(f.drum, map, bare, day, lit, n); return { day, lit }; };
  const on = (p) => { let n = 0; for (let i = 3; i < p.lit.length; i += 4) if (p.lit[i]) n++; return n; }, off = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(luma(a, i) - luma(b, i)) > 40) n++; return n; };
  const first = paint(0), n0 = on(first); let worst = 0;
  check(off(first.day, still) < n0 * .1, `the helix starts as the picture has it (${off(first.day, still)} of ${n0} pixels differ)`);
  for (let n = 1; n < f.drum.period; n += 5) {
    const a = paint(n - 1), b = paint(n); worst = Math.max(worst, off(a.day, b.day) / n0);
    check(off(a.day, b.day) < n0 * .6, `step ${n}: the helix slides, it doesn't jump`);
    check(on(b) > n0 * .85 && on(b) < n0 * 1.15, `step ${n}: a whole helix`);
    let out = 0; for (let i = 3; i < b.day.length; i += 4) if (b.day[i] !== bare[i] || (b.lit[i] && !bare[i])) out++;
    check(!out, `step ${n}: nothing outside the glass`);
  }
  if (process.argv.includes('--print')) console.log('helix: from the picture', (off(first.day, still) / n0).toFixed(3), 'most changed in a step', worst.toFixed(3));
  check(!off(first.day, paint(f.drum.period).day), 'a whole turn ends where it began');
}
console.log(fails ? `${fails} of ${checks} front checks failed` : `building fronts: all ${checks} checks pass`);
process.exit(fails ? 1 : 0);
