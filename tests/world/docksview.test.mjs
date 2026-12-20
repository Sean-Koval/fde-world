// Decomposition Docks' camera (no browser): on short, wide windows the Docks used to show a strip about 13 rows tall
// of their 28, cut off at the top and the bottom; then on tall or wide windows the map sat in black bands. This
// checks, for the window sizes people play at, that the zone picks a zoom that fits the harbour scene and fills the
// height, that the skirt past the map's edges covers whatever view is left (no black bands), and that standing on the
// quay shows the quay's top row down to the ship's keel, with the player clear of the top of the screen.
//   node tests/world/docksview.test.mjs
import { docksZoom, docksLean, docksViewTop, MAP_H, MAP_W, SCENE_TOP, SCENE_H, T, SKIRT, skirtTile, skirtTrees } from '../../game/src/world/docksview.js';
import { hash2 } from '../../game/src/world/util.js';
import { chooseZoom } from '../../game/src/world/state.js';
import { readFileSync } from 'node:fs';

// zone-docks.js draws with Phaser, so read its quay and ship rows from the source rather than importing it
const SRC = readFileSync(new URL('../../game/src/scenes/zone-docks.js', import.meta.url), 'utf8');
const q = SRC.match(/export const QUAY = \{ x0: (\d+), x1: (\d+), y0: (\d+), y1: (\d+) \}/);
const QUAY = { y0: +q[3], y1: +q[4] };
const KEEL = +SRC.match(/const SHIP = \{[^}]*bottom: (\d+) \* T/)[1] * 16;

let fails = 0;
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails++; };

check(SCENE_TOP === QUAY.y0 * T, `the harbour scene starts at the quay's top row (${SCENE_TOP / T} vs ${QUAY.y0})`);
const sizes = [[1280, 650], [1366, 700], [1280, 720], [1440, 760], [1536, 750], [1280, 800], [1920, 900], [1920, 1080], [2560, 1300], [2560, 1440], [3440, 1440], [5120, 1440], [3840, 2160], [1080, 1920], [900, 950], [1024, 600], [390, 844], [844, 390], [768, 1024], [1024, 1366]];
for (const [w, h] of sizes) {
  const city = chooseZoom(w, h, 'city'), z = docksZoom(h, city), vh = h / z;
  check(Number.isInteger(z) && z >= 2 && (z <= Math.max(2, city) || h / (z - 1) > MAP_H), `${w}x${h}: zoom ${z} (city ${city}) is a whole step, never below 2, above the city's only to fill the height`);
  // no black bands: the skirt reaches past every edge of the view, wherever the camera sits
  const vw = w / z;
  check(vw <= MAP_W + 2 * SKIRT.cols * T && vh <= MAP_H + 2 * SKIRT.rows * T, `${w}x${h}: the skirt covers the whole view (${vw | 0}x${vh | 0}), no black at any edge`);
  if (h / (z + 1) >= SCENE_H) check(vh <= MAP_H, `${w}x${h}: the view (${vh | 0} px) is no taller than the map when a closer zoom still fits the harbour`);
  if (h / 2 >= SCENE_H) {
    check(vh >= SCENE_H, `${w}x${h}: the view (${vh | 0} px) fits the quay and the harbour (${SCENE_H} px)`);
    // standing anywhere on the quay, the quay's top row and the ship's keel are both on screen, and you're not at the top
    let worst = null;
    for (let py = (QUAY.y0 + 1) * T; py <= (QUAY.y1 + 1) * T; py += 4) {
      const top = docksViewTop(py, vh), bottom = top + vh;
      const ok = top <= SCENE_TOP + 4 && bottom >= KEEL && py - top >= 40 && py <= bottom - 16;
      if (!ok && !worst) worst = { py, top: Math.round(top), bottom: Math.round(bottom) };
    }
    check(!worst, `${w}x${h}: on the quay you see the office's quay and the ship's keel together${worst ? ` (not at y ${worst.py}: view ${worst.top}-${worst.bottom})` : ''}`);
  }
}
// the old bug, for the record: the city's zoom on a 1280x650 window shows 217 px of the 448 px map
check(650 / chooseZoom(1280, 650, 'city') < SCENE_H && 650 / docksZoom(650, chooseZoom(1280, 650, 'city')) >= SCENE_H, '1280x650: the city zoom cut the harbour off; the Docks zoom fits it');
// the lean: none on the grass up top (you came in from the city), and it never pushes you off the top of the view
check(docksLean(2 * T, 325) === 0 && docksLean(4 * T, 325) === 0, 'no lean on the path in from the city');
for (const vh of [217, 300, 325, 350, 400, 450]) for (let py = 0; py <= MAP_H; py += 8) {
  const top = docksViewTop(py, vh);
  if (py - top < Math.min(40, vh / 2 - 12) && top > 0) { check(false, `view ${vh}: player at ${py} too near the top (${py - top} px)`); break; }
}
check(true, 'the lean keeps the player at least 40 px below the top of the view');
// the skirt: land above the water line, water below it, the Harbor Park path carried on east; trees only on land,
// off the path, never touching the map
check(skirtTile(-3, 27) === 'water' && skirtTile(45, 18) === 'water' && skirtTile(-5, 17) === 'grass_dark' && skirtTile(10, -4) === 'grass_dark', 'the skirt carries the water and the land on past the edges');
check([12, 13, 14].every(y => skirtTile(40, y) === 'path' && skirtTile(60, y) === 'path') && skirtTile(-2, 13) !== 'path', 'the Harbor Park path carries on east, not west');
const trees = skirtTrees(hash2);
const badTree = trees.filter(t => skirtTile(t.tx, t.ty) !== 'grass_dark' || [-1, 0, 1].some(d => skirtTile(t.tx, t.ty + d) === 'path') || (t.tx >= -1 && t.tx <= 40 && t.ty >= -1) || t.ty >= 17);
check(trees.length > 40 && badTree.length === 0, `skirt trees stand on land, off the path, clear of the map (${trees.length})`);
if (fails) { console.error(`${fails} failed`); process.exit(1); }
console.log('all docks view checks passed');
