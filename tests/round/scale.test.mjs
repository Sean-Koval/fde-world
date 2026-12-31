// The interface grows in steps on a big window (game/src/ui/scale.js): which step each screen gets, and that no stylesheet
// measures the window behind its back.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { scaleFor } from '../../game/src/ui/scale.js';
const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../game/src');

for (const [w, h, k] of [[1280, 800, 1], [1366, 768, 1], [1440, 900, 1], [1536, 864, 1], [1680, 1050, 1], [1920, 1080, 1.25], [1920, 950, 1.25], [2560, 1080, 1.25], [2560, 1300, 1.5], [2560, 1440, 1.5], [3440, 1440, 1.5], [5120, 1440, 1.5], [3840, 2160, 2], [5120, 2880, 3], [390, 844, 1], [844, 390, 1]]) assert.equal(scaleFor(w, h), k, `${w} x ${h}`);
for (let w = 320; w < 6000; w += 70) for (let h = 320; h < 3400; h += 70) { const k = scaleFor(w, h); assert.ok(k === 1 || (w / k >= 1400 && h / k >= 760), `${w} x ${h} at ${k} leaves a laptop's worth of room`); }

const files = d => readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? files(path.join(d, e.name)) : [path.join(d, e.name)]);
const bad = [];
for (const f of files(SRC)) {
  if (!/\.(css|js)$/.test(f) || /[\\/]data[\\/]/.test(f)) continue;
  readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
    const code = line.replace(/\/\*.*?\*\//g, '').replace(/^\s*(\/\/|\*).*$/, '').replace(/@media[^{]*\{/g, ''); // a window's real size is what @media asks about
    const css = f.endsWith('.css') ? /(^|[^\w-])\d+(\.\d+)?d?(vw|vh)\b/.test(code) && !/in place of/.test(code) : /(width|height|min\(|max\(|margin|padding|top|left)[^;`]*\d(vw|vh)\b/.test(code);
    if (css) bad.push(`${path.relative(SRC, f)}:${i + 1}`);
  });
}
assert.deepEqual(bad, [], 'write calc(90 * var(--vh)), not 90vh: inside a zoomed layer 90vh is taller than the window');
console.log('ok   the interface: a step for every screen, at least a laptop of room at each, and no style that skips it');
