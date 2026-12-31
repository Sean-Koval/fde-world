// How the camera follows you outdoors, in one place (no Phaser, so tests/world/camera.test.mjs can check it in node).
//
// The rule: you stay near the middle of the window, with about as much to see ahead of you as behind, whichever way you
// walk. The camera never runs ahead of you: it rests while you take a small step, eases after you when you go on, and
// moves at your pace. A place may lean the view a little toward what it is about (the Docks' harbour, the Spire's
// tower), but only through leanOver(), which spreads the lean over a long stretch of walking and keeps it small, so
// crossing a line on the map never makes the view drop or jump.
export const REST = 14;                       // city and Harbor Park: how far (world px) above your feet the camera aims
export const DEADZONE = { w: 28, h: 18 };     // the camera rests while you move inside this box
export const PACE = 1.25;                     // the camera's speed is never more than this many times yours

const EASE = -60 * Math.log(1 - 0.12);        // closes 12% of the gap in a sixtieth of a second
// The share of the gap to close in a frame of dt seconds: the same glide at 30, 60 or 120 frames a second.
export const glide = (dt) => 1 - Math.exp(-EASE * Math.max(0, Math.min(0.1, dt)));

// Call every frame. With reduced motion the camera is simply where you are (lerp 1, set by the scene).
export function easeCamera(cam, dt, still) { const k = still ? 1 : glide(dt); cam.lerp.set(k, k); }

// A lean of up to `most` px that comes in as you walk from `from` to `to` (map y, either way round). It eases in and
// out, and is cut down when the stretch is too short to keep the camera within PACE of your walk, or when it is more
// than `share` of the view (vh tall), which would push you toward its edge.
export function leanOver(py, from, to, most, vh, share = 0.1) {
  const span = Math.abs(to - from), cap = Math.min(most, vh * share, (PACE - 1) * span / 1.5);   // 1.5: the ease's steepest slope
  const k = Math.max(0, Math.min(1, (py - from) / (to - from)));
  return cap * k * k * (3 - 2 * k);
}
