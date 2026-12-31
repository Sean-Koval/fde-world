// Moving water for the side zones: a current you can see in streams and ditches, water falling over weirs with foam
// and spray at the foot, rings spreading on ponds (and on every bit of water and every puddle when it rains), glints,
// lily pads that bob, and now and then a fish. In winter ponds and puddles freeze; streams still run, slower, between
// ice at the banks. With reduced motion it draws one still frame.
//
// waterFx(z, spec) draws under the props (just above the terrain canvas) and returns { update(dt) } for the layout's
// update. spec (all in tiles):
//   flows:   [{ x0, x1, y0, y1, dir: 's' | 'e', speed }]  running water; a flow touching the map's top or bottom edge
//            runs on past it (the scenery past the edge shows the same stream)
//   falls:   [{ x0, x1, y }]                               a drop across the water at row y (the sill is drawn by the layout)
//   ponds:   [{ tiles: [[x, y], ...], lilies: n, fish }]   still water
//   puddles: [{ x, y, w, h }]                              px, on the ground
//   rows:    map height in tiles (for the edge run-on); skirt: how many tiles past the edge to carry it
import { world } from './state.js';
import { hash2 } from './util.js';
import { currentSeason, currentWeather } from './seasons.js';

const T = 16;
const LIGHT = 0xdcf0ff, DEEP = 0x14325a, FOAM = 0xfbf7ef, ICE = 0xe6eef8;

export function waterFx(z, spec) {
  const season = currentSeason(), winter = season === 'winter';
  const still = z.add.graphics().setDepth(-9.45);      // things that don't move (ice, pad shadows)
  const g = z.add.graphics().setDepth(-9.4);           // redrawn every frame
  const sea = !!(z.groundArt?.depth && z.game.renderer?.gl);   // world/water.js already moves the water: here only what floats, falls or splashes
  const rows = spec.rows || 28, skirt = spec.skirt || 0;
  const pondSet = new Set(), flowSet = new Set();
  for (const p of spec.ponds || []) for (const [x, y] of p.tiles) pondSet.add(`${x},${y}`);
  const flows = (spec.flows || []).map((f, k) => {
    const y0 = f.y0 === 0 ? -skirt : f.y0, y1 = f.y1 === rows - 1 ? rows - 1 + skirt : f.y1;
    for (let y = f.y0; y <= f.y1; y++) for (let x = f.x0; x <= f.x1; x++) flowSet.add(`${x},${y}`);
    const X0 = f.x0 * T, X1 = (f.x1 + 1) * T, Y0 = y0 * T, Y1 = (y1 + 1) * T;
    const along = f.dir === 'e' ? X1 - X0 : Y1 - Y0, across = f.dir === 'e' ? Y1 - Y0 : X1 - X0;
    const n = Math.max(4, Math.round(along * across / 48));
    const streaks = [];
    for (let i = 0; i < n; i++) {
      const h = hash2(i * 13 + k * 101, i * 7 + 3);
      streaks.push({ lane: 2 + (h % Math.max(1, across - 4)), len: 3 + (h >> 4) % 5, v: 0.75 + ((h >> 8) % 6) * 0.1, ph: (h >> 3) % along, dark: i % 3 === 0 });
    }
    return { ...f, X0, X1, Y0, Y1, along, across, streaks, speed: (f.speed || 26) * (winter ? 0.6 : 1) };
  });
  const isWater = (px, py) => { if (sea) { const d = z.groundArt.depth, X = Math.floor(px - z.groundArt.img.x), Y = Math.floor(py - z.groundArt.img.y); return X >= 0 && Y >= 0 && X < d.w && Y < d.h && d.data[Y * d.w + X] > 1; } const x = Math.floor(px / T), y = Math.floor(py / T); return pondSet.has(`${x},${y}`) || flowSet.has(`${x},${y}`); };

  // ponds: lily pads at fixed spots (none in winter, when the pond is iced over)
  const lilies = [];
  for (const p of spec.ponds || []) {
    const n = winter ? 0 : (p.lilies || 0), inner = p.tiles.filter(([x, y]) => pondSet.has(`${x - 1},${y}`) || pondSet.has(`${x + 1},${y}`));
    for (let i = 0; i < n && inner.length; i++) {
      const [x, y] = inner[hash2(i * 5, 17) % inner.length], h = hash2(x * 3 + i, y * 5);
      lilies.push({ x: x * T + 3 + h % 9, y: y * T + 4 + (h >> 4) % 8, flower: i % 3 === 0, ph: i * 1.7 });
    }
  }
  if (winter && !sea) {
    for (const p of spec.ponds || []) for (const [x, y] of p.tiles) {
      const X = x * T, Y = y * T, h = hash2(x, y);
      still.fillStyle(ICE, 0.78).fillRect(X, Y, T, T);
      still.fillStyle(0xffffff, 0.55).fillRect(X + 2 + h % 6, Y + 3 + (h >> 4) % 6, 5, 1);
      still.fillStyle(0x9fb4cc, 0.6).fillRect(X + (h >> 3) % 10, Y + 9, 6, 1).fillRect(X + 5 + (h >> 3) % 10, Y + 10, 1, 3);
    }
    for (const f of flows) {                            // ice shelves along the banks
      for (let y = f.Y0; y < f.Y1; y += 2) {
        const h = hash2(f.X0 + y, 7);
        if (f.dir === 'e') continue;
        still.fillStyle(ICE, 0.85).fillRect(f.X0, y, 2 + h % 3, 2).fillRect(f.X1 - 2 - (h >> 3) % 3, y, 2 + (h >> 3) % 3, 2);
      }
    }
  }
  const puddles = (spec.puddles || []).map((p, i) => ({ ...p, ph: i * 0.9 }));
  if (winter) for (const p of puddles) { still.fillStyle(ICE, 0.7).fillRect(p.x + 1, p.y + 1, p.w - 2, p.h - 2); still.fillStyle(0xffffff, 0.7).fillRect(p.x + 2, p.y + 2, Math.max(2, p.w - 6), 1); }

  const rings = [];
  let clock = 0, nextRing = 0.4, nextFish = 5, fish = null, nextRain = 0;
  const ring = (x, y, max = 7, life = 1.6, a = 0.55) => { if (rings.length < 60) rings.push({ x, y, age: 0, max, life, a }); };
  const raining = () => { const w = currentWeather(season); return w.kind === 'rain'; };

  const drawRing = (r) => {
    const k = r.age / r.life, rx = 1 + k * r.max, ry = rx * 0.55, alpha = r.a * (1 - k);
    const steps = Math.max(8, Math.round(rx * 5));
    g.fillStyle(LIGHT, alpha);
    let last = '';
    for (let i = 0; i < steps; i++) {
      const t = (i / steps) * Math.PI * 2, px = Math.round(r.x + Math.cos(t) * rx), py = Math.round(r.y + Math.sin(t) * ry), key = px + ',' + py;
      if (key === last || !(r.dry || isWater(px, py))) continue;
      last = key; g.fillRect(px, py, 1, 1);
    }
  };

  function draw() {
    g.clear();
    const t = clock;
    // running water: light and dark streaks carried along, wobbling a little, flecks of foam at the banks
    if (!sea) for (const f of flows) {
      for (const s of f.streaks) {
        const d = (s.ph + t * f.speed * s.v) % f.along, wob = Math.round(Math.sin((d + s.lane * 3) / 7) * 1);
        if (f.dir === 'e') g.fillStyle(s.dark ? DEEP : LIGHT, s.dark ? 0.28 : 0.55).fillRect(f.X0 + d, f.Y0 + s.lane + wob, s.len, 1);
        else g.fillStyle(s.dark ? DEEP : LIGHT, s.dark ? 0.28 : 0.55).fillRect(f.X0 + s.lane + wob, f.Y0 + d, 1, s.len);
      }
      const foamN = Math.round(f.along / 6);
      for (let i = 0; i < foamN; i++) {
        const h = hash2(i, f.X0 + f.Y0), d = (h % f.along + t * f.speed * 0.6) % f.along, side = i % 2, a = 0.35 + 0.35 * Math.abs(Math.sin(t * 3 + i));
        if (f.dir === 'e') g.fillStyle(FOAM, a).fillRect(f.X0 + d, side ? f.Y1 - 2 : f.Y0 + 1, 2, 1);
        else g.fillStyle(FOAM, a).fillRect(side ? f.X1 - 2 : f.X0 + 1, f.Y0 + d, 1, 2);
      }
    }
    // falls: a sheet of water pouring over the sill, white water boiling at its foot, spray and a little mist
    for (const w of spec.falls || []) {
      const X0 = w.x0 * T, X1 = (w.x1 + 1) * T, Y = w.y * T + 3;
      g.fillStyle(0x9fd0f0, 0.55).fillRect(X0 + 1, Y, X1 - X0 - 2, 9);
      for (let x = X0 + 1; x < X1 - 1; x++) {
        const h = hash2(x, w.y), off = (h % 9 + t * 40 * (0.8 + (h >> 4) % 4 * 0.12)) % 9;
        g.fillStyle(FOAM, 0.85).fillRect(x, Y + Math.floor(off), 1, 3);
        if ((x + Math.floor(t * 10)) % 4 === 0) g.fillStyle(LIGHT, 0.9).fillRect(x, Y, 1, 2);
      }
      for (let k = 0; k < 9; k++) {                     // the boil at the foot
        const h = hash2(k + Math.floor(t * 9) * 17, w.y), x = X0 + h % (X1 - X0 - 3), s = 1 + (h >> 5) % 3;
        g.fillStyle(FOAM, 0.75).fillRect(x, Y + 9 + (h >> 3) % 4, s + 1, s);
      }
      for (let k = 0; k < 6; k++) {                     // spray: drops thrown up and falling back
        const ph = (t * 1.4 + k * 0.37) % 1, x = X0 + 2 + (hash2(k, w.x0) % (X1 - X0 - 4)) + Math.round((ph - 0.5) * (k % 2 ? 4 : -4));
        g.fillStyle(0xffffff, 0.8 * (1 - ph)).fillRect(x, Math.round(Y + 10 - Math.sin(ph * Math.PI) * 6), 1, 1);
      }
      g.fillStyle(0xffffff, 0.08 + 0.05 * Math.sin(t * 2)).fillRect(X0 - 2, Y + 6, X1 - X0 + 4, 8);
      if (!winter && Math.floor(t * 4) !== Math.floor((t - 0.016) * 4) && pondSet.has(`${w.x0},${w.y + 1}`)) ring(X0 + (X1 - X0) / 2, Y + 15, 6, 1.1, 0.6);
    }
    // ponds: glints that come and go, bobbing lily pads, rings
    if (!winter && !sea) for (const p of spec.ponds || []) {
      p.tiles.forEach(([x, y], i) => {
        const h = hash2(x * 11, y * 3), a = Math.max(0, Math.sin(t * 1.3 + h % 7));
        if (a > 0.6) g.fillStyle(0xffffff, (a - 0.6) * 1.6).fillRect(x * T + 3 + h % 9 + Math.round(Math.sin(t * 0.5 + i)), y * T + 5 + (h >> 4) % 7, 3, 1);
      });
    }
    for (const l of lilies) {
      const bob = Math.round(Math.sin(t * 1.2 + l.ph) * 0.6);
      g.fillStyle(0x24401f, 0.5).fillRect(l.x - 2, l.y + 2 + bob, 7, 1);
      g.fillStyle(0x3f7a34, 1).fillRect(l.x - 2, l.y + bob, 7, 2).fillRect(l.x - 1, l.y - 1 + bob, 5, 1).fillRect(l.x - 1, l.y + 2 + bob, 5, 1);
      g.fillStyle(0x6fae52, 1).fillRect(l.x - 1, l.y + bob, 2, 1);
      g.fillStyle(0x2c5a26, 1).fillRect(l.x + 2, l.y - 1 + bob, 1, 2);        // the notch
      if (l.flower) { g.fillStyle(0xf4a6c0, 1).fillRect(l.x, l.y - 2 + bob, 3, 2); g.fillStyle(0xfff1b8, 1).fillRect(l.x + 1, l.y - 2 + bob, 1, 1); }
    }
    if (fish) {
      const k = fish.age / 0.7, x = Math.round(fish.x + (k - 0.5) * 8), y = Math.round(fish.y - Math.sin(k * Math.PI) * 7);
      g.fillStyle(0x0b0c14, 1).fillRect(x - 2, y - 1, 5, 3); g.fillStyle(0xf08a4b, 1).fillRect(x - 1, y, 3, 1); g.fillStyle(0xf08a4b, 1).fillRect(x + (k < 0.5 ? -3 : 3), y - 1, 1, 2);
    }
    // puddles: the sky's light sliding across them
    if (!winter) for (const p of puddles) {
      const s = (Math.sin(t * 0.6 + p.ph) + 1) / 2, x = p.x + 1 + Math.round(s * (p.w - 5));
      g.fillStyle(0xffffff, 0.45).fillRect(x, p.y + 1, 3, 1);
      g.fillStyle(0xbfe0ff, 0.35).fillRect(p.x + p.w - 3 - Math.round(s * (p.w - 6)), p.y + p.h - 2, 2, 1);
    }
    for (const r of rings) drawRing(r);
  }

  function step(dt) {
    clock += dt;
    for (const r of rings) r.age += dt;
    for (let i = rings.length - 1; i >= 0; i--) if (rings[i].age >= rings[i].life) rings.splice(i, 1);
    if (!winter && (spec.ponds || []).length) {
      if ((nextRing -= dt) <= 0) {
        nextRing = 0.7 + (hash2(Math.floor(clock * 10), 3) % 9) / 10;
        const all = spec.ponds.flatMap(p => p.tiles), [x, y] = all[hash2(Math.floor(clock * 7), 11) % all.length];
        ring(x * T + 4 + hash2(x, Math.floor(clock)) % 8, y * T + 4 + hash2(y, Math.floor(clock)) % 8, 5, 1.8, 0.45);
      }
      if (fish) { fish.age += dt; if (fish.age >= 0.7) { ring(fish.x + 4, fish.y, 7, 1.4, 0.7); fish = null; } }
      else if ((nextFish -= dt) <= 0 && spec.ponds.some(p => p.fish)) {
        nextFish = 7 + hash2(Math.floor(clock), 5) % 7;
        const all = spec.ponds.filter(p => p.fish).flatMap(p => p.tiles), [x, y] = all[hash2(Math.floor(clock * 3), 9) % all.length];
        fish = { x: x * T + 6, y: y * T + 9, age: 0 }; ring(fish.x - 4, fish.y, 4, 0.8, 0.6);
      }
    }
    if (raining()) {                                    // raindrops on every bit of water and on the puddles
      if ((nextRain -= dt) <= 0) {
        nextRain = 0.05;
        const spots = [...(winter ? [] : [...pondSet]), ...flowSet];
        if (spots.length) { const [x, y] = spots[hash2(Math.floor(clock * 37), 1) % spots.length].split(',').map(Number); ring(x * T + hash2(Math.floor(clock * 13), x) % 16, y * T + hash2(y, Math.floor(clock * 17)) % 16, 3, 0.6, 0.6); }
        if (!winter && puddles.length) { const p = puddles[hash2(Math.floor(clock * 23), 2) % puddles.length]; const r = { x: p.x + 2 + hash2(Math.floor(clock * 29), 4) % Math.max(1, p.w - 4), y: p.y + 1 + hash2(5, Math.floor(clock * 31)) % Math.max(1, p.h - 2), age: 0, max: 2, life: 0.5, a: 0.6, dry: true }; rings.push(r); }
      }
    }
    draw();
  }

  if (world.reducedMotion) { clock = 1.3; draw(); return { update() {}, rings }; }
  draw();
  return { update: step, rings };
}
