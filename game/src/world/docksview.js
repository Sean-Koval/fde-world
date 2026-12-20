// How the camera frames Decomposition Docks (no Phaser here, so tests/world/docksview.test.mjs can check it in node).
//
// The Docks are a tall map: the path in from the city at the top, the quay with the Harbour Master's office and the
// crane in the middle, and the harbour with the piers and the ship below it. At the city's zoom a short, wide window
// (a laptop at 125-150% scaling, or the Claude desktop app) shows only a strip about 13 rows tall of the 28, so the
// map looked cut off at the top and the bottom and you never saw the office and the ship together.
//
// So the Docks pick their own zoom: the biggest whole step, up to the city's, that still fits the harbour scene (the
// top of the quay down to the bottom edge), never below 2, and one step closer when that would leave the view taller
// than the map. Whatever view that leaves can still be wider or taller than the map (a wide monitor, a tall panel),
// so the land and the water carry on past the map's edges (the skirt): no black bands at any window shape. And when
// you're down on the quay the camera leans south, so the ship and piers stay in view with you, while keeping you clear
// of the top of the screen.
export const T = 16;
export const MAP_H = 28 * T;              // rows in every zone (Zone.js ZH)
export const SCENE_TOP = 9 * T;           // the quay's top row (zone-docks.js QUAY.y0)
export const SCENE_H = MAP_H - SCENE_TOP; // the harbour scene: quay, office, crane, piers, ship, water
const MIN_ZOOM = 2;

export function docksZoom(height, cityZoom) {
  let z = MIN_ZOOM;
  for (let k = Math.max(MIN_ZOOM, cityZoom); k >= MIN_ZOOM; k--) if (height / k >= SCENE_H) { z = k; break; }
  while (height / z > MAP_H && height / (z + 1) >= SCENE_H && z < 6) z++;   // fill the height rather than band it
  return z;
}

// The skirt: tiles past the map's edges, so a view bigger than the map shows more land and water, never black.
// Wide enough for a 5120 px window at zoom 4 and a portrait monitor; the night shade covers it too (Zone.js).
export const MAP_W = 40 * T;
export const SKIRT = { cols: 24, rows: 14 };
const WATER_ROW = 18, PARK_ROWS = [12, 14];      // zone-docks.js QUAY.y1 + 1 and HARBOR_PARK rows
export function skirtTile(x, y) {
  if (y >= WATER_ROW) return 'water';
  if (x >= 40 && y >= PARK_ROWS[0] && y <= PARK_ROWS[1]) return 'path';   // the path on east to Harbor Park
  return 'grass_dark';
}
// A few trees on the skirt's land: every third tile or so, never on the path, the row by the water or a tile
// touching the map (the map's own edge props live there).
export function skirtTrees(hash) {
  const out = [];
  for (let y = -SKIRT.rows; y < WATER_ROW - 1; y++) for (let x = -SKIRT.cols; x < 40 + SKIRT.cols; x++) {
    if (x >= -1 && x <= 40 && y >= -1) continue;                     // the map and the tiles beside it
    if (skirtTile(x, y) !== 'grass_dark' || skirtTile(x, y + 1) === 'path' || skirtTile(x, y - 1) === 'path') continue;
    if ((x + y) % 2 || hash(x + 1000, y + 1000) % 5) continue;
    if (out.some(t => Math.abs(t.tx - x) <= 1 && Math.abs(t.ty - y) <= 1)) continue;
    out.push({ name: hash(x, y) % 2 ? 'tree_pine' : 'tree_round', tx: x, ty: y, x: x * T + 8, y: y * T + 15 });
  }
  return out;
}

// How far below the player the camera aims (world px), for a view vh tall. Nothing on the grass above the quay,
// ramping in over the last few rows before it, then enough to pull the harbour into view, but never so much that the
// player ends up closer than `margin` to the top of the view. Bounds clamp the bottom, so overshoot there is harmless.
export function docksLean(py, vh, margin = 48) {
  const ramp0 = SCENE_TOP - 4 * T, ramp1 = SCENE_TOP;
  const k = Math.max(0, Math.min(1, (py - ramp0) / (ramp1 - ramp0)));
  return Math.max(0, Math.round(k * (vh / 2 - margin)));
}

// The camera's top edge for a player at py, as Phaser works it out (follow target, then clamp to the map).
export function docksViewTop(py, vh, followY = 8) {
  const cy = py - followY + docksLean(py, vh);
  return Math.max(0, Math.min(MAP_H - vh, cy - vh / 2));
}
