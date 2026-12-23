// Lit windows, doors and signs after dark, behind whoever stands in front of them.
// The night is one quad that darkens everything under it, so a lit window has to be added on top of it, above every
// person and tree in the street. Drawn straight there it shone through anyone at a door. So the lights are gathered into a
// picture of what the camera sees first, back to front: a light is drawn at the line where its wall meets the ground,
// and whatever stands nearer than that is cut out of it. That picture is then added over the night.
//
//   const glow = nightGlow(scene, nightDepth)      once per scene, after the camera and cullOffscreen
//   glow.add(image, line)                          line: the depth its wall sorts at, or a function returning it
import Phaser from 'phaser';
import { world } from './state.js';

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

// The parts of the view the lights cover, w x h pixels of it, as boxes that don't meet: only those are added over the night,
// because laying a whole screen over the screen is what costs a computer without a graphics card.
export function patches(boxes, w, h) {
  let l = boxes.map((b) => { const x = Math.max(0, Math.floor(b.x) - 1), y = Math.max(0, Math.floor(b.y) - 1); return { x, y, w: Math.min(w, Math.ceil(b.x + b.w) + 1) - x, h: Math.min(h, Math.ceil(b.y + b.h) + 1) - y }; }).filter((b) => b.w > 0 && b.h > 0);
  for (let again = true; again;) {
    again = false; const out = [];
    for (const b of l) {
      const o = out.find((q) => meet(q, b)); if (!o) { out.push(b); continue; }
      const x = Math.min(o.x, b.x), y = Math.min(o.y, b.y); o.w = Math.max(o.x + o.w, b.x + b.w) - x; o.h = Math.max(o.y + o.h, b.y + b.h) - y; o.x = x; o.y = y; again = true;
    }
    l = out;
  }
  return l;
}

let serial = 0;
export function nightGlow(scene, nightDepth, cam = scene.cameras.main) {
  let key = 'nightglow_' + (serial++); const even = (n) => Math.ceil(n / 2) * 2, R = scene.game.renderer, lights = waiting.get(scene) || []; waiting.delete(scene);
  let tex = scene.textures.addDynamicTexture(key, even(cam.width), even(cam.height));
  const layer = () => scene.add.image(0, 0, key).setScrollFactor(0).setDepth(nightDepth + 1).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
  const imgs = [layer()], me = { lights, img: imgs[0], imgs, drawn: [] }; let was = '', rest = 0;
  const draw = () => {
    const v = cam.worldView, view = { x: v.x - 8, y: v.y - 8, w: v.width + 16, h: v.height + 16 }, on = [];
    for (const l of lights) {
      if (!l.o.active || !l.o.visible || l.o.alpha <= 0) continue;
      const box = boxOf(l.o); if (meet(box, view)) on.push({ o: l.o, line: typeof l.line === 'function' ? l.line() : l.line, box });
    }
    if (!on.length) { for (const i of imgs) i.setVisible(false); me.drawn = []; was = ''; return; }
    const w = even(cam.width), h = even(cam.height), z = cam.zoom;
    // without a graphics card, a view that stands still is drawn again every third frame: people walk on, the lights don't
    const now = [cam.scrollX, cam.scrollY, z, w, h, ...on.map((l) => l.o.alpha.toFixed(2))].join(); if (world.lite && now === was && ++rest % 3) return; was = now;
    me.drawn = [];
    if (tex.width !== w || tex.height !== h) { // another window size: a new picture, since the old one's target keeps its size
      const old = key; key = 'nightglow_' + (serial++); tex = scene.textures.addDynamicTexture(key, w, h);
      for (const i of imgs) i.setTexture(key).setSizeToFrame(); scene.textures.remove(old);
    }
    const ps = patches(on.map(({ box: b }) => ({ x: (b.x - v.x) * z, y: (b.y - v.y) * z, w: b.w * z, h: b.h * z })), w, h);
    while (imgs.length < ps.length) imgs.push(layer());
    imgs.forEach((i, k) => { const q = ps[k]; i.setVisible(!!q); if (q) i.setOrigin(0.5).setPosition(w / 2, h / 2).setScale(1 / z).setCrop(q.x, q.y, q.w, q.h); });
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
    for (const i of imgs) i.destroy(); if (scene.textures.exists(key)) scene.textures.remove(key);
  });
  scene.behindGlow = me;
  return me;
}
