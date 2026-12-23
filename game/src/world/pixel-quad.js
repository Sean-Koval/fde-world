// A shader drawn at the art's own resolution (two pixels to a unit) a few times a second, then shown as an ordinary
// picture over the world. The cost is the same on a big or a very sharp screen, and the motion keeps the look of drawn
// frames. The picture is a little larger than the view and fixed to the ground, so walking between two redraws never
// shows its edge.
import { world } from './state.js';

// What a camera is about to show. Its own worldView is still the last frame's while a scene updates, so after a jump a
// picture placed by it would leave the new view bare for a frame (at night: a flash of daylight).
export function viewOf(cam) {
  const width = cam.width / cam.zoom, height = cam.height / cam.zoom, b = cam.useBounds;
  const x = Math.floor((b ? cam.clampX(cam.scrollX) : cam.scrollX) + (cam.width - width) / 2), y = Math.floor((b ? cam.clampY(cam.scrollY) : cam.scrollY) + (cam.height - height) / 2);
  return { x, y, width, height, right: x + width, bottom: y + height };
}
const MARGIN = 20; let serial = 0;
export function pixelQuad(scene, base, { depth, blend = Phaser.BlendModes.NORMAL, fps = 14, setup = () => {} }) {
  const R = scene.game.renderer, img = scene.add.image(0, 0, 'fx_white').setOrigin(0, 0).setDepth(depth).setBlendMode(blend).setScale(0.5).setVisible(false);
  img.followsView = true; // never left out as off screen (world/cull.js)
  let S = null, key = '', w = 0, h = 0, last = -1, at = null, view = null;
  const drop = () => { if (!S) return; if (img.scene) img.setTexture('fx_white'); S.destroy(); S = null; };
  const build = (nw, nh) => {
    drop(); w = nw; h = nh; key = 'pixelquad_' + (serial++);
    S = new Phaser.GameObjects.Shader(scene, base, 0, 0, w * 2, h * 2); setup(S);
    S.setRenderToTexture(key); img.setTexture(key).setOrigin(0, 0);
  };
  const q = {
    img, dirty: true, get shader() { return S; },
    set(name, value) { q.values[name] = value; q.dirty = true; }, values: {},
    // draw again if it is time, if something changed, or if the view has walked off the picture's margin
    update(v) {
      if (!img.visible) return;
      const nw = Math.ceil((v.width + MARGIN * 2) / 16) * 16 + 16, nh = Math.ceil((v.height + MARGIN * 2) / 16) * 16 + 16, now = scene.time.now;
      if (!S || nw !== w || nh !== h) { build(nw, nh); q.dirty = true; }
      const off = !at || v.x < at.x + 2 || v.y < at.y + 2 || v.right > at.x + w - 2 || v.bottom > at.y + h - 2;
      if (!q.dirty && !off && (world.reducedMotion || now - last < Math.max(1000 / fps, (world.lite ? 9 : 3.4) * scene.game.loop.delta))) return; // on a slow machine at most every fourth frame, without a graphics card every tenth
      last = now; q.dirty = false; view = v; at = { x: Math.floor(v.x) - MARGIN, y: Math.floor(v.y) - MARGIN };
      const u = S.uniforms; u.uAt.value = at; for (const k in q.values) u[k].value = q.values[k];
      R.pipelines.clear(); S.load();
      // the picture can be bigger than the canvas (two art pixels to a unit, a margin all round): without this the
      // renderer's clip rectangle, which is the canvas, cuts its right and bottom edges off
      R.gl.disable(R.gl.SCISSOR_TEST); S.flush(); R.gl.enable(R.gl.SCISSOR_TEST);
      R.pipelines.rebind();
      img.setPosition(at.x, at.y);
    },
    destroy() { scene.events.off('shutdown', drop); drop(); img.destroy(); },
  };
  scene.events.once('shutdown', drop);
  return q;
}
