// How the camera frames Decomposition Docks (no Phaser here, so tests/world/docksview.test.mjs can check it in node).
//
// The Docks are a tall map: the path in from the city at the top, the quay with the Harbour Master's office and the
// crane in the middle, and the harbour with the piers and the ship below it. They use the city's zoom, like every
// side map, and the skirt round every side zone (world/skirt.js) fills any window bigger than the map with more land,
// forest and water. The camera follows you as it does everywhere (world/camera.js). Coming down to the quay it leans a
// little toward the water, over ten rows, so you hardly feel it. It used to drop half a window in four rows and hold
// you at the top edge of the view: don't bring that back.
import { leanOver } from './camera.js';
export const T = 16;
export const MAP_H = 28 * T;              // rows in every zone (Zone.js ZH)
export const MAP_W = 40 * T;
export const SCENE_TOP = 9 * T;           // the quay's top row (docksmap.js QUAY.y0)
export const FOOTROOM = 5 * T;            // how far past the map's south edge the view may go: open sea, so that out on a pier you aren't at the bottom of the window

// How far below you the camera aims (world px), for a view vh tall.
export const docksLean = (py, vh) => leanOver(py, 5 * T, 15 * T, 24, vh);

// The camera's top edge once it has caught up with a player at py, as Phaser works it out (follow, then clamp).
export function docksViewTop(py, vh, followY = 8) {
  const cy = py - followY + docksLean(py, vh);
  return Math.max(0, Math.min(MAP_H + FOOTROOM - vh, cy - vh / 2));
}
