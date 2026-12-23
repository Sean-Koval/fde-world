// A stage with nobody watching: enough of a Phaser scene for one of ours to be built in a worker, so that everything it
// paints exists before you walk in. Pictures are real (FakeTextures); sprites, bodies, cameras and the rest are holes that
// take any call and answer with another hole, or 0 where a number is wanted.
const none = () => [][Symbol.iterator]();
export function hole() {
  const own = Object.create(null);
  const p = new Proxy(function () {}, {
    get(t, k) {
      if (k in own) return own[k];
      if (k === 'then' || k === 'toJSON') return undefined;
      if (k === Symbol.toPrimitive) return () => 0;
      if (k === Symbol.iterator) return none;
      if (k === 'prototype') return t.prototype;
      return (own[k] = hole());
    },
    set(t, k, v) { own[k] = v; return true; },
    has: (t, k) => k in own,
    apply: () => p,
    construct: () => hole(),
    deleteProperty(t, k) { delete own[k]; return true; },
    ownKeys: () => ['prototype'],
  });
  return p;
}
class Frame {
  constructor(tex, name, x, y, w, h) { this.texture = tex; this.name = name; this.source = tex.source[0]; this.customData = {}; this.x = this.y = 0; Object.assign(this, { cutX: x, cutY: y, cutWidth: w, cutHeight: h, width: w, height: h, realWidth: w, realHeight: h }); }
  setSize(w, h) { Object.assign(this, { cutWidth: w, cutHeight: h, width: w, height: h, realWidth: w, realHeight: h }); return this; }
  setTrim(w, h, x, y) { Object.assign(this, { realWidth: w, realHeight: h, x, y }); return this; }
}
class Texture {
  constructor(key, image) {
    this.key = key; this.customData = {}; this.added = []; this.source = [{ image, width: image.width, height: image.height, renderer: { gl: true }, update() {} }];
    this.width = image.width; this.height = image.height; if (image.getContext) { this.canvas = image; this.context = image.getContext('2d'); }
    this.frames = { __BASE: new Frame(this, '__BASE', 0, 0, image.width, image.height) };
  }
  add(name, i, x, y, w, h) { this.added.push([name, x, y, w, h]); return (this.frames[name] = new Frame(this, name, x, y, w, h)); }
  has(name) { return name in this.frames; }
  get(name) { return this.frames[name] || this.frames.__BASE; }
  getSourceImage() { return this.source[0].image; }
  getFrameNames() { return Object.keys(this.frames).filter((k) => k !== '__BASE'); }
  get frameTotal() { return Object.keys(this.frames).length; }
  refresh() {} update() {} setFilter() {}
}
export class FakeTextures {
  constructor() { this.list = {}; }
  exists(k) { return k in this.list; }
  get(k) { return this.list[k] || (k && k.key ? k : null); }
  getFrame(k, f) { return this.list[k]?.get(f); }
  getTextureKeys() { return Object.keys(this.list); }
  addCanvas(k, c) { return (this.list[k] = new Texture(k, c)); }
  addImage(k, c) { return this.addCanvas(k, c); }
  addDynamicTexture() { return hole(); }                    // drawn anew every frame: nothing to send back
  remove(k) { delete this.list[k?.key || k]; }
  on() {} once() {} off() {}
}
// Build scene class S with this data, up to the end of its create().
export function rehearse(S, data, textures) {
  const s = Object.create(S.prototype);
  for (const k of ['add', 'make', 'physics', 'cameras', 'input', 'scale', 'time', 'tweens', 'anims', 'events', 'sys', 'game', 'scene', 'sound', 'children', 'renderer']) s[k] = hole();
  s.textures = textures; s.scale.gameSize = { width: 1280, height: 800 }; s.game.textures = textures;
  s.init?.(data); s.create(); return s;
}
