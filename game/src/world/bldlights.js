// The light a 3D building throws on the ground after dark: warm glass across the pavement, a round pool under a lantern,
// the colour of a sign. Where it shines from comes from the models (bld-lights-data.js, written by tools/art/vol/export.py).
//   lightsOf(name, left, top, vertical) -> every source in world units with its colour, strength and hours, for anyone who draws
//     light, water reflections or a street seen from inside
//   warmSpill(scene, metas) -> paints one that isn't painted yet; the city does it while you stand still
//   spillAt(name, m) -> which picture that will be and where it lies; bld3d.js hands it to the night, which has it painted in
//     spare frames (world/light.js), so a street never waits for its own lamplight
//   spillTexture(scene, name) -> the building's whole pool of light as one picture, painted once
import { SPILL } from './bld-lights-data.js';
import { makeCanvas } from './util.js';
import { addArt } from './density.js';

// When the lights are on, hours of the day [from, to): shops and offices go dark late, hospitals and works never do.
export const HOURS = {
  healthcare: [17, 31], 'public sector': [17, 22], 'financial services': [17, 22], insurance: [17, 22], legal: [17, 24],
  energy: [17, 31], telecom: [17, 31], logistics: [17, 31], retail: [17, 23], education: [17, 23], hq: [17, 31], learn: [17, 24],
};
export const LAMP_HOURS = [17, 31]; // lanterns, post lamps: dusk to dawn
export function lightsOf(name, left = 0, top = 0, vertical = null) {
  const s = SPILL[name]; if (!s) return [];
  const hours = HOURS[vertical] || HOURS[name] || LAMP_HOURS, out = [];
  for (const [x0, x1, y, color, strength, height] of s.front || []) out.push({ kind: 'window', x0: left + x0, x1: left + x1, y: top + y, color, strength, height, hours });
  for (const [x0, y0, x1, y1, color, strength, height] of s.side || []) out.push({ kind: 'side', x0: left + x0, y0: top + y0, x1: left + x1, y1: top + y1, color, strength, height, hours });
  for (const [x, y, r, color, strength] of s.lamps || []) out.push({ kind: 'lamp', x: left + x, y: top + y, r, color, strength, hours: LAMP_HOURS });
  return out;
}

// Paint the pools of buildings elsewhere before you get there (one a call, each a few ms), so the ride to Harbor Park isn't
// held up by them. Returns false when there is nothing left to do.
export function warmSpill(scene, metas) {
  const next = Object.keys(SPILL).find(n => metas[n] && !scene.textures.exists('spill_' + n));
  if (next) spillTexture(scene, next, metas[next]);
  return !!next;
}

const rgb = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const PAD = 24, REACH = 42; // world units round the building the light can reach
export const spillAt = (name, m) => (SPILL[name] ? { key: 'spill_' + name, name, x: -PAD, y: m.footprint.y } : null);
export function spillTexture(scene, name, m) {
  const key = 'spill_' + name, s = SPILL[name]; if (!s) return null;
  const y0 = m.footprint.y, w = m.w + 2 * PAD, h = m.h - y0 + REACH + 6;
  if (!scene.textures.exists(key)) {
    const W = Math.ceil(w * 2), H = Math.ceil(h * 2), acc = new Float32Array(W * H * 3); // two art pixels to a unit
    const add = (px, py, c, k) => { if (px < 0 || py < 0 || px >= W || py >= H) return; const i = (py * W + px) * 3; acc[i] += c[0] * k; acc[i + 1] += c[1] * k; acc[i + 2] += c[2] * k; };
    for (const [a, b, y, color, k, z] of s.front || []) {
      if (k < 0.06) continue;
      const c = rgb(color), near = z * 0.3, len = 20 + Math.min(16, (b - a) * 0.5) + z * 0.25; // light from a high window lands further out
      for (let j = 0; j < len * 2; j++) {
        const t = j / (len * 2), grow = 1 + t * 6, xa = (a - grow + PAD - t * 3) * 2, xb = (b + grow + PAD - t * 3) * 2, py = Math.round((y - y0 + near) * 2) + j;
        for (let px = Math.floor(xa); px <= xb; px++) { const e = Math.min(1, Math.min(px - xa, xb - px) / (3 + 10 * t)); if (e > 0) add(px, py, c, k * 0.85 * e * (1 - t) * (1 - t * 0.4)); }
      }
    }
    for (const [xa, ya, xb, yb, color, k, z] of s.side || []) {
      if (k < 0.06) continue;
      const c = rgb(color), n = Math.max(1, Math.round(Math.abs(yb - ya) * 2)), len = 18;
      for (let q = 0; q <= n; q++) { const x = xa + (xb - xa) * q / n, y = ya + (yb - ya) * q / n, edge = Math.min(1, Math.min(q, n - q) / 4 + 0.3); for (let j = 0; j < len * 2; j++) add(Math.round((x + PAD + z * 0.2) * 2) + j, Math.round((y - y0 + z * 0.1) * 2) + (j >> 2), c, k * 0.4 * edge * (1 - j / len / 2) ** 1.5); }
    }
    for (const [x, y, r, color, k] of s.lamps || []) {
      const c = rgb(color), cx = (x + PAD) * 2, cy = (y - y0 + 2) * 2, rx = r * 1.5, ry = r * 0.95;
      for (let py = Math.floor(cy - ry * 0.35); py < cy + ry; py++) for (let px = Math.floor(cx - rx); px < cx + rx; px++) { const d = Math.hypot((px - cx) / rx, (py - cy) / ry); if (d < 1) add(px, py, c, k * 0.42 * (1 - d) ** 1.4); }
    }
    const [cv, ctx] = makeCanvas(W, H), img = ctx.createImageData(W, H), B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) { // a few flat steps with a dithered edge between them, like the rest of the art
      const i = py * W + px, dz = (B[(py & 3) * 4 + (px & 3)] / 16 - 0.5) * 14;
      let on = false; for (let q = 0; q < 3; q++) { const v = Math.max(0, Math.round((Math.min(190, acc[i * 3 + q]) + dz * (acc[i * 3 + q] > 3 ? 1 : 0)) / 14) * 14); img.data[i * 4 + q] = v; on = on || v > 0; }
      img.data[i * 4 + 3] = on ? 255 : 0;
    }
    ctx.putImageData(img, 0, 0); addArt(scene.textures, key, cv, 2);
  }
  return { key, x: -PAD, y: y0 };
}
