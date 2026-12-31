// Two things that make every painted picture quicker.
//
// Canvases are painted by the processor, not the graphics card. The art here is thousands of small rectangles and a few
// reads, painted once and then handed to the game as a texture: on the card each of those is a round trip, and without a
// card the browser imitates one, which made painting the Spire's hill take nine seconds instead of one.
//
// And Phaser reads every pixel of a canvas back the moment it becomes a texture, for getPixel and the like. Nothing here
// asks for that, and reading back a street-sized picture takes longer than painting it, so the reading is left out.
import Phaser from 'phaser';

const get = HTMLCanvasElement.prototype.getContext;
HTMLCanvasElement.prototype.getContext = function (kind, o) { return get.call(this, kind, kind === '2d' ? { willReadFrequently: true, ...o } : o); };

const NONE = { data: new Uint8ClampedArray(4) };
const P = Phaser.Textures.TextureManager.prototype, add = P.addCanvas;
P.addCanvas = function (key, source, skipCache) {
  const c = source && source.getContext && source.getContext('2d');
  if (!c) return add.call(this, key, source, skipCache);
  c.getImageData = () => NONE; // this one canvas, for as long as the texture is being made
  try { return add.call(this, key, source, skipCache); } finally { delete c.getImageData; }
};

// Phaser makes seven pictures the size of the window for masks and effects, and makes them again whenever the canvas changes
// size: some 90 MB on a 2560-wide screen, and a wait at every door on a slow computer. Nothing here uses a bitmap mask or an
// effect, so they start as one pixel each and only get their size the first time something draws into one.
const RT = Phaser.Renderer.WebGL.RenderTarget.prototype, size = RT.init, use = RT.bind, grow = RT.resize, R3 = Phaser.Renderer.WebGL.WebGLRenderer.prototype, boot = R3.boot;
let starting = false;
RT.init = function (w, h) { this.spare = starting; return size.call(this, starting ? 1 : w, starting ? 1 : h); };
RT.resize = function (w, h) { return this.spare ? this : grow.call(this, w, h); };
RT.bind = function (...a) {
  if (this.spare) { this.spare = false; this.setAutoResize(true); this.resize(Math.ceil(this.renderer.width * this.scale), Math.ceil(this.renderer.height * this.scale)); }
  return use.apply(this, a);
};
R3.boot = function () {
  starting = true; try { boot.call(this); } finally { starting = false; }
  for (const t of spares(this)) t.setAutoResize(false);
};
export const spares = (r) => [r.renderTarget, r.maskTarget, r.maskSource, ...Object.values(r.pipelines.pipelines.entries).flatMap((p) => p.renderTargets || [])].filter((t) => t && t.spare);

// As it loads, Phaser draws two tiny pictures to find out whether a canvas can multiply colours, and on a busy start reading
// the answer back can take 200 ms. Every browser that runs this game can, so it is told so.
const Pool = Phaser.Display.Canvas.CanvasPool, create2D = Pool.create2D;
Pool.create2D = function (parent, ...a) {
  if (!(parent instanceof HTMLImageElement)) return create2D.call(this, parent, ...a);
  return { getContext: () => ({ drawImage() {}, getImageData: () => ({ data: [255, 0, 0, 255] }) }) };
};

// One compiled program for each kind of shader. Phaser compiles it again for every quad that uses it (the night and the water
// of each place you walk into), which stops the picture for a moment each time.
const S = Phaser.GameObjects.Shader.prototype, W = Phaser.Renderer.WebGL.WebGLRenderer.prototype, set = S.setShader, make = W.createProgram, drop = W.deleteProgram;
let shared = false;
S.setShader = function (...a) { shared = true; try { return set.apply(this, a); } finally { shared = false; } };
W.createProgram = function (v, f) {
  if (!shared) return make.call(this, v, f);
  const pool = (this.sharedPrograms ||= new Map()), k = v + '\n//\n' + f;
  if (!pool.has(k)) pool.set(k, make.call(this, v, f));
  return pool.get(k);
};
W.deleteProgram = function (p) { if (p && this.sharedPrograms) for (const q of this.sharedPrograms.values()) if (q === p) return this; return drop.call(this, p); };
