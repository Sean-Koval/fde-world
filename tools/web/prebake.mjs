// Pictures the game would otherwise paint at the start of every visit, painted once when the published page is built:
// the ground of the city and of Harbor Park in each season (world/ground), with the map of how deep the water is.
// The page's own code paints exactly the same thing when a picture is missing, so nothing depends on this having run.
//   used by game/vite.config.js when FDE_WEB=1
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { buildCity } from '../../game/src/world/citymap.js';
import { buildPark } from '../../game/src/world/parkmap.js';
import { bakeCity } from '../../game/src/world/ground/index.js';
import { packRuns } from '../../game/src/world/runs.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
export const SEASONS = ['spring', 'summer', 'fall', 'winter'];

// Lossless WebP through Pillow; where there is no Pillow, a PNG with nothing but Node (about twice the size).
function picture(rgba, w, h, dir, name) {
  const raw = path.join(dir, name + '.raw'), webp = path.join(dir, name + '.webp');
  writeFileSync(raw, rgba);
  const py = 'import sys\nfrom PIL import Image\nr,o,w,h=sys.argv[1:]\ns=(int(w),int(h));d=open(r,"rb").read()\nim=Image.frombytes("RGBA",s,d).convert("RGB")\nim.save(o,"WEBP",lossless=True,quality=90,method=4)\nassert Image.open(o).convert("RGB").tobytes()==im.tobytes()';
  const r = spawnSync('python3', ['-I', '-c', py, raw, webp, String(w), String(h)], { encoding: 'utf8' });
  if (r.status === 0 && existsSync(webp)) return { ext: 'webp', data: readFileSync(webp) };
  return { ext: 'png', data: png(rgba, w, h) };
}
const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = (b) => { let c = ~0; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
function png(rgba, w, h) {
  const chunk = (t, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length); b.write(t, 4, 'latin1'); d.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, 8 + d.length)), 8 + d.length); return b; };
  const head = Buffer.alloc(13); head.writeUInt32BE(w); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 6;
  const lines = Buffer.alloc((w * 4 + 1) * h); for (let y = 0; y < h; y++) rgba.copy(lines, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(lines, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

// -> [{ key: 'ground_city_winter', ext, data (Buffer), w, h, depth: { w, h, runs } }]. Kept in node_modules/.cache by content.
export function prebake() {
  const index = JSON.parse(readFileSync(path.join(ROOT, 'game/src/data/index.json'), 'utf8'));
  const cos = index.scenarios.map((s) => ({ id: s.id, vertical: s.vertical, tier: s.tier, company: s.company }));
  const cache = path.join(ROOT, 'node_modules/.cache/fde-prebaked'); mkdirSync(cache, { recursive: true });
  const dir = mkdtempSync(path.join(tmpdir(), 'fde-prebake-')), out = [];
  try {
    for (const place of [buildCity(cos), buildPark(cos)]) for (const season of SEASONS) {
      const g = bakeCity(place, season), key = `ground_${place.place}_${season}`, rgba = Buffer.from(g.data.buffer, g.data.byteOffset, g.data.byteLength);
      const id = path.join(cache, createHash('sha256').update(rgba).digest('hex').slice(0, 24)), had = ['webp', 'png'].find((e) => existsSync(`${id}.${e}`));
      const pic = had ? { ext: had, data: readFileSync(`${id}.${had}`) } : picture(rgba, g.w, g.h, dir, key);
      if (!had) writeFileSync(`${id}.${pic.ext}`, pic.data);
      out.push({ key, ...pic, w: g.w, h: g.h, depth: g.depth ? { w: g.depth.w, h: g.depth.h, runs: packRuns(g.depth.data) } : null });
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
  return out;
}
if (process.argv[1] === new URL(import.meta.url).pathname) for (const p of prebake()) console.log(p.key, p.w, p.h, p.ext, p.data.length, 'depth runs', p.depth?.runs.length);
