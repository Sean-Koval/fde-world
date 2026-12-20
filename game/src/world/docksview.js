// How the camera frames Decomposition Docks (no Phaser here, so tests/world/docksview.test.mjs can check it in node).
//
// The Docks are a tall map: the path in from the city at the top, the quay with the Harbour Master's office and the
// crane in the middle, and the harbour with the piers and the ship below it. At the city's zoom a short, wide window
// (a laptop at 125-150% scaling, or the Claude desktop app) shows only a strip about 13 rows tall of the 28, so the
// map looked cut off at the top and the bottom and you never saw the office and the ship together.
//
// So the Docks pick their own zoom: the biggest whole step, up to the city's, that still fits the harbour scene (the
// top of the quay down to the bottom edge), never below 2, and one step closer when that would leave the view taller
// than the map. Whatever view that leaves can still be wider or taller than the map (a wide monitor, a tall panel);
// the skirt round every side zone (world/skirt.js) carries the land and water on past the edges, so no black. And when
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

export const MAP_W = 40 * T;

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
