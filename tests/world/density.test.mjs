// Art density (docs/ART_CONTRACT.md): the canvas and camera zoom picked for a window, and the atlases' metadata.
import { readFileSync } from 'node:fs';
import { viewScale, cssZoom } from '../../game/src/world/state.js';
let n = 0, bad = 0;
const check = (ok, msg) => { n++; if (!ok) { bad++; console.log('FAIL', msg); } };
const sizes = [[390, 844], [844, 390], [768, 1024], [1280, 650], [1280, 800], [1366, 700], [1440, 815], [1536, 730], [1920, 950], [2560, 1300], [3440, 1350], [1920, 1080], [360, 740]];
for (const [w, h] of sizes) for (const dpr of [1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3]) {
  const v = viewScale(w, h, dpr), css = v.zoom / v.px, want = cssZoom(w, h), px = w * h * v.px * v.px;
  check(Number.isInteger(v.zoom) && v.zoom % 2 === 0 && v.zoom >= 2, `${w}x${h}@${dpr}: an even whole zoom (${v.zoom})`);
  check(css >= want * 0.79 && css <= want * 1.21, `${w}x${h}@${dpr}: a unit is about ${want} CSS px (${css.toFixed(2)})`);
  check(px < 9.1e6, `${w}x${h}@${dpr}: the canvas stays drawable (${(px / 1e6).toFixed(1)} M pixels)`);
  check(v.smooth || Math.abs(dpr / v.px - Math.round(dpr / v.px)) < 1e-9, `${w}x${h}@${dpr}: a canvas smaller than the screen is enlarged by a whole number`);
}
for (const k of ['props', 'buildings']) {
  const j = JSON.parse(readFileSync(new URL(`../../game/src/assets/${k}.json`, import.meta.url), 'utf8'));
  const png = readFileSync(new URL(`../../game/src/assets/${k}.png`, import.meta.url)), W = png.readUInt32BE(16), H = png.readUInt32BE(20), D = j._meta.density;
  check(D === 2, `${k}: a 2x sheet`);
  for (const [name, f] of Object.entries(j.frames)) {
    check([f.x, f.y, f.w, f.h].every(Number.isInteger) && (f.x + f.w) * D <= W && (f.y + f.h) * D <= H, `${k}/${name}: whole units, inside the sheet`);
    const base = name.includes('@') ? j.frames[name.split('@')[0]] : null;
    if (name.includes('@')) check(base && base.w === f.w && base.h === f.h, `${k}/${name}: the same size as its summer frame`);
  }
}
console.log(bad ? `${bad} of ${n} density checks failed` : `density: all ${n} checks passed`);
process.exit(bad ? 1 : 0);
