// Leaves out of each frame what the camera can't see. Phaser hands every picture in the scene to the graphics card each
// frame, on screen or not, and a district is a few screens wide. This marks pictures outside the view (with some room to
// spare) as not for this camera, through cameraFilter, so nobody's visible or alpha is touched. New pictures draw until the
// next look round, and anything that isn't a plain picture fixed to the ground is left alone. So is what moves with the view (the night, the
// water: followsView): judged by where it was before a jump, it would be missing until the next look, a street in daylight.
const ROOM = 72;      // px outside the view that still draws: a walker or the tram can't cross it between two looks
const EVERY = 9;      // frames between looks while the camera is still

export function cullOffscreen(scene, cam = scene.cameras.main) {
  const pre = cam.preRender; let n = 0, last = null;
  cam.preRender = function (...a) {
    pre.apply(this, a);
    const v = cam.worldView;
    if (last && ++n < EVERY && Math.abs(v.x - last.x) < ROOM / 2 && Math.abs(v.y - last.y) < ROOM / 2 && v.width === last.w && v.height === last.h) return;
    n = 0; last = { x: v.x, y: v.y, w: v.width, h: v.height };
    const x0 = v.x - ROOM, y0 = v.y - ROOM, x1 = v.right + ROOM, y1 = v.bottom + ROOM, id = cam.id;
    for (const o of scene.children.list) {
      if ((o.type !== 'Image' && o.type !== 'Sprite') || o.scrollFactorX !== 1 || o.scrollFactorY !== 1 || o.followsView) continue;
      const w = Math.abs(o.displayWidth), h = Math.abs(o.displayHeight), r = o.rotation ? Math.max(w, h) : 0;
      const l = o.x - w * o.originX - r, t = o.y - h * o.originY - r;
      if (l > x1 || t > y1 || l + w + 2 * r < x0 || t + h + 2 * r < y0) o.cameraFilter |= id; else o.cameraFilter &= ~id;
    }
  };
  scene.events.once('shutdown', () => { cam.preRender = pre; });
}
