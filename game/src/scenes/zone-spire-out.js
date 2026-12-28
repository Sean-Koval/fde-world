// Outside the Spire: the hill you climb to it. The map (levels, water, props) is world/spiremap.js; the ground, the
// tower and the things on the hill are drawn by art-spire.js and art-spire-tower.js; here they are placed, lit and
// brought to life: water falling down three crags, people going up and down, a gardener, students, ducks, birds round
// the tower, butterflies by day and fireflies by night. Zone.js runs it like any side zone; its buildTower,
// windowRects, drawWindows and buildKeeper call the functions here.
import Phaser from 'phaser';
import { A, ensurePerson } from '../world/assets.js';
import { addArt } from '../world/density.js';
import { world } from '../world/state.js';
import { hash2 as hash } from '../world/util.js';
import { currentSeason } from '../world/seasons.js';
import { terrainColliders, route, turns, T } from '../world/terrain.js';
import { waterFx } from '../world/water-fx.js';
import { movingWater } from '../world/water.js';
import { viewOf } from '../world/pixel-quad.js';
import { SKIRT } from '../world/skirt.js';
import { leanOver } from '../world/camera.js';
import { TOWER, TOP, loadTower, WINGS } from '../core/tower.js';
import * as M from '../world/spiremap.js';
import { glowLights } from './side-art.js';
import { paintHill, tex, img, D } from './art-spire.js';
import { TW, TH, paintTower, towerWindows, hallWindows, floorLamps, wingBands, pennantAt, pennantTex, boardTex, BOARD, markerTex, thingTex, archTex, wallTex, parapetTex, bridgeTex, bridgeRail, domeTex } from './art-spire-tower.js';
import { LIT } from '../world/lit.js';
import { sfx } from '../audio/audio.js';
import { G } from '../world/pixelfont.js';
const hash2 = (x, y) => hash(x, y) >>> 1;                // 31 bits, so shifting it never goes negative

const NIGHT = 9000;                                       // Zone.js's night shade
export const HEADROOM = 72;                               // the camera may look this far above the map, to the beacon
const AT = M.TOWER_AT, t = M.SPIRE_TERRAIN, ADD = Phaser.BlendModes.ADD;

export const KEEPER_LINES = [
  'I keep the Spire. Sixty floors, and a master on each. Do well with them and the stairs open.',
  'Not every floor is questions. Some masters sit you down with a customer, or hand you an agent\'s keys and open the gate.',
  'Floors 1 to 12 are the old tower: four marks, three to pass. Basics, evals and stats, safety and judgment.',
  'Above that come the wings: scoping from 13, system design from 25, the cloud wing from 37 and the summit from 49.',
  'It gets harder as you climb: more marks a floor, a higher bar, and from 37 up every floor mixes kinds.',
  'Every fourth floor is a landing with a boss who asks about everything below.',
  'There is a lift just inside. It goes to any floor you have reached, so you never climb twice.',
  'Missed a floor? Talk to its master again. The work changes each time.',
  'The stones on the way up carry the wings\' marks. Clear a wing and its mark turns gold.',
];

// ------------------------------------------------------------------ the ground
function buildHill(z) {
  const season = currentSeason(), key = `spire_hill_${season}`, bank = `spire_banks_${season}`;
  if (!z.textures.exists(key)) {
    for (const s of ['spring', 'summer', 'fall', 'winter']) for (const k of [`spire_hill_${s}`, `spire_banks_${s}`, `spire_above_${s}`, `spire_below_${s}`]) if (z.textures.exists(k)) z.textures.remove(k);  // one season at a time
    const a = paintHill(t, season, M);
    addArt(z.textures, key, a.ground, D); addArt(z.textures, bank, a.banks, D); z.textures.get(bank).customData.x = a.bankX;
  }
  img(z, key, 0, 0, 0, 0).setDepth(-9.6);
  // past the map's edges the stream runs on with the same banks: the painted ground again, turned over, only as wide as the water
  const X = 3.5 * T, W = 5.5 * T, H = t.H * T, strip = (id, r0, rows) => tex(z, `spire_${id}_${season}`, W * D, rows * T * D, b => {
    const src = z.textures.get(key), big = src.customData.big || src.getSourceImage(); b.ctx.translate(0, rows * T * D); b.ctx.scale(1, -1); b.ctx.drawImage(big, X * D, r0 * T * D, W * D, rows * T * D, 0, 0, W * D, rows * T * D);
  });
  img(z, strip('above', 0, 9), X, -9 * T, 0, 0).setDepth(-9.6);
  for (let j = 0; j < 4; j++) img(z, strip('below', t.H - 2, 2), X, H + j * 2 * T, 0, 0).setDepth(-9.6).setFlipY(j % 2 === 1);
  img(z, bank, z.textures.get(bank).customData.x, 0, 0, 0).setDepth(-9.35);
  for (const r of terrainColliders(t)) z.addStatic(r.x, r.y, r.w, r.h).terrain = true;
  z.terrain = t;
  const pool = []; for (let y = 22; y < 27; y++) for (let x = 0; x < t.W; x++) if (t.kind[y][x] === 'water') pool.push([x, y]);
  const run = (y0, y1, speed, x0 = M.STREAM.x0, x1 = M.STREAM.x1) => ({ x0, x1, y0, y1, dir: 's', speed });
  z.waterfx = waterFx(z, { flows: [run(0, 3, 34), run(4, 5, 34, 6, 7), run(6, 6, 34, 5, 7), run(7, 7, 34, 4, 6), run(8, 8, 34, 4, 5), run(9, 9, 34, 4, 6), run(10, 10, 34), run(13, 16, 30), run(18, 20, 30), run(27, 27, 20, 6, 7)], falls: [], ponds: season === 'winter' ? [] : [{ tiles: pool, lilies: 6, fish: true }], rows: t.H, skirt: SKIRT.rows });
}

// The same swell, sliding light and lapping foam as the city's water (world/water.js), on the stream and the pool. The
// hill has no baked depth picture, so how far each spot is from the bank is measured here from the map. In winter the
// pool is ice, painted with the ground, and only the stream moves.
function hillWater(z) {
  const w = t.W * T, h = t.H * T, winter = currentSeason() === 'winter', data = new Uint8Array(w * h), wet = (x, y) => t.kind[Math.min(t.H - 1, Math.max(0, y))][x] === 'water' && !(winter && y >= 22 && y < 27);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (wet(x / T | 0, y / T | 0)) data[y * w + x] = 255;
  const at = (x, y) => (x < 0 || x >= w ? 0 : y < 0 || y >= h ? 255 : data[y * w + x]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (at(x, y)) data[y * w + x] = Math.min(at(x, y), at(x - 1, y) + 1, at(x, y - 1) + 1, 60);
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) if (at(x, y)) data[y * w + x] = Math.min(at(x, y), at(x + 1, y) + 1, at(x, y + 1) + 1);
  for (let i = 0; i < data.length; i++) if (data[i]) data[i] = Math.max(1, data[i] - 2);   // the painted banks reach a little way in
  return movingWater(z, { key: 'spire_hill', depth: { w, h, data }, img: { x: 0, y: 0 } }, { season: currentSeason(), depth: -9.5, flow: [0, 20], freeze: false });
}

// Water coming down the crags: a braided sheet, foam where it lands, mist that drifts off.
function buildFalls(z) {
  const g = z.add.graphics().setDepth(-9.3); let clock = 0;
  const x0 = M.STREAM.x0 * T + 2, w = (M.STREAM.x1 - M.STREAM.x0 + 1) * T - 4, half = v => Math.round(v * 2) / 2;
  const draw = () => {
    g.clear();
    for (const f of M.FALLS) {
      const y0 = f.y * T - 3, h = f.rows * T + 5;
      g.fillStyle(0x7fb8dc, 0.92).fillRect(x0, y0 + 2, w, h - 2); g.fillStyle(0xc4e4f4, 0.95).fillRect(x0, y0, w, 3); g.fillStyle(0x4f8fc0, 0.55).fillRect(x0 + w - 4, y0 + 3, 4, h - 4);
      for (let i = 0; i < w * 2; i++) {
        const s = hash2(i, f.y), v = 34 + s % 30, len = 3 + (s >> 5) % 7, d = (clock * v + (s >> 3) % 90) % (h + len), y = Math.max(y0 + 1, y0 + d - len), y1 = Math.min(y0 + h, y0 + d);
        if (y1 <= y) continue;
        g.fillStyle(i % 3 === 0 ? 0xffffff : i % 3 === 1 ? 0xdff2fb : 0x5d9fd0, i % 3 === 2 ? 0.55 : 0.85).fillRect(x0 + i / 2, half(y), 0.5, half(y1 - y));
      }
      const fy = y0 + h;
      for (let i = 0; i < 26; i++) { const s = hash2(i * 3, f.y + 7), ph = (clock * (0.9 + (s % 5) * 0.12) + i * 0.137) % 1, r = 1 + ph * 3.2, a = 0.85 * (1 - ph); g.fillStyle(0xffffff, a).fillRect(half(x0 - 1 + (s >> 4) % (w + 2) + (ph - 0.5) * ((s % 7) - 3)), half(fy - 2 + ph * 5 - Math.sin(ph * 3.14) * 5), half(r), half(r * 0.6)); }
    }
  };
  draw();
  const mist = world.reducedMotion ? [] : M.FALLS.map((f, i) => { const m = z.add.image(x0 + w / 2, (f.y + f.rows) * T + 2, 'fx_glow_cool').setDepth(-9.2).setScale(0.5 + f.rows * 0.12, 0.22).setAlpha(0.35).setTint(0xeaf6ff); z.tweens.add({ targets: m, alpha: 0.6, scaleX: 0.75, duration: 1500 + i * 300, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }); return m; });
  let acc = 0;
  return { mist, update(dt) { if (world.reducedMotion) return; const v = z.cameras.main.worldView; const off = v.x > x0 + w + 20; if (g.visible === off) g.setVisible(!off); if (off) return; clock += dt; acc += dt; if (acc < 0.045) return; acc = 0; draw(); } };
}

// ------------------------------------------------------------------ the tower
export function buildTower(z) {
  const season = currentSeason(), key = tex(z, `spire_tower_${season}`, TW, TH, b => paintTower(b, season));
  const w = TW / D, h = TH / D, left = Math.round(AT.x - w / 2), top = AT.y - h;
  z.tower = { left, top, w, h, door: { x: AT.x, y: AT.y - 1 } };
  // its shadow lies across the court, away from the light
  const sh = z.add.graphics().setDepth(-5), y = AT.y - 12;
  sh.fillStyle(0x1b1238, 0.26).fillPoints([{ x: AT.x - 50, y }, { x: AT.x + 58, y: y - 14 }, { x: AT.x + 128, y: y - 6 }, { x: AT.x + 112, y: y + 9 }, { x: AT.x + 62, y: y + 14 }, { x: AT.x + 34, y: y + 20 }, { x: AT.x - 30, y: y + 18 }], true);
  sh.fillStyle(0x1b1238, 0.2).fillPoints([{ x: AT.x - 62, y: y - 10 }, { x: AT.x, y: y + 6 }, { x: AT.x, y: y + 11 }, { x: AT.x - 66, y: y - 4 }], true);
  z.towerImg = img(z, key, left, top, 0, 0).setDepth(AT.y - 6);
  z.tower.base = { x: AT.x - AT.base.w / 2, y: AT.y - 8 - AT.base.h, ...AT.base };                 // only its foot blocks: you can walk all the way round
  z.addStatic(z.tower.base.x, z.tower.base.y, z.tower.base.w, z.tower.base.h);
  z.winLayer = z.add.graphics().setDepth(AT.y - 5.5);
  // the hall and the shaft are two boxes of one picture: it is as faint as the fainter of the two, wherever you walk behind it
  const two = [], fade = { active: true, setAlpha() { const a = Math.min(...two.map(o => o.a)); for (const o of [z.towerImg, z.winLayer, z.pennant, z.pennantTail]) o?.setAlpha(a); } }, parts = () => [fade];
  two.push(z.occ.add({ id: 'spire', rect: { x: left + 10, y: AT.y - 66, w: w - 20, h: 60 }, front: AT.y - 8, parts }),  // the hall
    z.occ.add({ id: 'spire', rect: { x: AT.x - 30, y: top, w: 60, h: h - 66 }, front: AT.y - 8, parts }));         // the shaft above it
  z.winGlow = z.add.graphics().setDepth(NIGHT + 1).setBlendMode(LIT);
  z.beacon = z.add.image(AT.x, top + 4, 'fx_glow').setBlendMode(LIT).setDepth(NIGHT + 2).setScale(0.5).setAlpha(0.5);
  if (!world.reducedMotion) z.tweens.add({ targets: z.beacon, alpha: 1, scale: 0.78, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  // the hall is lit whatever floor you are on: its tall windows, the round one, the door and the light on the steps
  const hall = z.add.graphics().setDepth(NIGHT + 1).setBlendMode(LIT), at = (x, yy) => [left + x / D, top + yy / D];
  for (const q of hallWindows()) { const [x, yy] = at(q.x, q.y - 4); hall.fillStyle(0xffb35a, 0.34).fillRect(x - 1, yy - 1, q.w / D + 2, q.h / D + 4); hall.fillStyle(0xffd68a, 0.3).fillRect(x, yy, q.w / D, q.h / D + 2); }
  { const [x, yy] = at(152, 380); hall.fillStyle(0xffd68a, 0.5).fillCircle(x, yy, 4); const [dx, dy] = at(152, 430); hall.fillStyle(0xffd68a, 0.5).fillRect(dx - 6, dy - 5, 12, 5); }
  z.nightLit.push([hall, 1]);
  for (const s of [-1, 1]) lightAt(z, AT.x + s * 16.5, AT.y - 22, AT.x + s * 17, AT.y - 2, 0.5, 0.8);
  lightAt(z, AT.x, AT.y - 16, AT.x, AT.y + 6, 0.5, 1.5);
  // the height board on the court, across the steps from the keeper: you read it at the door, where the top is out of sight
  const bx = AT.x - 39, by = AT.y + 8; shadowAt(z, bx + 2, by - 1, 24, 7);
  z.heightBoard = { x: bx - BOARD.w / D / 2, y: by - BOARD.h / D, g: z.add.graphics().setDepth(by + 0.1), glow: z.add.graphics().setDepth(NIGHT + 1).setBlendMode(LIT) };
  const bi = img(z, boardTex(z), bx, by).setDepth(by); z.addStatic(bx - 10, by - 5, 20, 5);
  z.occ.add({ id: 'height-board', kind: 'prop', rect: { x: bx - 12, y: by - 32, w: 24, h: 24 }, front: by, parts: [bi, z.heightBoard.g] });
  z.lampGlow = z.add.graphics().setDepth(NIGHT + 1).setBlendMode(LIT); z.nightLit.push([z.lampGlow, 1], [z.heightBoard.glow, 1]);
  z.pennant = z.add.image(0, 0, pennantTex(z, 1)).setOrigin(0, 0).setDepth(AT.y - 5.4).setVisible(false); z.pennantTail = z.add.graphics().setDepth(AT.y - 5.45);
  drawWindows(z);
  // out again higher than you were last time: the new lamps come on one after the other
  const from = lastSeen; lastSeen = TOWER.top; z.climb = null;
  if (from != null && from < TOWER.top && !world.reducedMotion) { z.climb = { from, to: TOWER.top, t: -0.7, at: from }; drawHeight(z, from); } else drawHeight(z, TOWER.top);
}
let lastSeen = null;                                       // how high you were when you last stood out here (this session only)
function climbLamps(z, dt) {
  const c = z.climb; if (!c) return; c.t += dt; if (c.t < 0) return;
  const n = c.to - c.from, at = Math.min(c.to, c.from + 1 + Math.floor(c.t / Math.min(0.22, 1.2 / n)));
  if (at === c.at) return; c.at = at; drawHeight(z, at); sfx(at === c.to ? 'success' : 'pop', { vol: 0.35 });
  if (at === c.to) z.climb = null;
}
// How high you have climbed, readable from the hill: a lantern a floor under the balconies (gold when cleared, blue for
// the next one), a lit band for a finished wing, the crown for all sixty, a pennant at your height, and the board.
const LAMPS = floorLamps(), BANDS = wingBands(), BAND_LIT = [0xffd27a, 0x7ff0d8, 0x9fccff, 0xe6f6ff, 0xfff1b8];
export function drawHeight(z, top) {
  const g = z.winLayer, glow = z.lampGlow, { left, top: ty } = z.tower, B = z.heightBoard;
  g.clear(); glow.clear(); B.g.clear(); B.glow.clear(); paintWindows(z);
  WINGS.forEach((w, i) => { if (top < w.to) return; BANDS[i].forEach(({ q, plane: k }) => { const P = q.map(([x, y]) => ({ x: left + x / D, y: ty + y / D })); g.fillStyle(BAND_LIT[i], [1, 0.85, 0.55][k]).fillPoints(P, true); glow.fillStyle(BAND_LIT[i], [0.5, 0.42, 0.28][k]).fillPoints(P, true); }); });
  if (top >= TOP) for (const x of [-22, -9, 0, 9, 22]) glow.fillStyle(0xffd68a, 0.34).fillEllipse(AT.x + x * 0.86, ty + 36 - Math.abs(x) * 0.12, 7, 15);
  for (const l of LAMPS) {
    const on = l.n <= top, next = l.n === top + 1; if (!on && !next) continue;
    const x = left + l.x / D, y = ty + l.y / D, w = l.w / D, h = l.h / D, p = BOARD.pip(l.n), px = B.x + p.x / D, py = B.y + p.y / D, C = on ? 0xf5c85a : 0x6db1dc, C2 = on ? 0xfff6c4 : 0xd8f0ff;
    g.fillStyle(C, 1).fillRect(x, y, w, h).fillStyle(C2, 1).fillRect(x + 0.5, y + 0.5, 0.5, 1);
    glow.fillStyle(on ? 0xffc870 : 0x88c8ff, 0.5).fillRect(x - 0.5, y - 0.5, w + 1, h + 1).fillStyle(on ? 0xffc870 : 0x88c8ff, 0.16).fillRect(x - 2, y - 1.5, w + 4, h + 4);
    B.g.fillStyle(C, 1).fillRect(px, py, 1, 1.5); B.glow.fillStyle(C, 0.45).fillRect(px - 0.25, py - 0.25, 1.5, 2);
  }
  // the number on the board, and the pennant
  drawDigits(B.g, `${top}`, B.x + 12, B.y + 5, 0xffe9a6); drawDigits(B.glow, `${top}`, B.x + 12, B.y + 5, 0xffd68a, 0.6);
  z.pennant.setVisible(top > 0); z.pennantTail.setVisible(top > 0); if (!top) return;
  const q = pennantAt(top); z.pennant.setTexture(pennantTex(z, top)).setPosition(left + q.x / D, ty + q.y / D); drawTail(z, z.flagT || 0);
  glow.fillStyle(0xffd68a, 0.3).fillRect(left + q.x / D + 3, ty + q.y / D + 2, 13, 9);
}
// two big figures, centred on (cx, y), in the pixel font at twice its size
function drawDigits(g, s, cx, y, color, a = 1) {
  g.fillStyle(color, a); let x = cx - (s.length * 4 - 1) / 2;
  for (const c of s) { for (let i = 0; i < 15; i++) if (G[c]?.[i] === '1') g.fillRect(x + i % 3, y + (i / 3 | 0), 1, 1); x += 4; }
}
// the pennant's swallow tail, below the number, stirring in the wind
function drawTail(z, clock) {
  const g = z.pennantTail, p = z.pennant; if (!p?.visible) return; g.clear();
  for (let i = 0; i < 24; i++) { const k = Math.abs(i - 11.5) / 11.5, h = 4 + k * 5 + Math.sin(clock * 4 + i * 0.35) * 0.8, x = p.x + 3.5 + i / 2, y = p.y + 10.5; g.fillStyle(0x1b1726, 1).fillRect(x, y, 0.5, Math.round(h * 2) / 2 + 0.5).fillStyle(Math.cos(clock * 4 + i * 0.35) > 0.3 ? 0xdc6b4e : 0xb2463f, 1).fillRect(x, y, 0.5, Math.round(h * 2) / 2); }
}
// Twelve windows on the front, two per row, bottom left to top right. Each stands for an equal share of the floors (5 of
// 60): gold once you have cleared all of its floors, blue while you are climbing them. The side planes repeat them.
export function windowRects() {
  const per = Math.max(1, Math.ceil(TOP / 12));
  return towerWindows().map((w, i) => ({ n: Math.min(TOP, (i + 1) * per), lo: i * per + 1, x: w.x / D, y: w.y / D, w: w.w / D, h: w.h / D, side: { x: w.side.x / D, y: w.side.y / D, w: w.side.w / D, h: w.side.h / D } }));
}
export function drawWindows(z) {
  loadTower(); z.litCount = TOWER.top;
  if (z.lampGlow) drawHeight(z, z.climb ? z.climb.at : TOWER.top);
  // the marker stones on the way up: gold once their wing is cleared
  const season = currentSeason();
  for (const m of z.markers || []) m.s.setTexture(markerTex(z, season, m.wing, WINGS[m.wing - 1] && TOWER.top >= WINGS[m.wing - 1].to));
}
function paintWindows(z) {
  const g = z.winLayer, glow = z.winGlow, { left, top } = z.tower;
  glow.clear();
  const next = Math.min(TOP, TOWER.top + 1);
  for (const r of windowRects()) {
    const lit = r.n <= TOWER.top, isNext = next >= r.lo && next <= r.n && TOWER.top < TOP;
    if (!lit && !isNext) continue;
    for (const [k, w] of [[0, r], [1, r.side]]) {
      const x = left + w.x, y = top + w.y;
      g.fillStyle(lit ? (k ? 0xd99a40 : 0xf2c14e) : 0x6db1dc, 1).fillRect(x, y + 0.5, w.w, w.h - 0.5).fillRect(x + 0.5, y, w.w - 1, 0.5);
      g.fillStyle(lit ? 0xfff1b8 : 0xd8f0ff, 1).fillRect(x + 0.5, y + 1, w.w * 0.4, w.h * 0.35);
      g.fillStyle(0x1b1726, 1).fillRect(x + Math.floor(w.w) / 2, y, 0.5, w.h).fillRect(x, y + w.h * 0.55, w.w, 0.5);
      glow.fillStyle(lit ? 0xffc870 : 0x88c8ff, k ? 0.24 : 0.38).fillRect(x - 1.5, y - 1.5, w.w + 3, w.h + 3);
      glow.fillStyle(lit ? 0xffc870 : 0x88c8ff, k ? 0.1 : 0.16).fillRect(x - 4, y - 4, w.w + 8, w.h + 8);
    }
  }
}
export function buildKeeper(z) {
  let spec; try { spec = A.people.lookFor('spire-keeper', 'Tower keeper', { seed: 12 }); } catch (e) { spec = null; }
  const key = ensurePerson(z, 'ppl_spire_keeper', spec || A.people.lookFor('keeper', '')), { x, y } = M.KEEPER_AT;
  z.keeper = { s: z.add.sprite(x, y, key, 0).setOrigin(0.5, 1).setDepth(y), key, line: 0, door: { x, y: y - 12 }, stand: { x, y: y + 12 } };
  z.keeper.s.play(`${key}_idle_left`);
  shadowAt(z, x, y);
  z.addStatic(x - 5, y - 5, 10, 5);
}

// ------------------------------------------------------------------ lights that come on with the dark
// halo at (x, y), a pool on the ground at (gx, gy)
function lightAt(z, x, y, gx, gy, s = 0.55, p = 1.3) {
  z.nightLit.push([z.add.image(x, y, 'fx_glow').setBlendMode(LIT).setDepth(NIGHT + 1).setScale(s).setAlpha(0), 0.95]);
  z.nightLit.push([z.add.image(gx, gy, 'fx_glow').setBlendMode(LIT).setDepth(NIGHT + 1).setScale(p, p * 0.55).setAlpha(0), 0.2]);
}
const litNow = () => Math.max(0, Math.min(1, ((world.darkness || 0) - 0.22) / 0.35));
const shadowAt = (z, x, y, w = 12, h = 5, a = 0.24) => z.add.ellipse(x + 1.5, y - 0.5, w, h, 0x1b1238, a).setDepth(-4.9);

// ------------------------------------------------------------------ what stands on the hill
function buildThings(z) {
  const season = currentSeason(); z.nightLit = []; z.markers = []; z.flags = [];
  for (const p of M.spireProps()) {
    if (!M.SOLID[p.name]) continue;
    const key = p.name === 'sp_marker' ? markerTex(z, season, p.wing, false) : thingTex(z, p.name, season), s = img(z, key, p.x, p.y).setDepth(p.y), [w, h] = M.SOLID[p.name];
    shadowAt(z, p.x + 2, p.y - 1, w + 8, 7);
    z.addStatic(p.x - w / 2, p.y - h, w, h);
    if (p.name === 'sp_marker') z.markers.push({ wing: p.wing, s, x: p.x, y: p.y });
    if (p.name === 'sp_lantern') lightAt(z, p.x, p.y - 23, p.x, p.y - 1);
    if (p.name === 'sp_library') lightAt(z, p.x, p.y - 16, p.x, p.y, 0.3, 0.6);
    if (p.name === 'sp_banner') z.flags.push(z.add.graphics().setDepth(p.y + 0.1).setPosition(p.x + 1, p.y - 42).setData('k', p.tx));
  }
  // the ruined arch: you walk through it, under the span
  const ay = (M.ARCH.y + 1) * T - 1, a = img(z, archTex(z, season), 20 * T + 8, ay).setDepth(ay);
  z.occ.add({ id: 'arch', kind: 'prop', rect: { x: 18 * T + 6, y: ay - 60, w: 78, h: 24 }, front: ay, parts: [a] });
  M.WALLS.forEach((w, k) => { const n = w.x1 - w.x0 + 1, x = (w.x0 + n / 2) * T, y = (w.y + 1) * T - 1; img(z, wallTex(z, season, k, n), x, y).setDepth(y); z.add.ellipse(x + 3, y - 1, n * T + 6, 8, 0x1b1238, 0.22).setDepth(-4.9); });
  // the footbridge, its near rail in front of you and its far rail behind
  const bx = (M.BRIDGE.x0 + 1) * T, by = M.BRIDGE.y * T;
  img(z, bridgeTex(z, season), bx, by + 22).setDepth(-9.1); img(z, bridgeRail(z, season), bx, by + 5).setDepth(by + 5); img(z, bridgeRail(z, season), bx, by + 21).setDepth(by + 21);
  // the observatory, and the light in its slit
  const dw = 148, dh = 172, dk = domeTex(z, season, dw, dh), { cx, bottom } = M.DOME, dome = img(z, dk, cx, bottom).setDepth(bottom);
  z.add.ellipse(cx + 8, bottom - 6, 84, 24, 0x1b1238, 0.24).setDepth(-4.9);
  z.occ.add({ id: 'observatory', rect: { x: cx - 33, y: bottom - 82, w: 66, h: 82 }, front: bottom, parts: [dome] });
  const beam = z.add.graphics().setDepth(NIGHT + 1).setBlendMode(LIT); beam.fillStyle(0xbfe0ff, 0.13).fillPoints([{ x: cx + 6, y: bottom - 66 }, { x: cx + 14, y: bottom - 70 }, { x: cx + 74, y: bottom - 190 }, { x: cx + 40, y: bottom - 200 }], true); beam.fillStyle(0xffd68a, 0.4).fillRect(cx + 1, bottom - 78, 8, 24);
  z.nightLit.push([beam, 1]); lightAt(z, cx, bottom - 28, cx, bottom + 4, 0.4, 0.9);
  // solid parts of what is built (the tower adds its own)
  for (const r of M.spireSolids().slice(1)) z.addStatic(r.x, r.y, r.w, r.h);
  // the lookout's parapet, and a haze of the city far below it
  const L = M.LOOKOUT, n = L.x1 - L.x0 + 1; img(z, parapetTex(z, season, n), (L.x0 + n / 2) * T, (L.y + 1) * T + 2).setDepth((L.y + 1) * T);
}
// pennants on the summit's banner poles
function drawFlags(z, clock) {
  for (const g of z.flags) {
    g.clear(); const k = g.getData('k');
    for (let i = 0; i < 28; i++) { const x = i / 2, h = 13 * (1 - i / 34), y = Math.sin(clock * 5 - i * 0.28 + k) * (0.4 + i * 0.05), q = Math.round(y * 2) / 2, s = Math.cos(clock * 5 - i * 0.28 + k); g.fillStyle(0x1b1726, 1).fillRect(x, q - 0.5, 0.5, h + 1); g.fillStyle(s > 0.3 ? 0x9a88dc : s < -0.4 ? 0x52448a : 0x6f5fb0, 1).fillRect(x, q, 0.5, h); g.fillStyle(0xf2c14e, 1).fillRect(x, q + h * 0.42, 0.5, h * 0.18); }
  }
}

// ------------------------------------------------------------------ life
const CLIMBERS = [
  { id: 'spire-climber-a', role: 'Student', seed: 41, from: [20, 26], to: [20, 11], wait: 1.5, v: 26 },
  { id: 'spire-climber-b', role: 'Engineer', seed: 58, from: [20, 11], to: [32, 16], wait: 6, v: 23 },
  { id: 'spire-climber-c', role: 'Researcher', seed: 73, from: [21, 26], to: [12, 9], wait: 4, v: 21 },
  { id: 'spire-climber-d', role: 'Analyst', seed: 19, from: [4, 19], to: [31, 25], wait: 7, v: 24 },
];
function person(z, id, role, seed) {
  let spec; try { spec = A.people.lookFor(id, role, { seed }); } catch (e) { spec = null; }
  return ensurePerson(z, `ppl_${id}`, spec || A.people.lookFor(id, ''));
}
function buildLife(z) {
  const still = world.reducedMotion, night = litNow() > 0.6, block = (x, y) => (z.walkBlock ? z.walkBlock.has(`${x},${y}`) : false);
  const walkers = [], life = { walkers, birds: [], clock: 0 };
  // climbers follow the real way up (terrain routes), stand a while at each end, and wait for you to pass
  z.time.delayedCall(60, () => {
    CLIMBERS.slice(0, night ? 2 : 4).forEach((c, i) => {
      const r = route(t, c.from, c.to, block); if (!r) return;
      const legs = turns(r).map(([x, y]) => ({ x: x * T + 8 + (i % 2 ? 4 : -4), y: y * T + 11 })), key = person(z, c.id, c.role, c.seed);
      const at = Math.min(legs.length - 1, 1 + i), s = z.add.sprite(legs[at].x, legs[at].y, key, 0).setOrigin(0.5, 1); s.setDepth(s.y); s.play(`${key}_idle_down`);
      walkers.push({ s, key, legs, i: at, dir: i % 2 ? -1 : 1, wait: 0.3 + i, c, sh: shadowAt(z, s.x, s.y) });
    });
  });
  const stand = (id, role, seed, x, y, face, dy = 0) => { const key = person(z, id, role, seed), s = z.add.sprite(x, y + dy, key, 0).setOrigin(0.5, 1).setDepth(y); s.play(`${key}_idle_${face}`); if (!dy) shadowAt(z, x, y); return s; };
  // two students on the bench under the lookout, seen from behind; a pair on the lookout; someone reading by the stream
  if (!night) { const bx = 31 * T + 8, by = 20 * T + 14; stand('spire-student-1', 'Student', 7, bx - 7, by - 0.5, 'up', -4); stand('spire-student-2', 'Student', 23, bx + 7, by - 0.4, 'up', -4); stand('spire-reader', 'Student', 88, 4 * T + 8, 20 * T + 13, 'left'); }
  stand('spire-looker', 'Researcher', 64, 34 * T + 2, 17 * T + 8, 'down');
  z.addStatic(34 * T - 3, 17 * T + 3, 10, 5);
  // the gardener waters the beds
  const G = M.GARDENER; life.gardener = stand('spire-gardener', 'Gardener', 31, G.x, G.y, 'left'); z.addStatic(G.x - 5, G.y - 5, 10, 5);
  life.drops = z.add.graphics().setDepth(G.y + 1);
  // ducks on the pool (away in winter, asleep at night)
  if (currentSeason() !== 'winter') {
    const duck = f => tex(z, `sp_duck_${f}`, 22, 18, b => { b.ell('#874f3a', 10, 12, 7, 4); b.ell('#b37548', 9, 11, 5, 2); b.ell('#217a78', 16, 6, 3, 3); b.r('#3fae9c', 15, 4, 2, 2); b.r('#f5c85a', 19, 6, 3, 2); b.r('#fbf7ef', 14, 9, 3, 1); b.r('#5c3830', 2, 10 - f, 3, 2); b.outline(); b.r('rgba(220,240,255,0.7)', 1, 16, 18, 1); });
    life.ducks = [[6.2, 24.2], [8.4, 24.9], [7.6, 23.4]].map(([x, y], i) => ({ s: img(z, duck(i % 2), x * T, y * T).setDepth(y * T), x: x * T, y: y * T, ph: i * 2.1 }));
  }
  // birds wheel round the tower's top by day; butterflies over the flowers; fireflies by the water at night
  if (!night) for (let i = 0; i < 5; i++) life.birds.push({ s: z.add.image(0, 0, 'fx_bird').setDepth(NIGHT - 5).setScale(0.8), ph: i * 0.5 + (i > 2 ? 2.4 : 0), r: 46 + i * 9, h: i * 7, v: 0.55 + (i % 3) * 0.05 });
  const season = currentSeason();
  if (!night && (season === 'spring' || season === 'summer')) life.flies = [[28, 25], [33, 23.6], [11, 15], [32, 9.5], [24, 8], [13, 19]].map(([x, y], i) => ({ g: z.add.rectangle(x * T, y * T, 2, 1.5, [0xf5c85a, 0xfbf7ef, 0xf2aebe][i % 3]).setDepth(NIGHT - 6), x: x * T, y: y * T, ph: i * 1.9 }));
  if (night && season !== 'winter') life.sparks = Array.from({ length: 14 }, (_, i) => { const h = hash2(i, 4), x = (i % 2 ? 26 + h % 9 : 8 + h % 6) * T, y = (i % 2 ? 24 : 23) * T + (h >> 5) % 40; return { g: z.add.image(x, y, 'fx_glow').setTint(0xd8ff8a).setBlendMode(LIT).setDepth(NIGHT + 1).setScale(0.09), x, y, ph: i * 1.3 }; });
  if (still) { for (const b of life.birds) b.s.setVisible(false); }
  life.update = dt => {
    if (still) return;
    life.clock += dt; const c = life.clock, p = z.player;
    for (const w of walkers) {
      if (w.wait > 0) { w.wait -= dt; continue; }
      const goal = w.legs[w.i], dx = goal.x - w.s.x, dy = goal.y - w.s.y, d = Math.hypot(dx, dy);
      if (d < 1.5) {
        if (!w.legs[w.i + w.dir]) { w.dir *= -1; w.wait = w.c.wait + 2; w.s.play(`${w.key}_idle_${w.dir > 0 ? 'down' : 'up'}`, true); }
        w.i = Math.max(0, Math.min(w.legs.length - 1, w.i + w.dir)); continue;
      }
      if (p && Math.hypot(p.x - (w.s.x + dx / d * 12), p.y - (w.s.y + dy / d * 12)) < 12) { w.wait = 0.4; w.s.play(`${w.key}_idle_${Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down'}`, true); continue; }
      const st = Math.min(d, w.c.v * dt); w.s.x += dx / d * st; w.s.y += dy / d * st; w.s.setDepth(w.s.y); w.sh.setPosition(w.s.x + 1.5, w.s.y - 0.5);
      w.s.play(`${w.key}_walk_${Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down'}`, true); w.s.anims.timeScale = w.c.v / 74 + 0.15;
    }
    for (const b of life.birds) { const a = c * b.v + b.ph, x = AT.x + Math.cos(a) * b.r, y = AT.y - 206 + b.h + Math.sin(a) * 13; b.s.setPosition(x, y).setTexture(Math.floor(c * 6 + b.ph * 3) % 2 ? 'fx_bird' : 'fx_bird2').setDepth(Math.sin(a) < 0 ? AT.y - 7 : NIGHT - 5); }
    for (const d of life.ducks || []) { if (night) break; const x = d.x + Math.sin(c * 0.16 + d.ph) * 15; d.s.setFlipX(Math.cos(c * 0.16 + d.ph) < 0).setPosition(Math.round(x * 2) / 2, d.y + Math.round(Math.sin(c * 1.6 + d.ph)) * 0.5); }
    for (const f of life.flies || []) { f.g.setPosition(f.x + Math.sin(c * 0.7 + f.ph) * 18 + Math.sin(c * 2.3 + f.ph) * 4, f.y + Math.cos(c * 0.9 + f.ph) * 9).setScale(Math.abs(Math.sin(c * 11 + f.ph)) * 0.8 + 0.3, 1); }
    for (const f of life.sparks || []) f.g.setPosition(f.x + Math.sin(c * 0.4 + f.ph) * 12, f.y + Math.cos(c * 0.55 + f.ph) * 8).setAlpha(Math.max(0, Math.sin(c * 1.4 + f.ph)));
    const g = life.drops; g.clear(); const cy = (c % 7) / 7; if (cy < 0.55) for (let i = 0; i < 9; i++) { const ph = (c * 1.8 + i * 0.11) % 1; g.fillStyle(0xb6e1f0, 0.95 * (1 - ph * 0.5)).fillRect(Math.round((G.x - 7 - ph * 5 - (i % 3)) * 2) / 2, Math.round((G.y - 11 + ph * ph * 10) * 2) / 2, 0.5, 1.5); }
  };
  return life;
}

// ------------------------------------------------------------------ the layout Zone.js runs
export const SPIRE_LAYOUT = {
  exit: 'south',
  headroom: HEADROOM,
  spawn: (z, from) => from === 'inside' ? { x: AT.x, y: AT.y + 14, facing: 'down' } : { x: 20 * T + 8, y: M.ZH * T - 18, facing: 'up' },
  setup: () => loadTower(),
  tile: M.spireTile,
  lights: glowLights, ownWater: true,
  props: M.spireProps,
  landmark(z) { buildHill(z); z.swell = hillWater(z); buildThings(z); z.falls = buildFalls(z); z.buildTower(); },
  guide(z) { z.buildKeeper(); z.life = buildLife(z); if (z.flags) drawFlags(z, 0); },
  // as you climb to the summit the camera slowly looks up the tower, and you stay clear of the bottom of the window
  lean: (z, py, vh) => -leanOver(py, 26 * T, 13 * T, 40, vh, 0.16),
  hint: touch => touch ? 'The Spire. Climb to the door and tap to go in. Walk off the bottom to go back.' : 'The Spire. Climb to the door and press E to go in. Walk off the bottom edge to go back.',
  spots: z => [{ kind: 'tower', door: z.tower.door, top: AT.y - 74 }, { kind: 'keeper', door: z.keeper.door }],
  info: (z, spot) => z.spireInfo(spot),
  interact: (z, spot) => z.spireInteract(spot),
  update(z, dt) {
    if ((z.wetT = (z.wetT || 0) + dt) > 0.03) { z.waterfx?.update(z.wetT); z.wetT = 0; }   // the stream's streaks move thirty times a second
    z.falls?.update(dt); z.life?.update(dt); climbLamps(z, dt);
    const v = viewOf(z.cameras.main); z.swell?.update(v, { rain: z.rainOn ? 0.5 : 0 });
    const lit = litNow(); if (lit !== z.litWas) { z.litWas = lit; for (const [o, a] of z.nightLit) o.setAlpha(lit * a); }
    if (!world.reducedMotion) { z.flagT = (z.flagT || 0) + dt; if (z.flagT - (z.flagAt || 0) > 0.08) { z.flagAt = z.flagT; drawFlags(z, z.flagT); drawTail(z, z.flagT); } }
  },
};
