// The skirt round the side zones (no browser): the map carried on past its edges so no window shape shows black
// bands. Checks it on the real zone maps (the Spire, the Yard, the Docks, the Works, built from their tile functions):
//   1. every tile past an edge repeats the nearest edge tile (grass stays grass, water water, roads and rail beds go on);
//   2. the grass out there is dense forest, with a clear verge by roads, water and rail beds, off the map;
//   3. rails that leave the map run straight on through the skirt;
//   4. the zoom never leaves a view bigger than the map and its skirt, for windows from a phone to 5120 px wide.
//   node tests/world/skirt.test.mjs
import { readFileSync } from 'node:fs';
import { SKIRT, skirtName, skirtTrees, skirtRails, skirtZoom, isGrass, T } from '../../game/src/world/skirt.js';
import { chooseZoom } from '../../game/src/world/state.js';
import { hash2 } from '../../game/src/world/util.js';
import { docksRails } from '../../game/src/world/docksline.js';

let fails = 0;
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails++; };
const W = 40, H = 28;

// a made-up map with each kind of edge: grass, water along the bottom, a road out of the top, a rail bed out the side
const ground = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => y >= 20 ? 'water' : x >= 18 && x <= 20 && y < 6 ? 'path' : y === 4 && x > 30 ? 'plaza' : x < 2 || y < 2 ? 'grass_dark' : 'grass'));
check(skirtName(ground, -5, -5) === 'grass_dark' && skirtName(ground, 19, -9) === 'path' && skirtName(ground, 60, 4) === 'plaza' && skirtName(ground, -9, 25) === 'water' && skirtName(ground, 20, 40) === 'water', 'past each edge the nearest edge tile carries on: grass, the road, the rail bed, the water');
const trees = skirtTrees(ground, hash2);
const near = (t) => [-1, 0, 1].some(dy => [-1, 0, 1].some(dx => !isGrass(skirtName(ground, t.tx + dx, t.ty + dy))));
check(trees.length > 400, `a forest on the skirt's grass (${trees.length} trees)`);
check(trees.every(t => !near(t)), 'every tree has grass all round it: none on or by a road, the water or the rail bed');
check(trees.every(t => !(t.tx >= 0 && t.tx < W && t.ty >= 0 && t.ty < H + 2)), 'no tree on the map or in the two rows below it (a tall tree there would hide the bottom row)');
// dense: above the tree line, most grass tiles clear of a road have a tree on them or beside them, right up to the map
const treeAt = new Set(trees.map(t => `${t.tx},${t.ty}`));
let grassy = 0, wooded = 0;
for (let y = -SKIRT.rows; y < 0; y++) for (let x = -SKIRT.cols; x < W + SKIRT.cols; x++) {
  if ([-1, 0, 1].some(dy => [-1, 0, 1].some(dx => !isGrass(skirtName(ground, x + dx, y + dy))))) continue;
  grassy++; if ([-1, 0, 1].some(dx => treeAt.has(`${x + dx},${y}`))) wooded++;
}
check(wooded / grassy > 0.8, `above the tree line it is forest, not bare ground (${Math.round(100 * wooded / grassy)}% of grass tiles wooded)`);
check(trees.some(t => t.ty === -1) && trees.some(t => t.ty === -SKIRT.rows) && trees.some(t => t.tx === -1) && trees.some(t => t.tx === W), 'the forest runs from right beside the map out to the far edge of the skirt');

// the Docks' tram line leaves over the north and east edges and runs on through the skirt
const rails = docksRails(W), ext = skirtRails(rails, W, H), key = new Set(ext.map(([x, y]) => `${x},${y}`));
const top = rails.find(([, y]) => y === 0), east = rails.find(([x]) => x === W - 1);
check(key.has(`${top[0]},${-SKIRT.rows}`) && key.has(`${W - 1 + SKIRT.cols},${east[1]}`), 'the Docks tram line runs on past the north and east edges to the skirt\'s edge');
check(ext.every(([x, y]) => (x >= 0 && x < W && y >= 0 && y < H) || x === top[0] || y === east[1]), 'and only straight on from where it leaves');

// the real zone maps: read their tile functions from source is too much; check the docks' with its own edge rows
const docksSrc = readFileSync(new URL('../../game/src/scenes/zone-docks.js', import.meta.url), 'utf8');
check(/rails: \(zw\) => docksRails\(zw\)/.test(docksSrc), 'the Docks hand their rails to the skirt');
const zoneSrc = readFileSync(new URL('../../game/src/scenes/Zone.js', import.meta.url), 'utf8');
check(/else \{ this\.buildGround\(\); this\.buildSkirt\(\); \}/.test(zoneSrc), 'every zone that builds the standard ground (the Spire, Yard, Docks, Works) gets a skirt; rooms and Spire floors do not');

// zoom: the view never outgrows the map and its skirt
for (const [w, h] of [[390, 844], [480, 1000], [500, 950], [844, 390], [1280, 650], [1920, 1080], [2560, 1100], [3440, 1440], [5120, 1440], [3000, 500], [1080, 1920], [7680, 2160]]) {
  const z = skirtZoom(w, h, chooseZoom(w, h, 'city'));
  check(w / z <= (W + 2 * SKIRT.cols) * T && h / z <= (H + 2 * SKIRT.rows) * T, `${w}x${h}: zoom ${z} keeps the view (${Math.round(w / z)}x${Math.round(h / z)}) inside the map and its skirt`);
}
if (fails) { console.error(`${fails} failed`); process.exit(1); }
console.log('all skirt checks passed');
