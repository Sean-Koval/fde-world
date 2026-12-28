// What shines after dark (lit windows and doors, lamps, their haloes) is added on top of the finished picture, after the
// night has been laid over it, or the night would dim it too. Added like that it would also cover whoever stands in front:
// you would walk up to a lit door and end up behind its light. So a person leaves a mark in the picture as they are drawn,
// and light added later stays off the mark. Anything drawn over the person afterwards (a wall or a tree they walk behind)
// rubs that part of the mark out again. The lamplight itself still falls on people (world/light.js).
//
//   setBlendMode(LIT)     on anything that shines and is drawn above the night: use it there in place of ADD
//   litScene(scene)       first thing in a scene's create(): marks everyone who steps into it
//   lightPeople(scene, night)   whoever stands in the light is lit from head to foot (below)
//
// With a graphics card the mark is the picture's own alpha: people are drawn with BODY, which clears it, and LIT is ADD
// times that alpha, so it costs nothing. Without one there is no such mark to read: the light is drawn on a sheet of its
// own, the people in front are cut out of it, and the sheet is added.
import { hiddenBehind } from './occlude.js';

export const LIT = 40, BODY = 41, FACE = 42;     // past Phaser's own blend modes
const MOON = [0.075, 0.095, 0.15];      // what anybody outdoors gets from the sky after dark, on top of the lamplight: dark coats don't sink into dark paving
const covered = (scene, p) => (scene.occ?.list || []).some(b => b.front > p.depth && hiddenBehind(b, p.x, p.y)); // behind a building
const PERSON = /^ppl/;                 // every person's sheet is called ppl_something (world/people.js)

// For the game's config: { callbacks: { preBoot: litContext, postBoot: litModes } }
export function litContext(game) {
  const c = game.config;
  if (c.renderType !== Phaser.CANVAS && game.device.features.webGL) c.transparent = true; // a picture with an alpha to mark
}
export function litModes(game) {
  const r = game.renderer, gl = r?.gl; if (!r?.blendModes) return;
  if (!gl) { r.blendModes[LIT] = 'lighter'; r.blendModes[BODY] = 'source-over'; r.blendModes[FACE] = 'lighter'; cutPeopleOut(r); return; }
  const add = gl.FUNC_ADD;
  r.blendModes[BODY] = { func: [gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA], equation: add };
  r.blendModes[LIT] = { func: [gl.DST_ALPHA, gl.ONE, gl.ZERO, gl.ONE], equation: add };
  r.blendModes[FACE] = { func: [gl.ONE_MINUS_DST_ALPHA, gl.ONE, gl.ZERO, gl.ONE], equation: add }; // the opposite: on people alone
  r.blendModes[Phaser.BlendModes.ADD].func = [gl.ONE, gl.ONE, gl.ZERO, gl.ONE]; // Phaser's own fades what is under it by that alpha
  r.on(Phaser.Renderer.Events.POST_RENDER, () => { // the page must never see the marks: the finished picture is solid again
    gl.disable(gl.SCISSOR_TEST); gl.colorMask(false, false, false, true); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.colorMask(true, true, true, true); gl.enable(gl.SCISSOR_TEST);
  });
}
const CEILING = 8000;                  // people stand below this; markers and outlines are above
const boxOf = (o) => ({ x: o.x - o.displayWidth * o.originX, y: o.y - o.displayHeight * o.originY, w: o.displayWidth, h: o.displayHeight }); // world units; pictures here stand upright
const meet = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
export function litScene(scene) {
  const people = scene.litPeople = new Set();
  const mark = (o) => { if (!o.texture || !PERSON.test(o.texture.key)) return; o.setBlendMode(BODY); people.add(o); o.once('destroy', () => people.delete(o)); };
  scene.events.on(Phaser.Scenes.Events.ADDED_TO_SCENE, mark);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => { scene.events.off(Phaser.Scenes.Events.ADDED_TO_SCENE, mark); people.clear(); });
}
// The lamplight picture is flat on the ground, but a person stands up in it: with their feet in the light of a door,
// their head is drawn over the wall above, where the picture is dark. So they are drawn once more, faintly and added, by
// as much light as their feet have and their head lacks. Nobody hidden behind something gets any.
export function lightPeople(scene, night) {
  const o = scene.add.image(0, 0, 'fx_white').setOrigin(0, 0).setDepth(night.depth + 0.6).setBlendMode(FACE), gl = !!scene.game.renderer.gl; o.followsView = true;
  const need = (p) => {
    if (!(night.lit > 0.01) || !p.visible || p.alpha < 0.5 || p.depth > CEILING) return null;
    const v = scene.cameras.main.worldView; if (p.x < v.x - 16 || p.x > v.right + 16 || p.y < v.y || p.y > v.bottom + 40) return null;
    // without a graphics card the lamplight picture is laid over the ground alone, so all of their light comes from here
    const foot = night.lightAt(p.x, p.y - 2), head = gl ? night.lightAt(p.x, p.y - 24) : [0, 0, 0], k = foot.map((f, i) => Math.max(0, f - head[i]) * night.lit * (1.08 - night.amb[i]) * (gl ? 1.25 : 0.9) + (night.moon ? MOON[i] * night.lit : 0));
    return Math.max(...k) > 0.03 ? k : null;
  };
  const each = (draw) => {
    const lit = [...scene.litPeople].map(p => [p, need(p)]).filter(e => e[1]);
    for (const [p, k] of lit) { // someone nearer covers them: leave it to that one
      if ([...scene.litPeople].some(q => q !== p && q.visible && q.depth > p.depth && q.depth < CEILING && Math.abs(q.x - p.x) < 12 && Math.abs(q.y - p.y) < 26)) continue;
      draw(p, k);
    }
  };
  o.renderWebGL = (r, _, cam, m) => each((p, k) => {
    const t = [p.tintTopLeft, p.tintTopRight, p.tintBottomLeft, p.tintBottomRight], c = k.map(v => Math.min(255, v * 255 | 0)), top = c[0] << 16 | c[1] << 8 | c[2];
    p.tintTopLeft = p.tintTopRight = top; p.tintBottomLeft = p.tintBottomRight = 0; p.renderWebGL(r, p, cam, m); [p.tintTopLeft, p.tintTopRight, p.tintBottomLeft, p.tintBottomRight] = t;
  });
  o.renderCanvas = (r, _, cam, m) => each((p, k) => { if (covered(scene, p)) return; const a = p.alpha; p._blendMode = FACE; p.setAlpha(Math.min(1, (k[0] + k[1] + k[2]) / 3)); p.renderCanvas(r, p, cam, m); p.setAlpha(a); p._blendMode = BODY; });
  if (!gl) o.setDepth(night.depth + 0.7);
  return o;
}

// ------------------------------------------------------------------ without a graphics card
const box = (o) => o.displayWidth ? boxOf(o) : null; // null: loose shapes, which can be anywhere
const maybe = (a, b) => !a || !b || meet(a, b);
function cutPeopleOut(r) {
  const render = r.render, sheet = document.createElement('canvas'), sc = sheet.getContext('2d'); let people = [];
  sc.imageSmoothingEnabled = false;
  function shine(rr, o, cam, m) {
    const at = box(o), near = people.filter(p => maybe(at, p.at)), draw = Object.getPrototypeOf(o).renderCanvas; if (!near.length) return draw.call(o, rr, o, cam, m);
    const ctx = rr.currentContext, v = cam.worldView, k = cam.zoom, W = rr.gameCanvas.width, H = rr.gameCanvas.height;
    if (sheet.width !== W || sheet.height !== H) { sheet.width = W; sheet.height = H; sc.imageSmoothingEnabled = false; }
    // the patches of the screen those people take up (two who overlap share one): the light goes round them as usual,
    // and into them by way of the sheet
    const patches = [];
    for (const p of near) {
      let q = { x: Math.floor((p.at.x - v.x) * k) - 2, y: Math.floor((p.at.y - v.y) * k) - 2, w: Math.ceil(p.at.w * k) + 5, h: Math.ceil(p.at.h * k) + 5, who: [p.o] };
      for (let i = patches.length - 1; i >= 0; i--) if (meet(q, patches[i])) {
        const t = patches.splice(i, 1)[0], x = Math.min(q.x, t.x), y = Math.min(q.y, t.y); q = { x, y, w: Math.max(q.x + q.w, t.x + t.w) - x, h: Math.max(q.y + q.h, t.y + t.h) - y, who: [...q.who, ...t.who] }; i = patches.length;
      }
      patches.push(q);
    }
    const clip = (c, whole) => { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.beginPath(); if (whole) c.rect(0, 0, W, H); for (const q of patches) c.rect(q.x, q.y, q.w, q.h); c.clip('evenodd'); };
    clip(ctx, true); draw.call(o, rr, o, cam, m); ctx.restore();
    clip(sc, false); for (const q of patches) sc.clearRect(q.x, q.y, q.w, q.h);
    rr.currentContext = sc; draw.call(o, rr, o, cam, m);
    for (const q of patches) for (const p of q.who) { p._blendMode = Phaser.BlendModes.ERASE; p.renderCanvas(rr, p, cam, m); p._blendMode = BODY; }
    sc.restore(); rr.currentContext = ctx;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'lighter';
    for (const q of patches) ctx.drawImage(sheet, q.x, q.y, q.w, q.h, q.x, q.y, q.w, q.h);
    ctx.restore();
  }
  r.render = function (scene, children, cam) {
    const v = cam.worldView, view = { x: v.x, y: v.y, w: v.width, h: v.height }; people = [];
    for (const o of children) {
      if (o.blendMode === BODY) { const at = box(o); if (meet(at, view) && !covered(scene, o)) people.push({ o, at }); }
      else if (o.blendMode === LIT && o.renderCanvas !== shine) o.renderCanvas = shine;
    }
    return render.call(this, scene, children, cam);
  };
}
