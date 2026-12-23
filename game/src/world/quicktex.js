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
