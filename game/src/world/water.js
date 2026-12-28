// Moving water for every pond, stream and harbour in the ground picture (world/ground). The bake leaves a map of how far
// each spot of water is from its bank; this draws over it: a net of light in the shallows, swell and gusts of wind on
// open water, the quay's own reflection, foam that laps up the bank and slides back, glints and the path of the sun or
// the moon, petals, leaves or thin ice by season, rings where rain lands, and after dark the lamps and windows on the
// bank drawn out in shivering streaks. Only while there is water on screen. Noise look-ups are what cost: five a spot,
// seven at a frozen edge, and streaks after dark.
// With reduced motion the water holds one still pose.
import { world } from './state.js';
import { pixelQuad } from './pixel-quad.js';
import { GLSL_HEAD, CLAMP, CLAMP_NEAR, lightUniforms, useNoise } from './light.js';

const FRAG = GLSL_HEAD + `
uniform vec3 uShine; uniform vec3 uDeep; uniform float uRain; uniform float uDark; uniform vec2 uFlow; uniform vec4 uIce; uniform float uGlint; uniform vec3 uFleck; uniform vec2 uPath; uniform vec3 uGlow;
void main() {
  vec2 p = uAt + fragCoord * 0.5;
  float d = depthAt(p); if (d <= 0.0) discard; bool iced = p.x > uIce.x && p.y > uIce.y && p.x < uIce.z && p.y < uIce.w;
  if (iced) { // frozen over: milky at the bank, clear and dark further out, cracks, scratches, snow blown into drifts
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
  float open = smoothstep(20.0, 54.0, d);
  // five samples do everything below: wind, swell, the two drifting surfaces and the ragged edge of the foam
  float big = noise(q * vec2(0.03, 0.05)), g = noise((p + big * vec2(60.0, 24.0)) * vec2(0.011, 0.026) - vec2(uT * 0.17, uT * 0.03));
  float n = noise(q * vec2(0.085, 0.17) + vec2(uT * 0.27, uT * 0.16)), m = noise(q * vec2(0.11, 0.21) + vec2(17.0 - uT * 0.24, 5.0 + uT * 0.13)), jag = (noise(p * 0.5) - 0.5) * 1.6;
  float gust = clamp((g + uRain * 0.22 - 0.52) * 5.5, 0.0, 1.0) * open, calm = 1.0 - open;
  // swell: long soft bands rolling toward the near bank, their crests caught by the light a dash at a time
  float sw = fract((p.y * 0.17 + big * 7.0 - uT * 0.9) * 0.15915);
  if (sw > 0.09 && sw < 0.41) { col = uShine; a = 0.05 + 0.04 * open; } else if (sw > 0.6 && sw < 0.9) { col = uDeep; a = 0.10 + 0.10 * open; }
  float cr = fract((p.y * 0.24 + p.x * 0.014 + big * 2.6 + (n - 0.5) * 0.7 - uT * 0.8) * 0.15915);   // 0..1 from one crest to the next, 26 units apart
  if (open > 0.3 && n + g * 0.45 > 0.76) { if (cr < 0.05) { col = uShine; a = 0.55; } else if (cr < 0.13) { col = uDeep; a = 0.3; } }
  // a gust passes: the surface goes dark and breaks into short quick ripples, and out where it blows hardest a crest turns over
  if (gust > 0.0) {
    float rp = fract((p.y * 1.9 + n * 11.0 - uT * 2.6) * 0.15915);
    if (a < 0.3) { if (rp > 0.13 && rp < 0.37 && m > 0.44) { col = uShine; a = gust > 0.5 ? 0.42 : 0.26; } else if (rp > 0.53 || a == 0.0) { col = uDeep; a = gust > 0.5 ? 0.2 : 0.12; } }
    if (gust > 0.6 && m > 0.62 - uRain * 0.05 && (cr < 0.045 || cr > 0.975)) { col = vec3(1.0); a = cr < 0.045 ? 0.85 : 0.4; }
  }
  // the net of light: where two drifting surfaces cross, over the shallows and in sheltered water
  float r = abs(n - m), wid = (0.012 + 0.10 * max(0.0, big - 0.32)) * (0.25 + 0.75 * calm);
  if (r < wid && gust < 0.3) { col = mix(col, uShine, 0.9); a = max(a, (r < wid * 0.4 ? 0.6 : 0.28) * (0.3 + 0.7 * calm)); }
  else if (r < wid + 0.03 && a < 0.3 && calm > 0.2) { col = uDeep; a = max(a, 0.14); }
  // the bank or the quay stands on its head in the water under it, broken up by the ripple
  float up = 7.0 + (n - 0.5) * 9.0;
  if (d > 2.0 && depthAt(p - vec2(0.0, max(1.0, up))) <= 0.0 && fract(p.y * 0.25 + big + uT * 0.12) > 0.22) { col = mix(uDeep, vec3(0.10, 0.12, 0.16), 0.45); a = 0.42; }
  // glints: a cross of light that opens and closes
  vec2 cell = floor(p / vec2(13.0, 10.0)); float h = hash(cell), life = fract(uT * 0.33 + h * 7.0);
  vec2 at = (cell + 0.25 + 0.5 * vec2(fract(h * 57.0), fract(h * 131.0))) * vec2(13.0, 10.0), e = abs(p - at);
  float s = (h > uGlint && d > 3.0) ? 8.8 * max(0.0, life * 3.0 * (1.0 - life * 3.0)) : 0.0;
  if ((e.y < 0.5 && e.x < s) || (e.x < 0.5 && e.y < s * 0.6)) { col = vec3(1.0); a = 0.9 - 0.45 * uDark; }
  // petals or leaves that came down on it, gathered near the banks, riding along
#ifdef FLECK
  {
    vec2 fq = p - vec2(uT * 0.9, 0.0), fc = floor(fq / vec2(15.0, 11.0)); float fh = hash(fc + 11.3);
    if (fh > 0.62) {
      vec2 fa = (fc + vec2(0.2 + 0.6 * fract(fh * 57.0), 0.25 + 0.5 * fract(fh * 131.0))) * vec2(15.0, 11.0) + vec2(uT * 0.9, sin(uT * 1.1 + fh * 40.0) * 0.8), fe = p - fa; float fd = depthAt(fa);
      if (fd > 2.0 && fd < 9.0 + 60.0 * (fh - 0.62) && abs(fe.y) < 0.5 + step(abs(fe.x), 0.5) * 0.5 && abs(fe.x) < 1.5) { col = fe.y < 0.0 ? uFleck : uFleck * (fh > 0.8 ? 0.78 : 0.9); a = 1.0; }
    }
  }
#endif
  // foam lapping at the bank: it runs up quickly, hangs, and slides back
  float beat = abs(fract(uT * 0.127 + big * 1.75) * 2.0 - 1.0), lap = 1.0 + 3.0 * beat * beat;
#ifdef FROST
  if (d < 17.0) { // thin ice along the edge, in plates with dark water between them
    float pl = noise(p * vec2(0.055, 0.085) + 31.0), e1 = 3.0 + 13.0 * noise(p * 0.04 + 63.0) + jag;
    if (d < e1) { float ck = abs(pl - 0.5); if (ck < 0.02) { col = uDeep; a = 0.5; } else { col = d > e1 - 1.0 || ck < 0.045 ? vec3(1.0) : pl > 0.5 ? vec3(0.83, 0.91, 0.97) : vec3(0.74, 0.86, 0.95); a = 0.82; } }
  } else
#endif
  {
    if (d < lap + jag) { col = mix(uShine, vec3(1.0), 0.5); a = max(a, 0.24); }
    if (abs(d - lap - jag) < 0.55) { col = vec3(1.0); a = 0.82; }
    else if (d > lap && d < 5.6 && abs(d - 4.6 - jag) < 0.45 && n > 0.46) { col = vec3(1.0); a = max(a, 0.42 * (1.0 - beat)); }
  }
#ifdef FROST
  if (open > 0.5 && g < 0.36) { col = mix(col, vec3(0.9, 0.95, 1.0), 0.6); a = max(a, g < 0.29 ? 0.17 : 0.09); } // breath on the cold water
#endif
  if (uRain > 0.0) {
    vec2 rc = floor(p / vec2(15.0, 11.0)); float ro = uT * 1.7 + hash(rc) * 5.0, rh = hash(rc + floor(ro) * 1.37), age = fract(ro);
    vec2 ra = (rc + vec2(0.3 + 0.4 * rh, 0.3 + 0.4 * fract(rh * 91.0))) * vec2(15.0, 11.0); float rr = length((p - ra) * vec2(1.0, 1.8));
    if (rh < 0.35 + uRain * 0.5 && abs(rr - age * 6.5) < 0.55) { col = uShine; a = max(a, 0.75 * (1.0 - age)); }
  }
  a *= 1.0 - 0.35 * uDark;
  // the path of the sun, or of the moon, on open water: loose dashes that crowd together toward the middle and wink
  if (uPath.y > 0.0 && d > 9.0) {
    float k = 1.0 - abs(p.x - uPath.x + (n - 0.5) * 22.0) / (20.0 + (p.y - uAt.y) * 0.16);
    if (k > 0.0) {
      float row = floor(p.y / 3.0), gx = p.x + fract(row * 0.381966) * 9.0; vec2 gc = vec2(floor(gx / 9.0), row); float gh = hash(gc + 0.7), on = fract(uT * 0.55 + gh * 13.0);
      vec2 ge = abs(vec2(gx, p.y) - (gc + 0.5) * vec2(9.0, 3.0));
      if (gh < k * uPath.y * min(1.0, 0.15 + open) && on < 0.6 && ge.y < 0.5 && ge.x < (1.0 + 3.6 * k) * 11.0 * on * (0.6 - on)) { col = uGlow; a = 0.55 + 0.4 * k; }
    }
  }
  if (uLit > 0.0) {
    vec3 l = streaks(p) * uLit; float k = max(l.r, max(l.g, l.b));
    if (k > 0.05) { col = mix(col, l / k, smoothstep(0.05, 0.4, k)); a = max(a * (1.0 - k), smoothstep(0.1, 0.9, k) * 0.78); }
  }
  gl_FragColor = vec4(col * a, a);
}`;
const TONE = { spring: [[214, 244, 246], [22, 74, 112]], summer: [[206, 246, 248], [14, 66, 112]], fall: [[222, 236, 232], [26, 62, 92]], winter: [[226, 238, 250], [28, 54, 92]] };
// what lies on the water in a season (its colour), and how rare its glints are
const FLECK = { spring: [250, 206, 220], fall: [226, 128, 58] }, GLINT = { summer: 0.76, spring: 0.82, fall: 0.85, winter: 0.88 };
// the light on open water by how dark it is: a pale noon sparkle, a broad copper road at sundown, the moon's narrow one
export function lightPath(dark) {
  const sun = Math.min(1, dark / 0.34), night = Math.max(0, Math.min(1, (dark - 0.46) / 0.22)), mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  return { amount: dark < 0.34 ? 0.3 + 0.55 * sun : 0.85 - 0.1 * night, colour: mix(mix([255, 252, 232], [255, 206, 138], sun), [240, 246, 255], night) };
}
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
export function movingWater(scene, ground, { season, night, depth = -9.6, flow = [2, 0.6], freeze = true } = {}) {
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
  const at = { x: ground.img.x, y: ground.img.y }, size = { x: dep.w, y: dep.h }, tone = TONE[season] || TONE.summer, slow = season === 'winter' ? 0.55 : 1, fleck = FLECK[season];
  const base = new Phaser.Display.BaseShader('water', (fleck ? '#define FLECK\n' : season === 'winter' ? '#define FROST\n' : '') + FRAG, undefined, { ...lightUniforms(), uShine: { type: '3f', value: v3(tone[0]) }, uDeep: { type: '3f', value: v3(tone[1]) }, uRain: { type: '1f', value: 0 }, uDark: { type: '1f', value: 0 }, uIce: { type: '4f', value: { x: 0, y: 0, z: 0, w: 0 } }, uFlow: { type: '2f', value: { x: flow[0], y: flow[1] } },
    uGlint: { type: '1f', value: GLINT[season] ?? 0.8 }, uFleck: { type: '3f', value: v3(fleck || [0, 0, 0]) }, uPath: { type: '2f', value: { x: 0, y: 0 } }, uGlow: { type: '3f', value: { x: 1, y: 1, z: 1 } } });
  const boxes = bodies.map((b) => ({ x: at.x + b.x, y: at.y + b.y, w: b.w, h: b.h, still: b.x > 0 && b.y > 0 && b.x + b.w < dep.w && b.y + b.h < dep.h }));
  const q = pixelQuad(scene, base, { depth, fps: 12, setup(S) {
    S.setSampler2D('iChannel0', key, 0, CLAMP_NEAR); S.setSampler2D('iChannel1', night?.lightKey || key, 1, CLAMP); useNoise(S);
  } });
  q.set('uDepAt', at); q.set('uDep', size);
  if (night?.bounds) { q.set('uMapAt', { x: night.bounds.x, y: night.bounds.y }); q.set('uMap', { x: night.bounds.w, y: night.bounds.h }); }
  night?.setWater?.(key, at, size);
  const drop = () => scene.textures.exists(key) && scene.textures.remove(key);
  scene.events.once('shutdown', drop);
  return {
    quads: boxes, key, quad: q,
    update(view, { rain = 0 } = {}) {
      const seen = boxes.filter((b) => b.x < view.right && b.y < view.bottom && b.x + b.w > view.x && b.y + b.h > view.y);
      q.img.setVisible(seen.length > 0); if (!seen.length) return;
      const ice = freeze && season === 'winter' && seen.find((b) => b.still);                       // still ponds freeze; a stream or the harbour runs off the map and stays open
      const dark = world.darkness || 0, path = lightPath(dark), wet = rain > 0 ? 0 : path.amount;                 // no sun and no moon in the rain
      Object.assign(q.values, { uPath: { x: view.x + view.width * 0.56, y: wet }, uGlow: v3(path.colour), uT: world.reducedMotion ? 12 : (scene.time.now / 1000 * slow) % 3600, uRain: world.reducedMotion ? 0 : rain, uLit: night?.lit || 0, uDark: Math.min(1, dark / 0.78), uIce: ice ? { x: ice.x, y: ice.y, z: ice.x + ice.w, w: ice.y + ice.h } : { x: 0, y: 0, z: 0, w: 0 } });
      q.update(view, boxes);
    },
    destroy() { q.destroy(); drop(); },
  };
}
