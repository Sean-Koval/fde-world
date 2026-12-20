// How the camera frames Decomposition Docks (no Phaser here, so tests/world/docksview.test.mjs can check it in node).
//
// The Docks are a tall map: the path in from the city at the top, the quay with the Harbour Master's office and the
// crane in the middle, and the harbour with the piers and the ship below it. They use the city's zoom, like every
// side map (a closer zoom of their own looked zoomed in on a big window), and the skirt round every side zone
// (world/skirt.js) fills any window bigger than the map with more land, forest and water. When you're down on the
// quay the camera leans south, so the ship and piers stay in view with you, while keeping you clear of the top of
// the screen.
export const T = 16;
export const MAP_H = 28 * T;              // rows in every zone (Zone.js ZH)
export const SCENE_TOP = 9 * T;           // the quay's top row (zone-docks.js QUAY.y0)
export const SCENE_H = MAP_H - SCENE_TOP; // the harbour scene: quay, office, crane, piers, ship, water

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
