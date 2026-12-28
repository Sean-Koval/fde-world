// The colour of the light (game/src/world/mood.js): evenings never pass through brown, no step in the change from day to
// night, nights light enough to walk in, and every district's dark tells itself apart from its neighbour's.
import assert from 'node:assert/strict';
import { skyAt, mapTint, litAt, lateBy, moodK, moodAt, moodMap, glowTint, MOODS, MOOD_SPAN } from '../../game/src/world/mood.js';

const lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2], hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const SEASONS = ['spring', 'summer', 'fall', 'winter'], WEATHERS = ['clear', 'rain', 'snow', 'fog'];
assert.deepEqual(skyAt(0), [255, 255, 255], 'a clear noon is untouched');
for (const season of SEASONS) for (const weather of WEATHERS) for (const morning of [false, true]) {
  const at = (d) => skyAt(d, { season, weather, morning, heavy: true }), name = `${season} ${weather}${morning ? ' morning' : ''}`; let last = at(0);
  for (let d = 0.005; d <= 0.85; d += 0.005) {
    const c = at(d); for (let i = 0; i < 3; i++) { assert.ok(Math.abs(c[i] - last[i]) < 9, `${name}: the light jumps at ${d.toFixed(3)}`); assert.ok(c[i] >= 40 && c[i] <= 255, `${name}: ${c}`); }
    assert.ok(lum(c) <= lum(last) + 0.6, `${name}: it gets lighter as it gets darker, at ${d.toFixed(3)}`); last = c;
  }
  // the old night was [70, 86, 150]; nothing may be harder to see than that by more than a shade
  assert.ok(lum(at(0.78)) > lum([70, 86, 150]) * 0.92, `${name}: night is too dark, ${lum(at(0.78)).toFixed(0)}`);
}
// brown is a warm light with the blue gone and not much of anything left: once it is dim, blue must hold its own
for (let d = 0.46; d <= 0.6; d += 0.02) { const c = skyAt(d); assert.ok(c[2] > c[1], `dusk at ${d.toFixed(2)} is brown: ${c.map(Math.round)}`); }
for (let d = 0; d <= 0.24; d += 0.02) { const lawn = hex('#6bab4e').map((v, i) => v * skyAt(d)[i] / 255); assert.ok(lawn[1] > lawn[0] * 1.25, `the lawn is no longer green at ${d.toFixed(2)}`); }
assert.equal(litAt(0), 0); assert.equal(litAt(0.78), 1); assert.equal(moodK(0), 0); assert.equal(moodK(0.78), 1);
// the town lights up house by house, and every light is on by night
const late = Array.from({ length: 60 }, (_, i) => lateBy(i * 137, i * 61)); assert.ok(Math.max(...late) - Math.min(...late) > 0.09 && late.every((l) => l >= 0 && litAt(0.7 - l) === 1), 'lights come on in turn');
// the small map dims with the town, never past easy reading, and a clear noon leaves it alone
assert.deepEqual(mapTint(0), [255, 255, 255]); assert.ok(lum(mapTint(0.78)) > 160 && lum(mapTint(0.78)) < 200, 'the small map at night');
// neighbours differ
const night = skyAt(0.78), of = (m) => MOODS[m].night.map((v, i) => v * night[i]), far = (a, b) => Math.hypot(...of(a).map((v, i) => v - of(b)[i]));
for (const [a, b] of [['financial', 'civic'], ['civic', 'health'], ['financial', 'plaza'], ['plaza', 'health'], ['financial', 'insurance'], ['insurance', 'legal'], ['health', 'legal'], ['campus', 'park'], ['park', 'telecom'], ['telecom', 'power'], ['freight', 'retail'], ['retail', 'shore'], ['spire', 'yard'], ['yard', 'works']]) assert.ok(far(a, b) > 9, `${a} and ${b} look alike at night (${far(a, b).toFixed(1)})`);
for (const [k, m] of Object.entries(MOODS)) { assert.ok(lum(of(k)) > lum(night) * 0.93, `${k} is darker than the rest of town`); assert.ok(lum(m.lamp) > 170, `${k}'s lamps are dim`); assert.ok(glowTint(m.lamp) > 0); }
// the picture the night reads: every pixel in range, no hard edge between two districts
for (const [place, W, H] of [['city', 72, 58], ['park', 64, 50], ['spire', 40, 28], ['nowhere', 20, 20]]) {
  const m = moodMap(place, W, H); assert.equal(m.data.length, m.w * m.h * 4); let most = 0;
  for (let y = 0; y < m.h; y++) for (let x = 1; x < m.w; x++) for (let q = 0; q < 3; q++) most = Math.max(most, Math.abs(m.data[(y * m.w + x) * 4 + q] - m.data[(y * m.w + x - 1) * 4 + q]));
  assert.ok(most / 255 * MOOD_SPAN < 0.12, `${place}: a hard edge in the light`);
}
assert.equal(moodAt('city', 10, 14), MOODS.financial); assert.equal(moodAt('city', 60, 49), MOODS.legal); assert.equal(moodAt('docks'), MOODS.docks);
console.log('light: 32 skies, smooth and never brown; ' + Object.keys(MOODS).length + ' moods, all apart from their neighbours');
