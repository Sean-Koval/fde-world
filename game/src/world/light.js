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
import { world } from './state.js';

export const LIGHT = { lamp: [255, 206, 132], shop: [255, 222, 160], cool: [150, 205, 255], fire: [255, 170, 90] };
// The ripple both shaders share, so a streak on the water and the light around it are one thing.
export const GLSL_HEAD = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 resolution; uniform float uT; uniform float uLit; uniform vec2 uAt; uniform vec2 uMapAt; uniform vec2 uMap; uniform vec2 uDepAt; uniform vec2 uDep;
uniform sampler2D iChannel0; uniform sampler2D iChannel1;
varying vec2 fragCoord;
float hash(vec2 p) { p = mod(p, 289.0); return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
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
uniform vec3 uAmb;
void main() {
  vec2 p = uAt + vec2(fragCoord.x, resolution.y - fragCoord.y); p = (floor(p * 2.0) + 0.5) * 0.5;
  vec3 c = uAmb;
  if (uLit > 0.0) {
    vec3 l = depthAt(p) > 0.0 ? streaks(p) : lightAt(p);
    l *= uLit * (0.965 + 0.07 * noise(vec2(p.x * 0.012 + uT * 2.2, p.y * 0.012)));
    float g = mod(floor(p.x * 2.0) + 2.0 * floor(p.y * 2.0), 4.0) * 0.25;   // a light dither so the pools fall off in soft steps
    l = floor(l * 22.0 + g) / 22.0;
    c = uAmb + l * (1.08 - uAmb);
  }
  gl_FragColor = vec4(min(c, 1.0), 1.0);
}`;

let serial = 0;
export const CLAMP = { wrapS: 'clamp_to_edge', wrapT: 'clamp_to_edge', magFilter: 'linear', minFilter: 'linear' };
export const CLAMP_NEAR = { ...CLAMP, magFilter: 'nearest', minFilter: 'nearest' };
export const lightUniforms = () => ({ uT: { type: '1f', value: 0 }, uLit: { type: '1f', value: 0 }, uAt: { type: '2f', value: { x: 0, y: 0 } }, uMapAt: { type: '2f', value: { x: 0, y: 0 } }, uMap: { type: '2f', value: { x: 1, y: 1 } }, uDepAt: { type: '2f', value: { x: 0, y: 0 } }, uDep: { type: '2f', value: { x: 0, y: 0 } } });

// The lamplight picture: lights are round pools, spills are the strips of light a lit shopfront throws on the pavement.
export function paintLight(ctx, B, lights, spills) {
  const w = ctx.canvas.width, h = ctx.canvas.height;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'lighter'; ctx.imageSmoothingEnabled = true;
  for (const s of spills) {                                  // s: { x, y, w, h?, row: canvas one pixel high }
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

export function nightLight(scene, depth, B) {
  const gl = !!scene.game.renderer?.gl, key = 'lightmap_' + (serial++);
  const [c, ctx] = canvas(Math.ceil(B.w / 2), Math.ceil(B.h / 2)); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, c.width, c.height);
  const tex = scene.textures.addCanvas(key, c);
  scene.events.once('shutdown', () => scene.textures.exists(key) && scene.textures.remove(key));
  if (!gl) { // no shaders: the plain tint, and the pools laid over it
    const r = scene.add.rectangle(0, 0, 10, 10, 0xffffff).setOrigin(0, 0).setDepth(depth).setBlendMode(Phaser.BlendModes.MULTIPLY).setVisible(false);
    const over = scene.add.image(B.x, B.y, key).setOrigin(0, 0).setScale(2).setDepth(depth + 0.5).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0);
    return Object.assign(r, { lightKey: key, paint: (l, s) => { paintLight(ctx, B, l, s); tex.refresh(); }, setWater() {}, tick() {}, lit: 0,
      setAmbient(rgb, lit) { r.setFillStyle(Phaser.Display.Color.GetColor(rgb[0] | 0, rgb[1] | 0, rgb[2] | 0)); over.setAlpha(lit * 0.4); r.lit = lit; return r; }, follow(v) { r.setPosition(v.x - 64, v.y - 64).setSize(v.width + 128, v.height + 128); } });
  }
  const base = new Phaser.Display.BaseShader('night', FRAG, undefined, { ...lightUniforms(), uAmb: { type: '3f', value: { x: 1, y: 1, z: 1 } } });
  const q = scene.add.shader(base, 0, 0, 10, 10).setOrigin(0, 0).setDepth(depth).setVisible(false);
  { const draw = q.flush, R = scene.game.renderer; q.flush = function () { R.setBlendMode(Phaser.BlendModes.MULTIPLY, true); draw.call(this); R.setBlendMode(0, true); }; } // Phaser puts the blend back to normal just before a shader draws
  q.lightKey = key; q.lit = 0; q.bounds = B;
  q.setSampler2D('iChannel0', key, 0, CLAMP); q.setSampler2D('iChannel1', key, 1, CLAMP);
  q.uniforms.uMapAt.value = { x: B.x, y: B.y }; q.uniforms.uMap.value = { x: B.w, y: B.h };
  q.paint = (lights, spills = []) => { paintLight(ctx, B, lights, spills); tex.refresh(); return q; };
  q.setWater = (k, at, size) => { q.setSampler2D('iChannel0', k, 0, CLAMP_NEAR); q.uniforms.uDepAt.value = at; q.uniforms.uDep.value = size; return q; };
  q.setAmbient = (rgb, lit) => { q.uniforms.uAmb.value = { x: rgb[0] / 255, y: rgb[1] / 255, z: rgb[2] / 255 }; q.lit = lit; q.uniforms.uLit.value = lit; return q; };
  q.follow = (v) => { const x = Math.floor(v.x) - 64, y = Math.floor(v.y) - 64; q.setPosition(x, y); q.width = Math.ceil(v.width) + 130; q.height = Math.ceil(v.height) + 130; q.uniforms.uAt.value.x = x; q.uniforms.uAt.value.y = y; if (!world.reducedMotion) q.uniforms.uT.value = (scene.time.now / 1000) % 3600; };
  return q;
}
