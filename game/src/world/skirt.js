// The skirt round every outdoor side zone (the Spire, the Integration Yard, Decomposition Docks, Blueprint Works).
// Pure: no Phaser, so tests/world/skirt.test.mjs can check it in node; Zone.js draws it.
//
// A zone is 40 x 28 tiles. When the window is taller or wider than that at the zone's zoom (a tall panel, a wide
// monitor, a phone on its side), the camera used to show the game's background round the map: black bands top and
// bottom or at the sides, with the tree line running off the top into black. The skirt carries the map on past its
// edges instead: each edge tile repeats outward (grass stays grass, water stays water, a road or rail bed that leaves
// the map keeps going), with trees scattered on the grass. Nothing out there is walkable: physics stays the map's.
export const T = 16;
export const SKIRT = { cols: 24, rows: 14 };     // covers a 2816 x 896 view at zoom 2, more at closer zooms

// The tile name past the edge: the nearest edge tile of the map (ground is the zone's [y][x] array of names).
export function skirtName(ground, x, y) {
  const H = ground.length, W = ground[0].length;
  return ground[Math.max(0, Math.min(H - 1, y))][Math.max(0, Math.min(W - 1, x))];
}
export const isGrass = (n) => typeof n === 'string' && n.startsWith('grass');

// Trees on the skirt's grass, scattered about one in six tiles: never on anything but grass, never next to a tile that
// isn't grass (a road, the water, a rail bed), never on or right beside the map (its own edge props live there).
export function skirtTrees(ground, hash) {
  const H = ground.length, W = ground[0].length, out = [], taken = new Set();
  for (let y = -SKIRT.rows; y < H + SKIRT.rows; y++) for (let x = -SKIRT.cols; x < W + SKIRT.cols; x++) {
    if (x >= -1 && x <= W && y >= -1 && y <= H) continue;
    let ok = true;
    for (let dy = -1; dy <= 1 && ok; dy++) for (let dx = -1; dx <= 1 && ok; dx++) if (!isGrass(skirtName(ground, x + dx, y + dy))) ok = false;
    if (!ok || hash(x + 1000, y + 1000) % 6) continue;
    if ([-1, 0, 1].some(dy => [-1, 0, 1].some(dx => taken.has(`${x + dx},${y + dy}`)))) continue;
    taken.add(`${x},${y}`);
    out.push({ name: hash(x, y) % 2 ? 'tree_pine' : 'tree_round', tx: x, ty: y, x: x * T + 8, y: y * T + 15 });
  }
  return out;
}

// Rails that leave the map run on straight through the skirt (rails: [[x, y]] tile cells inside the map).
export function skirtRails(rails, W, H) {
  const set = new Set(rails.map(([x, y]) => `${x},${y}`)), out = rails.slice();
  const add = (x, y) => { const k = `${x},${y}`; if (!set.has(k)) { set.add(k); out.push([x, y]); } };
  for (const [x, y] of rails) {
    if (y === 0) for (let k = 1; k <= SKIRT.rows; k++) add(x, -k);
    if (y === H - 1) for (let k = 1; k <= SKIRT.rows; k++) add(x, H - 1 + k);
    if (x === 0) for (let k = 1; k <= SKIRT.cols; k++) add(-k, y);
    if (x === W - 1) for (let k = 1; k <= SKIRT.cols; k++) add(W - 1 + k, y);
  }
  return out;
}

// The zoom a side zone uses: the given one, one step closer while the view would still overrun the skirt.
export function skirtZoom(width, height, zoom, W = 40, H = 28) {
  let z = zoom;
  while (z < 8 && (width / z > (W + 2 * SKIRT.cols) * T || height / z > (H + 2 * SKIRT.rows) * T)) z++;
  return z;
}
