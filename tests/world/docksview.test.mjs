// Decomposition Docks' camera and its quay (no browser). The Docks have been wrong three ways: a strip of the map cut
// off at the top and the bottom, then black bands round it on big windows, then a camera that dropped half a window as
// you came down the stairs and held you at the top edge, over a quay with something standing every few steps. This
// checks, for the window sizes people play at, that the zone uses the city's zoom, that the skirt covers whatever the
// view sees past the map, that you stay near the middle of the window wherever you walk, and that the quay's walking
// lanes are clear.   node tests/world/docksview.test.mjs
import { docksLean, docksViewTop, MAP_H, MAP_W, SCENE_TOP, FOOTROOM, T } from '../../game/src/world/docksview.js';
import { PACE } from '../../game/src/world/camera.js';
import { SKIRT, skirtZoom } from '../../game/src/world/skirt.js';
import { cssZoom } from '../../game/src/world/state.js';
import { QUAY, SHIP, OFFICE, HAND, YARD, DOCKS_TERRAIN, BODIES, docksProps, docksSolids } from '../../game/src/world/docksmap.js';

let fails = 0;
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails++; };

check(SCENE_TOP === QUAY.y0 * T, `the harbour scene starts at the quay's top row (${SCENE_TOP / T} vs ${QUAY.y0})`);
const sizes = [[1280, 650], [1366, 700], [1280, 720], [1440, 760], [1536, 750], [1280, 800], [1920, 900], [1920, 1080], [2560, 1300], [2560, 1440], [3440, 1440], [5120, 1440], [3840, 2160], [1080, 1920], [900, 950], [1024, 600]];
for (const [w, h] of sizes) {
  const city = cssZoom(w, h), z = skirtZoom(w, h, city), vh = h / z, vw = w / z;
  check(z === city || w / city > MAP_W + 2 * SKIRT.cols * T || h / city > MAP_H + 2 * SKIRT.rows * T, `${w}x${h}: the Docks use the city's zoom (${z}, city ${city}), not a closer one`);
  check(vw <= MAP_W + 2 * SKIRT.cols * T && vh <= MAP_H + 2 * SKIRT.rows * T && (vh > MAP_H + FOOTROOM ? (MAP_H + FOOTROOM + vh) / 2 : MAP_H + FOOTROOM) <= MAP_H + SKIRT.rows * T, `${w}x${h}: the skirt covers the whole view (${vw | 0}x${vh | 0}), no black at any edge`);
  if (vh >= MAP_H) continue;
  // anywhere from the promenade to the end of the long pier: near the middle of the window, unless the map's top edge
  // stops the view, and never at its bottom
  let worst = null;
  for (let py = 5 * T; py <= 26 * T; py += 4) { const top = docksViewTop(py, vh), at = (py - top) / vh; if (at > 0.7 || (top > 0 && at < 0.38)) worst ||= `y ${py}: ${(at * 100).toFixed(0)}% down`; }
  check(!worst, `${w}x${h}: you stay near the middle of the window from the promenade to the pier's end${worst ? ` (${worst})` : ''}`);
  // the camera keeps your pace: no step of yours moves it by much more than the step
  let jump = 0; for (let py = 0; py < MAP_H; py++) jump = Math.max(jump, docksViewTop(py + 1, vh) - docksViewTop(py, vh));
  check(jump <= PACE + 1e-6, `${w}x${h}: the view never moves faster than ${PACE} times your walk (${jump.toFixed(2)})`);
  const pier = docksViewTop(21 * T, vh); check(pier + vh >= SHIP.bottom, `${w}x${h}: by the gangway you see the ship down to her keel`);
}
check(docksLean(2 * T, 325) === 0 && docksLean(5 * T, 325) === 0, 'no lean on the path in from the city');

// The quay's lanes: nothing stands in them (props' feet, buildings and people who stay put).
const props = docksProps(), rects = [...props.map(p => { const [w, h] = BODIES[p.name] || [8, 6]; return { n: p.name, x: p.x - w / 2, y: p.y - h, w, h }; }), ...Object.entries(docksSolids()).map(([n, r]) => ({ n, ...r }))];
const lanes = { 'from the stairs down to the long pier': [18, 10, 21, 15], 'along the front, office to crane': [10, 12, 28, 13], 'in front of the market and on to Harbor Park': [22, 12, 39, 13], 'in front of the Harbour Master\'s door': [(OFFICE.cx / T | 0) - 1, 14, (OFFICE.cx / T | 0) + 1, 15] };
for (const [name, [x0, y0, x1, y1]] of Object.entries(lanes)) {
  const hit = rects.filter(r => r.x < (x1 + 1) * T - 1 && r.x + r.w > x0 * T + 1 && r.y < (y1 + 1) * T - 1 && r.y + r.h > y0 * T + 1).map(r => r.n);
  check(!hit.length, `the lane ${name} is clear${hit.length ? `: ${hit.join(', ')}` : ''}`);
}
const onQuay = props.filter(p => p.ty >= QUAY.y0 && p.ty <= QUAY.y1 && DOCKS_TERRAIN.style[p.ty][p.tx] === 'quay');
check(onQuay.length <= 16, `the quay holds a few groups, not a scatter (${onQuay.length} things, 16 at most)`);
check(HAND.y > 14 * T, 'Marlo stands by the pier, out of the lane');
check(YARD.y - BODIES.cutyard[1] > 14 * T && YARD.x - BODIES.cutyard[0] / 2 - (HAND.x + 5) >= 12, 'the cutting yard keeps out of the lane, with room to walk between it and Marlo');
if (fails) { console.error(`${fails} failed`); process.exit(1); }
console.log('all docks view checks passed');
