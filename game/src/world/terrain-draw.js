// Draws a side zone's terrain (world/terrain.js) in the game's 3/4 view and gives it colliders: retaining walls and
// grass banks on the lower tile south of each drop, a lip along higher ground's north edge, a thin side face on east
// and west drops, stairs and ramps, gravel and ballast, a stone kerb round water, and undergrowth in the woods.
// One canvas per zone and season, drawn under the props. Faces that meet the map's east or west edge carry on past
// it, so a window wider than the map (and the scenery past its edges) never shows a wall cut off in mid air.
// Also the walk across levels for a tap: Zone.js walks straight at a tapped point, which would stop at a wall, so
// terrainWalk() turns a tap into a route along the stairs (world/terrain.js route()).
import { T, terrainColliders, dropEdges, route, turns } from './terrain.js';
import { makeCanvas, hash2 } from './util.js';
import { currentSeason } from './seasons.js';
import { standing } from './follow.js';

export const EXTRA = 24;            // tiles drawn past the east and west edges
const FACE = {
  concrete: { body: '#8c8f9b', light: '#b4b6c1', dark: '#5d6070', line: 'rgba(11,12,20,0.18)', side: '#6f7280' },
  limestone: { body: '#cfc3a3', light: '#e4dbc2', dark: '#6e6a5e', line: 'rgba(84,72,52,0.35)', side: '#a99c7c' },
  bank: { body: '#5a7f3f', light: '#7aa653', dark: '#3f5b2c', line: 'rgba(60,44,24,0.35)', side: '#4d6b36' },
};
const SNOW = '#f4f6fa';

// Puddles: on flat gravel (ballast) away from walls and rails, a few per map, always in the same places.
export function puddlesOf(t) {
  const out = [];
  for (let y = 1; y < t.H - 1; y++) for (let x = 1; x < t.W - 1; x++) {
    const h = hash2(x * 17 + 3, y * 29 + 1);
    if (h % 13 || t.style[y][x] !== 'ballast' || t.kind[y][x] !== 'walk') continue;
    if ([[0, 1], [0, -1], [1, 0], [-1, 0]].some(([dx, dy]) => t.kind[y + dy][x + dx] !== 'walk' || t.level[y + dy][x + dx] !== t.level[y][x])) continue;
    out.push({ x: x * T + 1 + h % 3, y: y * T + 4 + (h >> 4) % 4, w: 12 + (h >> 7) % 3, h: 6 });
  }
  return out;
}

export function drawTerrain(z, t, { id }) {
  const season = currentSeason(), key = `terrain_${id}_${season}`;
  if (!z.textures.exists(key)) z.textures.addCanvas(key, paint(t, season));
  z.add.image(-EXTRA * T, 0, key).setOrigin(0, 0).setDepth(-9.6);
  for (const r of terrainColliders(t)) z.addStatic(r.x, r.y, r.w, r.h).terrain = true;
  z.terrain = t;
}

function paint(t, season) {
  const W = t.W + 2 * EXTRA, [c, ctx] = makeCanvas(W * T, t.H * T), O = EXTRA * T;
  const px = (col, x, y, w = 1, h = 1) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
  const winter = season === 'winter', fall = season === 'fall';
  const st = (x, y) => t.inside(x, y) ? t.style[y][x] : null;
  const kd = (x, y) => t.inside(x, y) ? t.kind[y][x] : null;

  // ground dressing first
  for (let y = 0; y < t.H; y++) for (let x = 0; x < t.W; x++) {
    const X = O + x * T, Y = y * T, s = st(x, y), k = kd(x, y), h = hash2(x, y);
    if (s === 'ballast' || s === 'siding' || s === 'stock' || s === 'sleepers' || s === 'tower') { // grey-brown ballast over the sandy path tile
      px(winter ? 'rgba(244,246,250,0.35)' : 'rgba(96,92,96,0.38)', X, Y, T, T);
      for (let i = 0; i < 7; i++) { const r = hash2(x * 7 + i, y * 13 - i); px(i % 2 ? '#4a4850' : '#a8a2a0', X + r % 15, Y + (r >> 4) % 15, 1, 1); }
      if (!winter && s === 'ballast' && h % 6 === 0) {     // weeds coming up through it
        const wx = X + 2 + (h >> 3) % 10, wy = Y + 4 + (h >> 6) % 8;
        px(fall ? '#8a7a3a' : '#4f7a3a', wx, wy, 1, 3); px(fall ? '#a08a42' : '#6a9a48', wx + 1, wy - 1, 1, 4); px(fall ? '#8a7a3a' : '#4f7a3a', wx + 2, wy + 1, 1, 2);
      }
      if (s === 'ballast' && h % 13 === 5) { px('rgba(20,18,24,0.28)', X + 3 + h % 6, Y + 6, 6, 3); px('rgba(20,18,24,0.18)', X + 2 + h % 6, Y + 7, 8, 1); } // oil stain
    } else if (s === 'gravel') {
      for (let i = 0; i < 5; i++) { const r = hash2(x * 5 + i, y * 11 + i); px(i % 2 ? 'rgba(80,70,60,0.5)' : 'rgba(255,250,235,0.6)', X + r % 15, Y + (r >> 4) % 15, 1, 1); }
    } else if (s === 'pad' || s === 'napkin') {             // the test pad: poured concrete, hatched safety lines at its edges
      px('rgba(112,118,134,0.42)', X, Y, T, T); if (hash2(x, y) % 4 === 0) px('rgba(11,12,20,0.12)', X + 3, Y + 5, 6, 1);
      const padN = st(x, y - 1) === 'pad' || st(x, y - 1) === 'napkin';
      if (s === 'pad' && (!t.inside(x, y - 1) || !padN)) for (let i = 0; i < T; i += 4) px(i % 8 ? '#2b2c36' : '#f2c14e', X + i, Y + 1, 4, 2);
    } else if (s === 'platform') {                          // platform edge on the track side: yellow safety line
      if (st(x, y - 1) === 'track') { px('#0b0c14', X, Y, T, 1); px('#f2c14e', X, Y + 2, T, 2); }
    } else if (s === 'bridge') {
      px('#6d4a3a', X, Y, T, T); for (let yy = 1; yy < T; yy += 4) px('#5a3a2c', X, Y + yy, T, 1);
      if (st(x - 1, y) !== 'bridge') { px('#0b0c14', X, Y, 1, T); px('#9a5a44', X + 1, Y, 3, T); px('#c47a5e', X + 1, Y, 1, T); }
      if (st(x + 1, y) !== 'bridge') { px('#9a5a44', X + T - 4, Y, 3, T); px('#0b0c14', X + T - 1, Y, 1, T); }
    } else if (k === 'block' && s === 'woods') {           // undergrowth between the trees: the woods look solid
      for (let i = 0; i < 3; i++) {
        const r = hash2(x * 3 + i, y * 5 + 2 * i), bx = X + (r % 12), by = Y + ((r >> 5) % 12), w = 5 + (r >> 9) % 5;
        px(winter ? '#dfe5ee' : fall && i === 0 ? '#7a5a2e' : '#2c4d2e', bx, by + 1, w, 4); px(winter ? '#c9d2df' : '#3c6a3a', bx + 1, by, w - 2, 2);
      }
    } else if (k === 'block' && s === 'fence') {           // chain-link fence on posts
      px('#3b3d4c', X + 7, Y, 2, T); for (let yy = 0; yy < T; yy += 3) px('rgba(180,182,196,0.7)', X + 3, Y + yy, 10, 1);
    } else if (k === 'water') {
      const stream = s === 'stream';
      const edge = (nx, ny) => t.inside(nx, ny) && kd(nx, ny) !== 'water';
      {                                                     // deeper away from the banks (the current: world/water-fx.js)
        const a = edge(x - 1, y) ? 4 : 0, b = edge(x + 1, y) ? 4 : 0, c2 = edge(x, y - 1) ? 4 : 0, d = edge(x, y + 1) ? 4 : 0;
        px(stream ? 'rgba(20,60,110,0.2)' : 'rgba(40,60,70,0.25)', X + a, Y + c2, T - a - b, T - c2 - d);
      }
      if (edge(x, y - 1)) { px('#6e6a5e', X, Y, T, 3); px('#a8a296', X, Y, T, 1); }
      if (edge(x, y + 1)) { px('#8c8676', X, Y + T - 3, T, 3); px('#5a564c', X, Y + T - 1, T, 1); }
      if (edge(x - 1, y)) { px('#8c8676', X, Y, 2, T); }
      if (edge(x + 1, y)) { px('#8c8676', X + T - 2, Y, 2, T); }
      if (h % 7 === 0 && !winter && edge(x + 1, y)) { px('#4f7a3a', X + T - 5, Y + 3, 1, 6); px('#4f7a3a', X + T - 4, Y + 5, 1, 5); } // reeds
    } else if (s === 'buffer') {                            // a buffer stop at the end of the rails
      px('#0b0c14', X + 2, Y + 3, 12, 11); px('#a8432f', X + 3, Y + 4, 10, 9); px('#d0604a', X + 3, Y + 4, 10, 2);
      px('#f2c14e', X + 4, Y + 8, 3, 2); px('#f2c14e', X + 9, Y + 8, 3, 2);
    }
  }

  for (const p of puddlesOf(t)) {                          // puddles on the gravel (their glints move: world/water-fx.js)
    const X = O + p.x, Y = p.y, wet = 'rgba(58,52,48,0.45)';
    px(wet, X + 1, Y - 1, p.w - 2, p.h + 2); px(wet, X - 1, Y + 1, p.w + 2, p.h - 2);                 // damp gravel round it
    px('#3c4a5e', X + 2, Y, p.w - 4, p.h); px('#3c4a5e', X, Y + 1, p.w, p.h - 2);                     // the water, rounded
    px('#6f8fb4', X + 2, Y + 1, p.w - 4, p.h - 2); px('#8fb0d4', X + 1, Y + 2, p.w - 2, p.h - 4);     // the sky in it
    px('#a9c6e4', X + 3, Y + p.h - 3, p.w - 7, 1); px('#2b3646', X + 2, Y + 1, p.w - 4, 1);           // light far side, shade near the edge
  }

  // faces: a retaining wall or bank on every face tile, carried on past the east and west edges
  const faceAt = (x, y) => {
    const s = st(x, y) || 'concrete', P = FACE[s] || FACE.concrete, X = O + x * T, Y = y * T, top = kd(x, y - 1) !== 'face';
    px(P.body, X, Y, T, T);
    if (s === 'concrete') {
      for (let i = 0; i < T; i += 8) px(P.line, X + i, Y + 3, 1, T - 4);
      px(P.line, X, Y + 9, T, 1);
      if (hash2(x, y) % 3 === 0) { px('rgba(138,90,58,0.55)', X + 5 + hash2(y, x) % 6, Y + 4, 1, 7); px('rgba(138,90,58,0.3)', X + 6 + hash2(y, x) % 6, Y + 6, 1, 6); }
    } else if (s === 'limestone') {
      for (let r = 0; r < 3; r++) { const yy = Y + 4 + r * 4; px(P.line, X, yy, T, 1); for (let i = (r % 2) * 4; i < T; i += 8) px(P.line, X + i, yy + 1, 1, 3); }
      if (!winter && hash2(x, y) % 4 === 0) { px('#3f6d3a', X + 2 + hash2(y, x) % 8, Y + 3, 4, 6); px('#5c9a4e', X + 3 + hash2(y, x) % 8, Y + 4, 2, 2); }
    } else {                                                // bank: earth showing through the grass on the slope
      for (let i = 0; i < 4; i++) { const r = hash2(x * 4 + i, y); px(P.line, X + r % 14, Y + 6 + (r >> 4) % 8, 2, 1); }
      for (let i = 0; i < T; i += 3) px(P.light, X + i, Y + 3 + (hash2(x + i, y) % 3), 1, 2);
    }
    if (top) { px(P.dark, X, Y, T, 1); px(winter ? SNOW : P.light, X, Y + 1, T, 2); }
    px(P.dark, X, Y + T - 1, T, 1);
    if (kd(x, y + 1) !== 'face') px('rgba(11,12,20,0.22)', X, Y + T, T, 3);   // the wall's shadow on the ground below
    for (const dx of [-1, 1]) {                             // ends of a wall run
      const n = kd(x + dx, y); if (n === 'face' || n === 'stairs' || n === 'ramp' || !t.inside(x + dx, y)) continue;
      px(P.dark, dx < 0 ? X : X + T - 1, Y, 1, T);
    }
  };
  for (let y = 0; y < t.H; y++) for (let x = 0; x < t.W; x++) if (kd(x, y) === 'face') faceAt(x, y);
  for (let y = 0; y < t.H; y++) for (const [edge, dir] of [[t.W - 1, 1], [0, -1]]) {
    if (kd(edge, y) !== 'face') continue;
    const tmp = ctx.getImageData(O + edge * T, y * T, T, T + 3);
    for (let k = 1; k <= EXTRA; k++) ctx.putImageData(tmp, O + (edge + dir * k) * T, y * T);
  }

  // stairs and ramps
  for (let y = 0; y < t.H; y++) for (let x = 0; x < t.W; x++) {
    const k = kd(x, y); if (k !== 'stairs' && k !== 'ramp') continue;
    const s = st(x, y), X = O + x * T, Y = y * T, P = FACE[s] || FACE.concrete;
    if (k === 'stairs') {
      for (let i = 0; i < 4; i++) { px(i % 2 ? P.body : P.light, X, Y + i * 4, T, 3); px(P.dark, X, Y + i * 4 + 3, T, 1); }
      if (winter) for (let i = 0; i < 4; i++) px(SNOW, X + 1, Y + i * 4, T - 2, 1);
    } else {
      px(s === 'hazard' ? '#9fa1ab' : '#c6bba0', X, Y, T, T);
      for (let i = 2; i < T; i += 4) px(s === 'hazard' ? 'rgba(11,12,20,0.18)' : 'rgba(84,72,52,0.25)', X + 1, Y + i, T - 2, 1);
    }
    for (const dx of [-1, 1]) {                             // cheeks where the stair meets the wall or a drop
      if (t.isStep(x + dx, y)) continue;
      const cx = dx < 0 ? X : X + T - 2;
      if (s === 'hazard') for (let i = 0; i < T; i += 4) px(i % 8 ? '#0b0c14' : '#f2c14e', cx, Y + i, 2, 4);
      else { px(P.dark, cx, Y, 2, T); }
    }
  }

  // lips and side drops between walkable tiles
  for (const e of dropEdges(t)) {
    if (e.dir === 'n') {
      const X = O + e.x * T, Y = e.y * T, upper = e.high === 'b' ? e.y : e.y - 1, s = st(e.x, upper);
      px('#0b0c14', X, Y - 1, T, 1); px(winter ? SNOW : 'rgba(255,255,255,0.45)', X, Y, T, 2);
      if (s === 'platform' || s === 'pad') px('#f2c14e', X, Y + 2, T, 1);
    } else {
      const X = O + e.x * T, Y = e.y * T, lowLeft = e.high === 'b';   // the lower tile is left of the boundary
      const S = FACE[(st(e.x, e.y) === 'ballast' || st(e.x - 1, e.y) === 'ballast') ? 'concrete' : /^grass/.test(t.ground[e.y][lowLeft ? e.x - 1 : e.x]) ? 'bank' : 'concrete'];
      if (lowLeft) { px(S.side, X - 3, Y, 3, T); px('#0b0c14', X - 1, Y, 1, T); px('rgba(11,12,20,0.18)', X - 6, Y, 3, T); px(winter ? SNOW : S.light, X, Y, 1, T); }
      else { px(S.side, X, Y, 3, T); px('#0b0c14', X, Y, 1, T); px('rgba(11,12,20,0.18)', X + 3, Y, 3, T); px(winter ? SNOW : S.light, X - 1, Y, 1, T); }
    }
  }
  return c;
}

// A tap on the other side of a wall: walk there by the stairs. Call from the layout's update(z, dt); it reads and
// sets z.target, the point Zone.js walks the player toward, one leg at a time.
export function terrainWalk(z) {
  const t = z.terrain, p = z.player; if (!t || !p) return;
  // tiles where a prop, a building's base or a person is in the way of your feet at the tile's walking point
  // (the middle, feet 12 px down: where a route's legs go); the terrain's own colliders are the route's drops
  if (!z.walkBlock || z.walkBlockN !== z.colliders.length) {
    const set = new Set();
    for (const c of z.colliders) {
      if (c.terrain) continue;
      const x0 = c.x - c.width / 2, y0 = c.y - c.height / 2, x1 = x0 + c.width, y1 = y0 + c.height;
      for (let ty = Math.floor(y0 / T); ty <= Math.floor(y1 / T); ty++) for (let tx = Math.floor(x0 / T); tx <= Math.floor(x1 / T); tx++) {
        if (x0 < tx * T + 13 && x1 > tx * T + 3 && y0 < ty * T + 13 && y1 > ty * T + 6) set.add(`${tx},${ty}`);
      }
    }
    z.walkBlock = set; z.walkBlockN = z.colliders.length;
  }
  const block = (x, y) => z.walkBlock.has(`${x},${y}`);
  const tileOf = (x, y) => [Math.max(0, Math.min(t.W - 1, Math.floor(x / T))), Math.max(0, Math.min(t.H - 1, Math.floor((y - 2) / T)))];
  // a new tap: route to it if a straight walk would cross a drop
  if (z.target && z.target !== z.walkLeg) {
    z.walkRoute = null;
    const from = tileOf(p.x, p.y), to = tileOf(z.target.x, z.target.y);
    if (from[0] !== to[0] || from[1] !== to[1]) {
      const r = route(t, from, to, block);
      if (r && r.length > 2 && (crossesDrop(t, from, to) || crossesBlock(from, to, block))) {
        const legs = turns(r).slice(1, -1).map(([x, y]) => ({ x: x * T + 8, y: y * T + 12 }));
        z.walkRoute = { legs, goal: z.target };
        z.walkLeg = legs.length ? legs.shift() : z.target;
        z.target = z.walkLeg; z.stuck = 0;
      } else z.walkLeg = z.target;
    } else z.walkLeg = z.target;
    return;
  }
  // between legs: Zone.js clears the target on arrival (or when you take over with keys, or get stuck)
  if (z.walkRoute && !z.target) {
    const leg = z.walkLeg, at = standing(p), close = leg && Math.hypot(at.x - leg.x, at.y - leg.y) < 6;
    if (!close) { z.walkRoute = null; return; }
    const next = z.walkRoute.legs.length ? z.walkRoute.legs.shift() : z.walkRoute.goal;
    if (next === z.walkRoute.goal) z.walkRoute = null;
    z.walkLeg = next; z.target = next; z.stuck = 0;
  }
}
// Would a straight line between two tiles run through a prop or a building?
function crossesBlock([ax, ay], [bx, by], block) {
  const n = Math.max(Math.abs(bx - ax), Math.abs(by - ay)) * 2;
  for (let i = 1; i < n; i++) if (block(Math.round(ax + (bx - ax) * i / n), Math.round(ay + (by - ay) * i / n))) return true;
  return false;
}
// Would a straight line between two tiles cross a drop, a wall or water?
function crossesDrop(t, [ax, ay], [bx, by]) {
  const n = Math.max(Math.abs(bx - ax), Math.abs(by - ay)) * 2;
  let px = ax, py = ay;
  for (let i = 1; i <= n; i++) {
    const x = Math.round(ax + (bx - ax) * i / n), y = Math.round(ay + (by - ay) * i / n);
    if (x === px && y === py) continue;
    if (!t.walkable(x, y)) return true;
    if (x !== px && y !== py) { if (!(t.step(px, py, x, py) && t.step(x, py, x, y)) && !(t.step(px, py, px, y) && t.step(px, y, x, y))) return true; }
    else if (!t.step(px, py, x, y)) return true;
    px = x; py = y;
  }
  return false;
}
