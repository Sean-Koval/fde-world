// Light after dark. The night is one quad that multiplies what is under it by "ambient + lamplight", so where a lamp
// stands or a window is lit you see the paving, the leaves and the people in their own colours, warmed, instead of an
// orange fog laid over them. The lamplight is a small picture per place (one pixel to two units), painted once from the
// lamps, the lit windows and doors of every building (read from the building's own night picture, so a redrawn building
// lights its pavement without telling anyone) and the few things that glow. Over water the light is drawn out into
// shivering streaks (world/water.js draws the same streaks on the water itself).
//
//   const night = nightLight(scene, depth, { x, y, w, h })   the place's bounds, in units
//   night.paint(lights, spills)      after buildings and props exist, and again when a building changes its picture
//   night.setAmbient([r, g, b], lit) 0..255 and how far the lamps are up, 0..1
//   night.follow(cam.worldView)      every frame
// B.place ('city', 'park', 'spire'...) leans the dark the way that place's districts do (world/mood.js).
import { world } from './state.js';
import { pixelQuad } from './pixel-quad.js';
import { artImage } from './density.js';
import { spillTexture } from './bldlights.js';
import { BLD } from './bld3d-meta.js';
import { LIT } from './lit.js';
import { MOOD_SPAN, moodMap, moodK } from './mood.js';

export const LIGHT = { lamp: [255, 204, 126], shop: [255, 222, 160], cool: [150, 205, 255], fire: [255, 170, 90] };
// The ripple both shaders share, so a streak on the water and the light around it are one thing.
export const GLSL_HEAD = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 resolution; uniform float uT; uniform float uLit; uniform vec2 uAt; uniform vec2 uMapAt; uniform vec2 uMap; uniform vec2 uDepAt; uniform vec2 uDep;
uniform sampler2D iChannel0; uniform sampler2D iChannel1; uniform sampler2D iChannel2;
varying vec2 fragCoord;
float hash(vec2 p) { p = mod(p, 289.0); return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); return texture2D(iChannel2, (i + f * f * (3.0 - 2.0 * f) + 0.5) / 256.0).r; } // one look-up: the texture's own blending does the four corners
vec3 lightAt(vec2 p) { vec2 q = (p - uMapAt) / uMap; return (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) ? vec3(0.0) : texture2D(iChannel1, q).rgb; }
float depthAt(vec2 p) { vec2 q = (p - uDepAt) / uDep; return (uDep.x < 1.0 || q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) ? 0.0 : texture2D(iChannel0, q).r * 127.5; }
vec3 streaks(vec2 p) { // light on the far bank, drawn down the water toward you
  float sway = (noise(vec2(p.y * 0.35, uT * 1.3)) - 0.5) * 7.0 + (noise(vec2(p.y * 0.9 + 9.0, uT * 2.1)) - 0.5) * 3.0;
  vec2 q = vec2(p.x + sway, p.y); vec3 l = lightAt(q);
  l = max(l, lightAt(q - vec2(0.0, 12.0)) * 0.95); l = max(l, lightAt(q - vec2(0.0, 26.0)) * 0.85);
  l = max(l, lightAt(q - vec2(0.0, 44.0)) * 0.66); l = max(l, lightAt(q - vec2(0.0, 66.0)) * 0.42);
  return l * (0.55 + 0.6 * smoothstep(0.35, 0.65, noise(vec2(p.x * 0.16, p.y * 0.55 - uT * 1.6))));
}
`;
const FRAG = GLSL_HEAD + `
uniform vec3 uAmb; uniform float uWet; uniform float uMood; uniform sampler2D iChannel3;
void main() {
  vec2 p = uAt + fragCoord * 0.5;
  vec3 amb = uAmb;
  if (uMood > 0.0) amb *= mix(vec3(1.0), texture2D(iChannel3, clamp((p - uMapAt) / uMap, 0.0, 1.0)).rgb * %MOOD_SPAN%, uMood); // each district's own dark
  vec3 c = amb;
  if (uLit > 0.0) {
    vec3 l = depthAt(p) > 0.0 ? streaks(p) : lightAt(p);
    if (uWet > 0.0) { // wet stone: every light is drawn down toward you, broken up by the puddles' edges
      vec2 q = vec2(p.x + (noise(vec2(p.x * 0.05, p.y * 0.5)) - 0.5) * 5.0, p.y);
      vec3 m = max(max(lightAt(q - vec2(0.0, 18.0)) * 0.85, lightAt(q - vec2(0.0, 36.0)) * 0.68), lightAt(q - vec2(0.0, 56.0)) * 0.48);
      l = max(l, m * uWet * (0.3 + 0.8 * smoothstep(0.36, 0.7, noise(vec2(p.x * 0.24 + 40.0, p.y * 0.045)))));
    }
    l *= uLit * (0.965 + 0.07 * noise(vec2(p.x * 0.012 + uT * 2.2, p.y * 0.012)));
    float g = mod(floor(p.x * 2.0) + 2.0 * floor(p.y * 2.0), 4.0) * 0.25;   // a light dither so the pools fall off in soft steps
    l = floor(l * 22.0 + g) / 22.0;
    amb.b *= 1.0 - 0.42 * clamp((l.r - l.b) * 1.7, 0.0, 1.0);                  // warm light over a blue shade goes grey at its edge: take the blue out first
    c = amb + l * (1.08 - amb);
  }
  gl_FragColor = vec4(min(c, 1.0), 1.0);
}`.replace('%MOOD_SPAN%', MOOD_SPAN.toFixed(1));

let serial = 0;
export const CLAMP = { wrapS: 'clamp_to_edge', wrapT: 'clamp_to_edge', magFilter: 'linear', minFilter: 'linear' };
export const CLAMP_NEAR = { ...CLAMP, magFilter: 'nearest', minFilter: 'nearest' };
const TILE = { wrapS: 'repeat', wrapT: 'repeat', magFilter: 'linear', minFilter: 'linear' };
// 256 x 256 random greys that both shaders read their noise from
export function useNoise(q) {
  const T = q.scene.textures, key = 'fx_noise256';
  if (!T.exists(key)) {
    const [c, ctx] = canvas(256, 256), im = ctx.createImageData(256, 256); let r = 1234567;
    for (let i = 0; i < 65536; i++) { r = (Math.imul(r, 1103515245) + 12345) & 0x7fffffff; const v = (r >> 16) & 255; im.data.set([v, v, v, 255], i * 4); }
    ctx.putImageData(im, 0, 0); T.addCanvas(key, c);
  }
  q.setSampler2D('iChannel2', key, 2, TILE);
}
export const lightUniforms = () => ({ uT: { type: '1f', value: 0 }, uLit: { type: '1f', value: 0 }, uAt: { type: '2f', value: { x: 0, y: 0 } }, uMapAt: { type: '2f', value: { x: 0, y: 0 } }, uMap: { type: '2f', value: { x: 1, y: 1 } }, uDepAt: { type: '2f', value: { x: 0, y: 0 } }, uDep: { type: '2f', value: { x: 0, y: 0 } } });

// The lamplight picture: lights are round pools, spills are the strips of light a lit shopfront throws on the pavement.
export function paintLight(ctx, B, lights, spills, textures) {
  const w = ctx.canvas.width, h = ctx.canvas.height;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'lighter'; ctx.imageSmoothingEnabled = true;
  for (const s of spills) {                                  // s: { x, y, w, h?, row: canvas one pixel high }
    if (s.key) { // a 3D building's own pool of light, worked out window by window from its model (world/bldlights.js)
      if (!textures.exists(s.key)) continue;                 // not painted yet: fillIn() is on it
      const t = artImage(textures.get(s.key)), x = (s.x - B.x) / 2, y = (s.y - B.y) / 2, w = t.width / 4, h = t.height / 4, low = Math.min(h, 26);
      for (const k of [1, 0.8]) { ctx.globalAlpha = k; ctx.drawImage(t, x, y, w, h); }
      // and on across the street, wider and fainter: a shopfront lights more than its own doorstep
      ctx.globalAlpha = 0.75; ctx.drawImage(t, 0, t.height - low * 4, t.width, low * 4, x - 6, y + h - low + 2, w + 12, low * 2.1);
      continue;
    }
    const depth = s.h || 46;
    for (let k = 0; k < depth; k += 2) {
      const f = 1 - k / depth, grow = k * 0.42;
      ctx.globalAlpha = Math.min(1, 1.35 * f ** 1.6) * (k < 4 ? 0.75 : 1);
      ctx.drawImage(s.row, 0, 0, s.row.width, 1, (s.x - grow - B.x) / 2, (s.y + k - B.y) / 2, (s.w + grow * 2) / 2, 1);
    }
  }
  ctx.globalAlpha = 1;
  for (const l of lights) {
    const [r, g, b] = l.color || LIGHT.lamp, a = l.a ?? 0.8, rx = l.rx / 2, ry = (l.ry ?? l.rx * 0.6) / 2;
    ctx.save(); ctx.translate((l.x - B.x) / 2, (l.y - B.y) / 2); ctx.scale(rx, ry);
    const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    for (const [at, k] of [[0, 1], [0.28, 0.82], [0.55, 0.42], [0.8, 0.13], [1, 0]]) gr.addColorStop(at, `rgba(${r},${g},${b},${a * k})`);
    ctx.fillStyle = gr; ctx.fillRect(-1, -1, 2, 2); ctx.restore();
  }
}
// What a building's night picture throws on the ground in front of it: the colour of its lit windows and doors, column by
// column, from the lowest part of the front. Returns null for a front with nothing lit down there.
export function spillFrom(px, unitsW, unitsH, { low = 30 } = {}) {
  const n = Math.max(2, Math.round(unitsW / 2)), [c, ctx] = canvas(n, Math.max(1, Math.round(low / 2)));
  const cut = Math.min(px.h, low * px.h / unitsH);
  ctx.imageSmoothingEnabled = true; ctx.drawImage(px.img, px.x, px.y + px.h - cut, px.w, cut, 0, 0, c.width, c.height);
  const d = ctx.getImageData(0, 0, c.width, c.height).data, [row, rc] = canvas(n, 1), out = rc.createImageData(n, 1); let any = 0;
  for (let x = 0; x < n; x++) {
    let r = 0, g = 0, b = 0, a = 0;
    for (let y = 0; y < c.height; y++) { const o = (y * n + x) * 4, k = d[o + 3] / 255; r += d[o] * k; g += d[o + 1] * k; b += d[o + 2] * k; a += k; }
    if (a < 0.05) { out.data[x * 4 + 3] = 255; continue; }
    const strong = Math.min(1, a / c.height * 2.6); any += strong;
    out.data[x * 4] = r / a * strong; out.data[x * 4 + 1] = g / a * strong * 0.94; out.data[x * 4 + 2] = b / a * strong * 0.8; out.data[x * 4 + 3] = 255;
  }
  if (any < 1) return null;
  rc.putImageData(out, 0, 0);
  return row;
}
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; }

// Phaser asks whether a 2D canvas can multiply by drawing a picture that has not loaded yet, so it often says no where the
// answer is yes, and the night tint would then paint over the whole town. Ask the canvas itself instead.
function multiplyOnCanvas(r) {
  const M = Phaser.BlendModes.MULTIPLY; if (!r?.blendModes || r.blendModes[M] === 'multiply') return;
  const [, g] = canvas(1, 1); g.globalCompositeOperation = 'multiply';
  if (g.globalCompositeOperation === 'multiply') r.blendModes[M] = 'multiply';
}

// The buildings' own pools of light take a few ms each to work out: one a frame after the street is up, then the picture
// is painted again with them in it. By day nobody sees that; after dark the shopfronts warm up in the first second.
function fillIn(scene, night, lights, spills) {
  night.stopFill?.();
  const left = [...new Set(spills.filter((s) => s.name && !scene.textures.exists(s.key)).map((s) => s.name))]; if (!left.length) return;
  let wait = 2;
  const step = () => {
    if (wait-- > 0) return;
    if (left.length) { const n = left.shift(); spillTexture(scene, n, BLD[n]); wait = night.lit ? 0 : 3; return; }
    night.stopFill(); night.paint(lights, spills);
  };
  night.stopFill = () => { scene.events.off('update', step); night.stopFill = null; };
  scene.events.on('update', step); scene.events.once('shutdown', () => night.stopFill?.());
}

export function nightLight(scene, depth, B) {
  const gl = !!scene.game.renderer?.gl, key = 'lightmap_' + (serial++);
  const [c, ctx] = canvas(Math.ceil(B.w / 2), Math.ceil(B.h / 2)); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, c.width, c.height);
  const tex = scene.textures.addCanvas(key, c);
  scene.events.once('shutdown', () => scene.textures.exists(key) && scene.textures.remove(key));
  let px = null; // the picture's numbers, read when somebody asks and again after it is repainted
  const lightAt = (x, y) => { // 0..1 for red, green, blue, at a point on the ground
    const cx = Math.floor((x - B.x) / 2), cy = Math.floor((y - B.y) / 2); if (cx < 0 || cy < 0 || cx >= c.width || cy >= c.height) return [0, 0, 0];
    px = px || ctx.getImageData(0, 0, c.width, c.height).data; const o = (cy * c.width + cx) * 4; return [px[o] / 255, px[o + 1] / 255, px[o + 2] / 255];
  };
  if (!gl) { // no shaders: the plain tint, and the pools laid over it
    multiplyOnCanvas(scene.game.renderer);
    const r = scene.add.rectangle(0, 0, 10, 10, 0xffffff).setOrigin(0, 0).setDepth(depth).setBlendMode(Phaser.BlendModes.MULTIPLY).setVisible(false);
    const over = scene.add.image(B.x, B.y, key).setOrigin(0, 0).setScale(2).setDepth(depth + 0.5).setBlendMode(LIT).setAlpha(0); over.followsView = true;
    return Object.assign(r, { lightKey: key, lightAt, amb: [1, 1, 1], paint: (l, s = []) => { px = null; paintLight(ctx, B, l, s, scene.textures); tex.refresh(); fillIn(scene, r, l, s); }, setWater() {}, tick() {}, lit: 0,
      setAmbient(rgb, lit) { r.amb = rgb.map(v => v / 255); r.setFillStyle(Phaser.Display.Color.GetColor(rgb[0] | 0, rgb[1] | 0, rgb[2] | 0)); over.setAlpha(lit * 0.4); r.lit = lit; return r; }, follow(v) { r.setPosition(v.x - 64, v.y - 64).setSize(v.width + 128, v.height + 128); } });
  }
  const base = new Phaser.Display.BaseShader('night', FRAG, undefined, { ...lightUniforms(), uAmb: { type: '3f', value: { x: 1, y: 1, z: 1 } }, uMood: { type: '1f', value: 0 }, uWet: { type: '1f', value: 0 } });
  const moodKey = B.place && key + '_mood';
  if (moodKey) {
    const m = moodMap(B.place, B.w / 16, B.h / 16, { x0: B.x / 16, y0: B.y / 16 }), [mc, mx] = canvas(m.w, m.h); mx.putImageData(new ImageData(m.data, m.w, m.h), 0, 0); scene.textures.addCanvas(moodKey, mc);
    scene.events.once('shutdown', () => scene.textures.exists(moodKey) && scene.textures.remove(moodKey));
  }
  let water = null;
  const q = pixelQuad(scene, base, { depth, blend: Phaser.BlendModes.MULTIPLY, setup(S) {
    S.setSampler2D('iChannel0', water?.key || key, 0, water ? CLAMP_NEAR : CLAMP); S.setSampler2D('iChannel1', key, 1, CLAMP); useNoise(S); if (moodKey) S.setSampler2D('iChannel3', moodKey, 3, CLAMP);
  } });
  q.set('uMapAt', { x: B.x, y: B.y }); q.set('uMap', { x: B.w, y: B.h });
  return Object.assign(q.img, {
    quad: q, lightKey: key, lit: 0, moon: !!B.place, bounds: B, lightAt, amb: [1, 1, 1],
    paint(lights, spills = []) { px = null; paintLight(ctx, B, lights, spills, scene.textures); tex.refresh(); q.dirty = true; fillIn(scene, this, lights, spills); return this; },
    setWater(k, at, size) { water = { key: k }; q.shader?.setSampler2D('iChannel0', k, 0, CLAMP_NEAR); q.set('uDepAt', at); q.set('uDep', size); return this; },
    setAmbient(rgb, lit, dark = 0, wet = 0) { q.set('uWet', wet); if (moodKey) q.set('uMood', moodK(dark)); this.lit = lit; this.amb = rgb.map(v => v / 255); q.set('uAmb', { x: rgb[0] / 255, y: rgb[1] / 255, z: rgb[2] / 255 }); q.set('uLit', lit); return this; },
    follow(v) { q.values.uT = world.reducedMotion ? 12 : (scene.time.now / 1000) % 3600; q.update(v); },
  });
}
