// Draws a map's ground without a browser: node tools/ground-preview.mjs [--place=city|park] [--season=summer] [--out=FILE]
//   [--crop=x,y,w,h (tiles)] [--zoom=1]
import { readFileSync, writeFileSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';
import { buildCity } from '../game/src/world/citymap.js';
import { buildPark } from '../game/src/world/parkmap.js';
import { bakeCity } from '../game/src/world/ground/index.js';

const arg = (k, d) => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1] || d;
const index = JSON.parse(readFileSync(new URL('../game/src/data/index.json', import.meta.url), 'utf8'));
const cos = index.scenarios.map(s => ({ id: s.id, vertical: s.vertical, tier: s.tier, company: s.company }));
const city = arg('place', 'city') === 'park' ? buildPark(cos) : buildCity(cos), t0 = performance.now();
const g = bakeCity(city, arg('season', 'summer')); console.log(`${g.w}x${g.h} in ${(performance.now() - t0).toFixed(0)} ms`);
export function png(w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h); for (let y = 0; y < h; y++) Buffer.from(rgba.buffer, rgba.byteOffset + y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1);
  const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), o = Buffer.alloc(d.length + 12); o.writeUInt32BE(d.length, 0); b.copy(o, 4); o.writeUInt32BE(crc32(b), d.length + 8); return o; };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', deflateSync(raw, { level: 4 })), chunk('IEND', Buffer.alloc(0))]);
}
const [cx, cy, cw, ch] = arg('crop', `0,0,${city.W},${city.H}`).split(',').map(Number), Z = +arg('zoom', '1'), w = cw * 32 * Z, h = ch * 32 * Z, o = new Uint32Array(w * h);
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) o[y * w + x] = g.data[(cy * 32 + Math.floor(y / Z)) * g.w + cx * 32 + Math.floor(x / Z)];
writeFileSync(arg('out', '/tmp/ground.png'), png(w, h, o));
