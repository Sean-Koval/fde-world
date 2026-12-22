// Moving water for every pond, stream and harbour in the ground picture (world/ground). The bake leaves a map of how far
// each spot of water is from its bank; this draws over it: slow swell in light and dark bands, a net of light sliding
// across the shallows, foam that laps up the bank and slides back, glints, rings where rain lands, and after dark the
// lamps and windows on the bank drawn out in shivering streaks. One quad per body of water, only while it is on screen.
// With reduced motion the water holds one still pose.
import { world } from './state.js';
import { GLSL_HEAD, CLAMP, CLAMP_NEAR, lightUniforms } from './light.js';

const FRAG = GLSL_HEAD + `
uniform vec3 uShine; uniform vec3 uDeep; uniform float uRain; uniform float uDark; uniform vec2 uFlow; uniform float uIce;
void main() {
  vec2 p = uAt + vec2(fragCoord.x, resolution.y - fragCoord.y); p = (floor(p * 2.0) + 0.5) * 0.5;
  float d = depthAt(p); if (d <= 0.0) discard;
  if (uIce > 0.0) { // frozen over: milky at the bank, clear and dark further out, cracks, scratches, snow blown into drifts
    float q0 = noise(p * vec2(0.05, 0.08)), crack = abs(noise(p * vec2(0.045, 0.07) + 31.0) - 0.5), scr = abs(noise(p * vec2(0.12, 0.03) + 7.0) - noise(p.yx * vec2(0.03, 0.11) + 19.0));
    vec3 ice = mix(vec3(0.86, 0.92, 0.97), vec3(0.60, 0.76, 0.88), smoothstep(2.0, 16.0, d)); float ia = 0.92;
    if (crack < 0.012) ice = vec3(0.95, 0.98, 1.0); else if (crack < 0.024) ice = vec3(0.47, 0.63, 0.79);
    if (scr < 0.01) ice = mix(ice, vec3(1.0), 0.6);
    if (q0 + (noise(p * 0.4) - 0.5) * 0.25 > 0.66) ice = vec3(0.96, 0.97, 1.0);
    if (d < 1.6 + noise(p * 0.3) * 1.5) ice = vec3(0.97, 0.98, 1.0);
    if (uLit > 0.0) ice += streaks(p) * uLit * 0.35;
    gl_FragColor = vec4(min(ice, 1.0) * ia, ia); return;
  }
  vec3 col = vec3(0.0); float a = 0.0; vec2 q = p - uFlow * uT;
  float open = smoothstep(4.0, 26.0, d);
  // swell: long soft bands rolling toward the near bank
  float sw = sin(p.y * 0.17 + noise(q * vec2(0.03, 0.05)) * 7.0 - uT * 0.9);
  if (sw > 0.55) { col = uShine; a = 0.05 + 0.07 * open; } else if (sw < -0.6) { col = uDeep; a = 0.10 + 0.08 * open; }
  // the net of light: where two drifting surfaces cross
  float n = noise(q * vec2(0.085, 0.17) + vec2(uT * 0.22, uT * 0.13)), m = noise(q * vec2(0.11, 0.21) + vec2(17.0 - uT * 0.19, 5.0 + uT * 0.1));
  float r = abs(n - m), patch_ = noise(p * vec2(0.018, 0.03) + vec2(uT * 0.05, 3.0));
  float wid = 0.014 + 0.045 * smoothstep(0.35, 0.8, patch_);
  if (r < wid) { col = mix(col, uShine, 0.9); a = max(a, (r < wid * 0.4 ? 0.62 : 0.3) * (0.35 + 0.65 * smoothstep(0.3, 0.7, patch_))); }
  else if (r < wid + 0.03 && a < 0.3) { col = uDeep; a = 0.16; }
  // glints: a cross of light that opens and closes
  vec2 cell = floor(p / vec2(11.0, 8.0)); float h = hash(cell), life = fract(uT * 0.33 + h * 7.0);
  vec2 at = (cell + 0.25 + 0.5 * vec2(hash(cell + 3.1), hash(cell + 7.7))) * vec2(11.0, 8.0), e = abs(p - at);
  float s = (h > 0.8 && d > 3.0) ? 2.2 * sin(3.1416 * clamp(life * 3.0, 0.0, 1.0)) : 0.0;
  if ((e.y < 0.5 && e.x < s) || (e.x < 0.5 && e.y < s * 0.6)) { col = vec3(1.0); a = 0.9 - 0.45 * uDark; }
  // foam lapping at the bank
  float lap = 2.0 + 1.5 * sin(uT * 0.8 + noise(p * 0.06) * 9.0), jag = (noise(p * 0.5) - 0.5) * 1.6;
  if (d < lap + jag) { col = mix(uShine, vec3(1.0), 0.5); a = max(a, 0.22); }
  if (abs(d - lap - jag) < 0.55) { col = vec3(1.0); a = 0.8; }
  else if (abs(d - lap - jag - 3.5) < 0.4 && noise(p * vec2(0.16, 0.3) + 40.0) > 0.45) { col = vec3(1.0); a = max(a, 0.38); }
  if (uRain > 0.0) {
    vec2 rc = floor(p / vec2(15.0, 11.0)); float rh = hash(rc + floor(uT * 1.7 + hash(rc) * 5.0) * 1.37), age = fract(uT * 1.7 + hash(rc) * 5.0);
    vec2 ra = (rc + vec2(0.3 + 0.4 * rh, 0.3 + 0.4 * hash(rc + rh))) * vec2(15.0, 11.0); float rr = length((p - ra) * vec2(1.0, 1.8));
    if (rh < 0.35 + uRain * 0.5 && abs(rr - age * 6.5) < 0.55) { col = uShine; a = max(a, 0.75 * (1.0 - age)); }
  }
  a *= 1.0 - 0.35 * uDark;
  if (uLit > 0.0) {
    vec3 l = streaks(p) * uLit; float k = max(l.r, max(l.g, l.b));
    if (k > 0.05) { col = mix(col, l / k, smoothstep(0.05, 0.4, k)); a = max(a * (1.0 - k), smoothstep(0.1, 0.9, k) * 0.78); }
  }
  gl_FragColor = vec4(col * a, a);
}`;
const TONE = { spring: [[214, 244, 246], [22, 74, 112]], summer: [[206, 246, 248], [14, 66, 112]], fall: [[222, 236, 232], [26, 62, 92]], winter: [[226, 238, 250], [28, 54, 92]] };
const v3 = (c) => ({ x: c[0] / 255, y: c[1] / 255, z: c[2] / 255 });

// The bodies of water in a depth map, as boxes in map units: neighbouring 16-unit blocks with any water in them.
export function waterBodies(dep, T = 16) {
  const W = Math.ceil(dep.w / T), H = Math.ceil(dep.h / T), on = new Uint8Array(W * H);
  for (let y = 0; y < dep.h; y++) for (let x = 0; x < dep.w; x++) if (dep.data[y * dep.w + x]) on[(y / T | 0) * W + (x / T | 0)] = 1;
  const out = [];
  for (let i = 0; i < on.length; i++) {
    if (on[i] !== 1) continue;
    let x0 = W, y0 = H, x1 = 0, y1 = 0, n = 0; const q = [i]; on[i] = 2;
    while (q.length) {
      const k = q.pop(), x = k % W, y = k / W | 0; n++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const a = x + dx, b = y + dy; if (a >= 0 && b >= 0 && a < W && b < H && on[b * W + a] === 1) { on[b * W + a] = 2; q.push(b * W + a); } }
    }
    out.push({ x: x0 * T, y: y0 * T, w: (x1 - x0 + 1) * T, h: (y1 - y0 + 1) * T, n });
  }
  return out;
}
// ground: what cityGround or zoneGround returned. night: the place's nightLight, for the streaks. flow: units per second.
export function movingWater(scene, ground, { season, night, depth = -9.6, flow = [2, 0.6] } = {}) {
  const dep = ground.depth, none = { update() {}, destroy() {}, quads: [] };
  if (!dep || !scene.game.renderer?.gl) return none;
  const key = 'water_' + ground.key;
  if (!scene.textures.exists(key)) {
    const c = document.createElement('canvas'); c.width = dep.w; c.height = dep.h;
    const ctx = c.getContext('2d'), im = ctx.createImageData(dep.w, dep.h);
    for (let i = 0; i < dep.data.length; i++) { im.data[i * 4] = dep.data[i]; im.data[i * 4 + 3] = 255; }
    ctx.putImageData(im, 0, 0); scene.textures.addCanvas(key, c);
  }
  const bodies = waterBodies(dep); if (!bodies.length) { scene.textures.remove(key); return none; }
  const at = { x: ground.img.x, y: ground.img.y }, size = { x: dep.w, y: dep.h }, tone = TONE[season] || TONE.summer, slow = season === 'winter' ? 0.55 : 1;
  const base = new Phaser.Display.BaseShader('water', FRAG, undefined, { ...lightUniforms(), uShine: { type: '3f', value: v3(tone[0]) }, uDeep: { type: '3f', value: v3(tone[1]) }, uRain: { type: '1f', value: 0 }, uDark: { type: '1f', value: 0 }, uIce: { type: '1f', value: 0 }, uFlow: { type: '2f', value: { x: flow[0], y: flow[1] } } });
  const quads = bodies.map((b) => {
    const s = scene.add.shader(base, at.x + b.x, at.y + b.y, b.w, b.h).setOrigin(0, 0).setDepth(depth), u = s.uniforms;
    s.setSampler2D('iChannel0', key, 0, CLAMP_NEAR); if (night?.lightKey) s.setSampler2D('iChannel1', night.lightKey, 1, CLAMP);
    if (season === 'winter' && b.x > 0 && b.y > 0 && b.x + b.w < dep.w && b.y + b.h < dep.h) u.uIce.value = 1;   // still ponds freeze; a stream or the harbour runs off the map and stays open
    u.uAt.value = { x: s.x, y: s.y }; u.uDepAt.value = at; u.uDep.value = size; u.uT.value = 12;
    if (night?.bounds) { u.uMapAt.value = { x: night.bounds.x, y: night.bounds.y }; u.uMap.value = { x: night.bounds.w, y: night.bounds.h }; }
    return s;
  });
  night?.setWater(key, at, size);
  scene.events.once('shutdown', () => scene.textures.exists(key) && scene.textures.remove(key));
  return {
    quads, key,
    update(view, { rain = 0 } = {}) {
      const t = world.reducedMotion ? 12 : (scene.time.now / 1000 * slow) % 3600;
      for (const s of quads) {
        const vis = s.x < view.right && s.y < view.bottom && s.x + s.width > view.x && s.y + s.height > view.y; s.setVisible(vis); if (!vis) continue;
        const u = s.uniforms; u.uT.value = t; u.uRain.value = world.reducedMotion ? 0 : rain; u.uLit.value = night?.lit || 0; u.uDark.value = Math.min(1, (world.darkness || 0) / 0.78);
      }
    },
    destroy() { for (const s of quads) s.destroy(); if (scene.textures.exists(key)) scene.textures.remove(key); },
  };
}
