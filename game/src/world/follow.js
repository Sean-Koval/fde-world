// Walking to a point, for a player moved by physics (City.js, Zone.js, terrain-draw.js).
// Where the body stands now: physics has already moved it this frame, the sprite follows after the scene's update.
export const standing = s => ({ x: s.x + s.body.position.x - s.body.prevFrame.x, y: s.y + s.body.position.y - s.body.prevFrame.y });
// One leg of a walk to a point.
// A slow frame can carry you further than the point: then you'd overshoot it, turn back and circle it. So in a frame
// that long (`long`), walk at `speed`, which gets you to the point and no further, and skip the usual easing.
export function legTo(sprite, x, y, top, delta) {
  const at = standing(sprite), dx = x - at.x, dy = y - at.y;
  const d = Math.hypot(dx, dy) || 1e-6, frame = Math.min(0.2, delta / 1000);
  return { d, tx: dx / d, ty: dy / d, long: top * frame > 6, speed: Math.min(top, d / frame) };
}
