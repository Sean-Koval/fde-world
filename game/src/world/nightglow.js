// Lit windows, doors and signs after dark, behind whoever stands in front of them.
// The night is one quad that darkens everything under it, so a lit window has to be added on top of it, above every
// person and tree in the street. Drawn straight there it shone through anyone at a door. So the lights are gathered into a
// picture of what the camera sees first, back to front: a light is drawn at the line where its wall meets the ground,
// and whatever stands nearer than that is cut out of it. That picture is then added over the night.
//
//   const glow = nightGlow(scene, nightDepth)      once per scene, after the camera and cullOffscreen
//   glow.add(image, line)                          line: the depth its wall sorts at, or a function returning it
import Phaser from 'phaser';

const waiting = new WeakMap(); // scene -> lights stood up before the scene had its camera
// Hand a light to its scene's glow. It leaves the display list: only the glow draws it. Alpha and visible still work.
export function behindPeople(scene, image, line) {
  image.removeFromDisplayList(); image.setBlendMode(Phaser.BlendModes.NORMAL);
  const l = { o: image, line };
  if (scene.behindGlow) scene.behindGlow.lights.push(l);
  else { if (!waiting.has(scene)) waiting.set(scene, []); waiting.get(scene).push(l); }
  return image;
}
// The box a picture covers, in world units (pictures here stand upright and are never rotated).
export function boxOf(o) {
  const w = Math.abs(o.displayWidth), h = Math.abs(o.displayHeight);
  return { x: o.x - w * o.originX, y: o.y - h * o.originY, w, h };
}
const meet = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

// What to draw, in order: { o, cut }. lights: [{ o, line, box }]; things: the display list, back to front.
export function glowOrder(lights, things, ceiling) {
  const ls = [...lights].sort((a, b) => a.line - b.line), out = []; let i = 0;
  if (!ls.length) return out;
  for (const o of things) {
    if (o.depth <= ls[0].line) continue;
    if (o.depth >= ceiling) break;
    if ((o.type !== 'Image' && o.type !== 'Sprite') || !o.visible || o.alpha <= 0 || o.blendMode === Phaser.BlendModes.ADD) continue;
    while (i < ls.length && ls[i].line < o.depth) out.push({ o: ls[i++].o, cut: false });
    const b = boxOf(o);
    for (let k = 0; k < i; k++) if (meet(ls[k].box, b)) { out.push({ o, cut: true }); break; }
  }
  while (i < ls.length) out.push({ o: ls[i++].o, cut: false });
  return out;
}

let serial = 0;
export function nightGlow(scene, nightDepth, cam = scene.cameras.main) {
  const key = 'nightglow_' + (serial++), R = scene.game.renderer, lights = waiting.get(scene) || []; waiting.delete(scene);
  const tex = scene.textures.addDynamicTexture(key, Math.ceil(cam.width), Math.ceil(cam.height));
  const img = scene.add.image(0, 0, key).setScrollFactor(0).setDepth(nightDepth + 1).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
  const me = { lights, img, drawn: [] };
  const draw = () => {
    const v = cam.worldView, view = { x: v.x - 8, y: v.y - 8, w: v.width + 16, h: v.height + 16 }, on = [];
    for (const l of lights) {
      if (!l.o.active || !l.o.visible || l.o.alpha <= 0) continue;
      const box = boxOf(l.o); if (meet(box, view)) on.push({ o: l.o, line: typeof l.line === 'function' ? l.line() : l.line, box });
    }
    img.setVisible(on.length > 0); me.drawn = []; if (!on.length) return;
    const w = Math.ceil(cam.width), h = Math.ceil(cam.height);
    if (tex.width !== w || tex.height !== h) { tex.setSize(w, h); img.setTexture(key).setSizeToFrame(); }
    img.setOrigin(0.5).setPosition(w / 2, h / 2).setScale(1 / cam.zoom);
    me.drawn = glowOrder(on, scene.children.list.filter(o => !(o.cameraFilter & cam.id)), nightDepth - 2);
    tex.camera.setZoom(cam.zoom).setScroll(cam.scrollX, cam.scrollY).setRoundPixels(cam.roundPixels);
    tex.clear(); tex.beginDraw();
    for (const { o, cut } of me.drawn) { tex._eraseMode = cut; if (cut && R.gl) R.setBlendMode(Phaser.BlendModes.ERASE); tex.batchGameObject(o); }
    if (R.gl) R.setBlendMode(Phaser.BlendModes.NORMAL); // or a last cut would be how the finished picture is copied: to nothing
    tex._eraseMode = false; tex.endDraw(false);
  };
  // the camera settles where it looks in preRender, after the scene has moved everyone: draw then, for this very frame
  const pre = cam.preRender;
  cam.preRender = function (...a) { pre.apply(this, a); draw(); };
  scene.events.once('shutdown', () => {
    cam.preRender = pre; for (const l of lights) l.o.destroy(); lights.length = 0; scene.behindGlow = null;
    img.destroy(); if (scene.textures.exists(key)) scene.textures.remove(key);
  });
  scene.behindGlow = me;
  return me;
}
