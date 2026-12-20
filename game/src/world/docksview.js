// How the camera frames Decomposition Docks (no Phaser here, so tests/world/docksview.test.mjs can check it in node).
//
// The Docks are a tall map: the path in from the city at the top, the quay with the Harbour Master's office and the
// crane in the middle, and the harbour with the piers and the ship below it. At the city's zoom a short, wide window
// (a laptop at 125-150% scaling, or the Claude desktop app) shows only a strip about 13 rows tall of the 28, so the
// map looked cut off at the top and the bottom and you never saw the office and the ship together.
//
// So the Docks pick their own zoom: the city's, or one step down if that fits the whole map's height, or else the
// biggest zoom that still fits the harbour scene (the top of the quay down to the bottom edge). Never below 2, the
// city's own smallest. And when you're down on the quay the camera leans south, so the ship and piers stay in view
// with you, while keeping you clear of the top of the screen.
export const T = 16;
export const MAP_H = 28 * T;              // rows in every zone (Zone.js ZH)
export const SCENE_TOP = 9 * T;           // the quay's top row (zone-docks.js QUAY.y0)
export const SCENE_H = MAP_H - SCENE_TOP; // the harbour scene: quay, office, crane, piers, ship, water
const MIN_ZOOM = 2;

export function docksZoom(height, cityZoom) {
  const top = Math.max(MIN_ZOOM, cityZoom);
  for (let z = top; z >= Math.max(MIN_ZOOM, top - 1); z--) if (height / z >= MAP_H) return z;   // the whole map
  for (let z = top; z >= MIN_ZOOM; z--) if (height / z >= SCENE_H) return z;                    // the harbour scene
  return MIN_ZOOM;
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
