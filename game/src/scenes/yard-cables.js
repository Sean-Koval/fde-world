// The Yard's own wiring, outside: a cable from every wagon to the Switch House, along the platforms and up or down the
// walls. A small lamp sits where each one starts: dark until you've got that system right, then gold, and what it holds
// runs along the cable to the house. On a wagon with a red card it runs a little way, turns red and goes out in sparks.
// Painted on the ground, so people walk over it. One picture and one live drawing for all nine.
import { world } from '../world/state.js';
import { hash2 } from '../world/util.js';
import { levelOf, redOf } from '../core/yard.js';

const T = 16, DARK = 0x1d1f2a, STEEL = 0x8c93a6, CABLE = 0x3a3f52, SHINE = 0x6b7390;
const GOLD = 0xffd76a, RED = 0xff6a5a, SPEED = 46, EVERY = 3.4;
// The two trunk lines, in tiles, from the wagons' side to the house. `under`: stretches that pass below the rails.
const FOOT = [21.05, 16.55], DOOR = [21.52, 16.55];
const TOP = { y: 7.86, via: [[17.62, 7.86], [17.62, 10.55], [21.05, 10.55], FOOT, DOOR] };
const LOW = { y: 22.93, via: [[20.7, 22.93], [20.7, 18.35], [21.05, 18.35], FOOT, DOOR], under: [20.85, 22.75] };

const lengths = P => { const S = P.slice(1).map((p, i) => Math.hypot(p[0] - P[i][0], p[1] - P[i][1])); return { P, S, len: S.reduce((a, b) => a + b, 0) }; };
export function pointAt(R, u) { let i = 0; while (i < R.S.length - 1 && u > R.S[i]) u -= R.S[i++]; const k = Math.min(1, R.S[i] ? u / R.S[i] : 1), a = R.P[i], b = R.P[i + 1]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }
// The way from one wagon to the house, in world units.
export function routeOf(w, row) { const L = row ? LOW : TOP; return lengths([[w.door.x, w.door.y + 1], [w.door.x, L.y * T], ...L.via.map(([x, y]) => [x * T, y * T])]); }
const hidden = (row, x, y) => row && Math.abs(x - LOW.via[0][0] * T) < 1 && y > LOW.under[0] * T && y < LOW.under[1] * T;

export function drawCables(z) {
  z.cables?.base.destroy(); z.cables?.live.destroy();
  const g = z.add.graphics().setDepth(-7.2), live = z.add.graphics().setDepth(-7.1), px = (c, x, y, w, h, a = 1) => g.fillStyle(c, a).fillRect(x, y, w, h);
  const run = (a, b, row) => {                                 // one straight stretch, with a clip every so often
    const across = a[1] === b[1], x0 = Math.min(a[0], b[0]), y0 = Math.min(a[1], b[1]), n = Math.round(across ? Math.abs(a[0] - b[0]) : Math.abs(a[1] - b[1]));
    for (let i = 0; i < n; i++) { const x = across ? x0 + i : x0, y = across ? y0 : y0 + i; if (hidden(row, x, y)) continue; if (across) { px(DARK, x, y - 1, 1, 2.5, 0.75); px(CABLE, x, y - 0.5, 1, 1.5); px(SHINE, x, y - 0.5, 1, 0.5); } else { px(DARK, x - 1, y, 2.5, 1, 0.75); px(CABLE, x - 0.5, y, 1.5, 1); px(SHINE, x - 0.5, y, 0.5, 1); } if (i % 22 === 11) { px(DARK, x - 1.5, y - 1.5, 3.5, 3.5); px(STEEL, x - 1, y - 1, 2.5, 2.5); } }
  };
  const box = (x, y, s = 4) => { px(DARK, x - s - 0.5, y - s * 0.75 - 0.5, s * 2 + 1, s * 1.5 + 1); px(0x5d6272, x - s, y - s * 0.75, s * 2, s * 1.5); px(0xb9bec9, x - s, y - s * 0.75, s * 2, 0.5); };
  const lines = z.wagons.map((w, i) => ({ id: w.id, row: i < 5 ? 0 : 1, R: routeOf(w, i < 5 ? 0 : 1), lag: (hash2(i, 77) % 100) / 100 * EVERY }));
  for (const row of [0, 1]) {
    const L = row ? LOW : TOP, mine = lines.filter(l => l.row === row), xs = mine.map(l => l.R.P[0][0]), ends = [...xs, L.via[0][0] * T]; if (!mine.length) continue;
    run([Math.min(...ends), L.y * T], [Math.max(...ends), L.y * T], row);
    for (let i = 0; i + 1 < L.via.length; i++) run([L.via[i][0] * T, L.via[i][1] * T], [L.via[i + 1][0] * T, L.via[i + 1][1] * T], row);
    for (const l of mine) run(l.R.P[0], l.R.P[1], row);
    for (const [x, y] of L.via.slice(0, -2)) box(x * T, y * T, 3);
    if (row) for (const y of LOW.under) box(L.via[0][0] * T, y * T, 3);
  }
  box(FOOT[0] * T, FOOT[1] * T, 4);
  for (const l of lines) { const [x, y] = l.R.P[1], bad = redOf(l.id), on = levelOf(l.id) >= 2; l.bad = !!bad; l.on = on && !bad; box(x, y, 3); px(DARK, x - 1.5, y - 1.5, 3, 3); px(bad ? RED : on ? GOLD : 0x4b5168, x - 1, y - 1, 2, 2); }
  z.cables = { base: g, live, lines, t: 0 };
}
export function moveCables(z, dt) {
  const C = z.cables; if (!C) return; const L = C.live; L.clear(); if (world.reducedMotion) return; C.t += dt;
  for (const l of C.lines) {
    if (!l.on && !l.bad) continue;
    const u = ((C.t + l.lag) % (l.bad ? 2.2 : EVERY + l.R.len / SPEED)) * SPEED;
    if (l.bad) {                                               // out of the wagon, red, and gone
      const stop = l.R.S[0] + 7; if (u < stop) { const [x, y] = pointAt(l.R, u); L.fillStyle(u > 5 ? RED : GOLD, 1).fillRect(x - 1.5, y - 1.5, 3, 3); }
      else if (u < stop + 26) { const [x, y] = pointAt(l.R, stop), k = (u - stop) / 26; for (let i = 0; i < 7; i++) { const a = i * 0.9 + (hash2(i, C.t | 0) % 10) / 12, r = 2 + k * (7 + i % 3 * 3); L.fillStyle(i % 2 ? GOLD : RED, 1 - k).fillRect(x + Math.cos(a) * r - 0.5, y + Math.sin(a) * r * 0.7 - k * 3, 1.5, 1.5); } }
      continue;
    }
    for (let i = 0; i < 3; i++) { const v = u - i * 5; if (v < 0 || v > l.R.len) continue; const [x, y] = pointAt(l.R, v); if (hidden(l.row, x, y)) continue; L.fillStyle(i ? GOLD : 0xfff6d6, 1 - i * 0.3).fillRect(x - 1.5 + i * 0.25, y - 1.5 + i * 0.25, 3 - i * 0.5, 3 - i * 0.5); }
  }
}
