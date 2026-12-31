// The colour of the light, everywhere outdoors. One table of skies (what the hour, the season and the weather do to every
// colour) and one of moods (how each district leans that light its own way after sunset, and what its lamps and windows look
// like). The city, the side areas and the street seen from an office window all read it from here. Pure: no Phaser.
//
//   skyAt(dark, { season, weather, heavy, morning }) -> [r, g, b]   what the scene is multiplied by, 0..255
//   litAt(dark)      how far the lamps and windows are up, 0..1
//   lateBy(x, y)     how much darker it has to be before the light at x, y comes on
//   moodK(dark)      how much of a place's own mood shows: none by day, all of it by night
//   moodAt(place, tx, ty) -> { night: [r, g, b] multipliers round 1, lamp: [r, g, b], glass: 0xrrggbb }
//   moodMap(place, W, H) -> { w, h, data } a tiny picture of the moods, blended where two meet (light.js reads it)

// Each sky is a row of stops: how dark it is (City.darkness(), 0 noon .. 0.78 night), then the light's colour. The evening
// goes gold, rose, violet, blue: never through brown, which is where warm light plus grey takes every colour at once.
const NIGHT = [74, 93, 160], DEEP = [66, 85, 150];
const SKIES = {
  evening: [[0, 255, 255, 255], [0.1, 255, 241, 212], [0.22, 255, 222, 180], [0.34, 246, 194, 172], [0.46, 200, 156, 178], [0.6, 126, 126, 172], [0.78, ...NIGHT], [0.85, ...DEEP]],
  morning: [[0, 255, 255, 255], [0.1, 255, 246, 226], [0.24, 255, 224, 198], [0.36, 236, 192, 194], [0.48, 184, 160, 200], [0.6, 128, 128, 188], [0.78, ...NIGHT], [0.85, ...DEEP]],
  fog: [[0, 240, 243, 246], [0.12, 232, 232, 232], [0.3, 222, 200, 196], [0.46, 178, 160, 178], [0.6, 130, 126, 172], [0.78, 80, 96, 152], [0.85, 72, 88, 142]],
  rain: [[0, 206, 218, 230], [0.12, 184, 200, 220], [0.3, 176, 184, 208], [0.48, 138, 140, 184], [0.6, 108, 114, 172], [0.78, 72, 90, 158], [0.85, 64, 84, 150]],
};
// Seasons lean the same skies: autumn evenings glow, a snowy night is deeper and bluer so the snow keeps its shape and the
// lamps have something to light up.
const SEASON = { spring: [[1, 1, 1], [1, 1.02, 1.02]], summer: [[1, 1, 1], [1, 1, 1]], fall: [[1, 0.985, 0.94], [1.02, 1.0, 0.97]], winter: [[0.95, 0.965, 1.1], [0.88, 0.95, 0.97]] };
const mix = (a, b, k) => a + (b - a) * k, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
function along(stops, d) {
  let i = 1; while (i < stops.length - 1 && d > stops[i][0]) i++;
  const a = stops[i - 1], b = stops[i], k = clamp((d - a[0]) / (b[0] - a[0]));
  return [1, 2, 3].map((n) => mix(a[n], b[n], k));
}
export const litAt = (dark) => clamp((dark - 0.22) / 0.35);
// How much later than the first one this light comes on: nobody switches a whole town on at once. All are on long before night.
export const lateBy = (x, y, most = 0.13) => { const h = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return (h - Math.floor(h)) * most; };
export const moodK = (dark) => smooth(0.2, 0.7, dark);
export function skyAt(dark, { season = 'summer', weather = 'clear', heavy = false, morning = false } = {}) {
  const d = clamp(dark, 0, 0.85), eve = along(SKIES[weather === 'rain' || weather === 'fog' ? weather : morning ? 'morning' : 'evening'], d), k = smooth(0.1, 0.6, d), lean = SEASON[season] || SEASON.summer;
  // season by day only shows with the light getting low (a clear noon stays untouched, and costs nothing to draw)
  const day = smooth(0, 0.12, d);
  let c = eve.map((v, i) => v * mix(mix(1, lean[0][i], day), lean[1][i], k));
  const low = 1 - smooth(0.2, 0.5, d);
  if (weather === 'snow') c = [c[0] * mix(1, 0.94, low), c[1] * mix(1, 0.965, low), c[2]];
  if (heavy && weather === 'rain') c = c.map((v) => v * mix(1, 0.93, low));
  return c.map((v) => Math.min(255, v));
}

// night: the lean of the dark, round 1; places with dark ground (grass, cinders, old stone) are lifted a little, so you can see where you walk.
// lamp: the light its lamps throw. glass: what its lit windows are tinted with.
const mood = (night, lamp, glass) => ({ night, lamp, glass });
export const MOODS = {
  plaza: mood([1.2, 1.05, 0.96], [255, 204, 126], 0xffe6b4),        // the warm middle of town
  civic: mood([1.0, 1.08, 1.06], [255, 218, 150], 0xfff0c8),        // limestone under a clear sky
  financial: mood([0.86, 1.02, 1.07], [236, 224, 196], 0xdcecff),   // steel and white light
  health: mood([0.82, 1.16, 1.02], [232, 236, 206], 0xe2fff2),       // mint and clean
  insurance: mood([1.21, 1.03, 0.93], [255, 190, 112], 0xffdca0),    // brick and embers
  legal: mood([1.12, 0.94, 1.05], [255, 184, 104], 0xffd292),         // plum and brass
  avenue: mood([1.02, 1.02, 1.02], [255, 206, 132], 0xffe6b4),
  park: mood([0.97, 1.17, 1.02], [255, 210, 138], 0xffe6b4),        // green dark under the trees
  campus: mood([1.24, 1.0, 1.0], [255, 200, 124], 0xffdca0),
  telecom: mood([0.84, 1.05, 1.08], [214, 226, 224], 0xd6ecff),
  power: mood([0.98, 1.19, 0.94], [250, 228, 160], 0xf8f6cc),
  retail: mood([1.24, 0.97, 1.02], [255, 192, 140], 0xffdcc0),
  freight: mood([1.18, 1.05, 0.88], [255, 178, 92], 0xffd08c),
  shore: mood([0.92, 1.06, 1.02], [255, 200, 118], 0xffe0a4),
  spire: mood([1.28, 1.19, 1.14], [246, 210, 178], 0xffe6b4),
  yard: mood([1.2, 1.16, 0.98], [255, 186, 100], 0xffd69a),
  docks: mood([0.96, 1.15, 1.06], [255, 184, 98], 0xffd898),
  works: mood([1.02, 1.16, 1.14], [250, 222, 176], 0xf4f2e2),
};
// Which mood a tile is in. Wider and simpler than the paving's districts (ground/index.js): light does not stop at a kerb.
const PLACES = {
  city: (x, y) => { const b = x < 22.5 ? 0 : x < 48.5 ? 1 : 2; return y < 17 ? ['financial', 'civic', 'health'][b] : y < 37 ? ['financial', 'plaza', 'health'][b] : ['insurance', 'insurance', 'legal'][b]; },
  park: (x, y) => (y >= 41 ? 'shore' : y <= 17 ? (x < 21 ? 'campus' : x > 42 ? 'telecom' : 'park') : x > 43 && y >= 22 && y <= 31 ? 'power' : y >= 31 ? (x < 22 ? 'freight' : x <= 46 ? 'retail' : 'shore') : 'park'),
};
const nameAt = (place, x, y) => (PLACES[place] ? PLACES[place](x, y) : MOODS[place] ? place : 'plaza');
export const moodAt = (place, x = 0, y = 0) => MOODS[nameAt(place, x, y)];
// One pixel to `step` tiles, each the average of the moods round it, so walking from one to the next is a slow change.
export const MOOD_STEP = 2, MOOD_SPAN = 2; // a byte of 255 stands for a multiplier of 2
export function moodMap(place, W, H, { x0 = 0, y0 = 0, step = MOOD_STEP, reach = 3 } = {}) {
  const w = Math.max(1, Math.ceil(W / step)), h = Math.max(1, Math.ceil(H / step)), data = new Uint8ClampedArray(w * h * 4);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const s = [0, 0, 0]; let n = 0;
    for (let b = -reach; b <= reach; b++) for (let a = -reach; a <= reach; a++) {
      const x = clamp(x0 + (i + a + 0.5) * step, x0, x0 + W - 1), y = clamp(y0 + (j + b + 0.5) * step, y0, y0 + H - 1), m = moodAt(place, x, y).night; n++;
      for (let q = 0; q < 3; q++) s[q] += m[q];
    }
    for (let q = 0; q < 3; q++) data[(j * w + i) * 4 + q] = Math.round(s[q] / n / MOOD_SPAN * 255);
    data[(j * w + i) * 4 + 3] = 255;
  }
  return { w, h, data };
}
// How a lamp's picture (drawn amber, assets.js fx_glow) is tinted to throw `lamp`.
export const glowTint = (lamp) => { const k = [1, 255 / 214, 255 / 150], c = lamp.map((v, i) => Math.min(255, Math.round(v * k[i]))); return (c[0] << 16) | (c[1] << 8) | c[2]; };
// A small map at this hour: the sky's colour at half strength, so the map is not the brightest thing in the night and its names stay easy to read.
export const mapTint = (dark, sky) => skyAt(dark, sky).map((v) => Math.round(255 - (255 - v) * 0.5));
