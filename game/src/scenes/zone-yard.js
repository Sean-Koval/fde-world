// The Integration Yard's layout for the zone scene: a rail yard cut into a hillside east of the city (the map, its
// levels, roads and props: world/yardmap.js; the curved ground: side-ground.js; the drawings: art-yard.js; what moves:
// side-life.js). Nine wagons stand on two curving roads (one per fictional system; a wagon gets its colour and its lamp
// once the system is in your service log), with the Switch House where the two games are played, Dex, an integration
// engineer, a signal mast on the platform with a lamp per Yard rank, a roundhouse and its turntable, a siding with two
// parked wagons, a water tower, and a shunter that runs the loop now and then. The way back is the path west.
import { bus } from '../bus.js';
import { world } from '../world/state.js';
import { sfx } from '../audio/audio.js';
import { hash2 } from '../world/util.js';
import { groundBase } from '../world/occlude.js';
import { SYSTEMS, LEVEL_NAMES, levelOf, loadYard, yardLine, rankOf, RANKS } from '../core/yard.js';
import { YARD_TERRAIN, ROADS, roadY, wagonAt, WAGON_BODY, ZW, TRACKS, HOUSE, DEX, WAGON_X, MAST, SIDING, PARKED, TABLE, TOWER, SLEEPERS, BRIDGE, YARD_BODIES, yardTile, yardProps } from '../world/yardmap.js';
import { terrainWalk } from '../world/terrain-draw.js';
import { waterFx } from '../world/water-fx.js';
import { currentSeason } from '../world/seasons.js';
import { hdGround, patTex, steps, TP } from './side-ground.js';
import { put, shadow, litWindows, pool, nightTick, nightLights, metaOf, NIGHT_DEPTH } from './side-art.js';
import * as art from './art-yard.js';
import { person, stander, Rounds } from './side-life.js';
export { yardTile, yardProps, TRACKS };

const T = 16;
const SKIRT_X = 24 * T;                                   // how far the roads run on past the east edge
const SHORT = { paperline: 'PAPER', ticketdesk: 'TICKET', relaydesk: 'RELAY', quarry: 'QUARRY', gatekeeper: 'GATE', vaultline: 'VAULT', chartbridge: 'CHART', policycore: 'POLICY', clientmcp: 'MCP' };
const COLORS = ['#3c6db0', '#c0504d', '#3f8f50', '#8a6a3a', '#6a4f7a', '#4a6a8a', '#4f7a6a', '#7a6a4a', '#b0603c'];
const DEX_LINES = [
  'I\'m Dex. I wire customers\' systems together for a living, and every one of them has a quirk.',
  'In the Switch House: Wire It Up, where you connect four systems, and Log Detective, where you find the line that broke.',
  'Each wagon on the tracks is a system. Once you\'ve met one, its lamp comes on. The signal mast at the end of the top platform lights a lamp per rank.',
  'First questions on any system: how do I get in, who signs off, and how fresh is the data? Security reviews take weeks, so ask on day one.',
  'Read the error before you guess. 429 means slow down, 403 means ask someone for access, and zero characters out of a PDF means it\'s a scan.',
  'Retries make duplicates. Send an idempotency key with every write, or the refund goes out twice.',
  'Test at the volume you\'ll run at. Twenty records never hit a rate limit.',
  'Banks freeze changes at quarter end. If go-live lands in a freeze, it doesn\'t go live.',
  'Your service log keeps every system you\'ve met, its quirk and the pattern behind it. It\'s under Systems in your notebook.',
  'Once you\'ve met a system, stop at its wagon. I\'ll give you its job and three plans, and you tell me which one works.',
];

// Dex's second line says where you stand: your rank and what the next one takes.
function dexLines() {
  loadYard();
  const r = rankOf();
  const where = r.points === 0 ? 'Everyone starts as a yard hand. Meet a few systems and you\'ll move up.'
    : r.next ? `You're a ${r.name.toLowerCase()} here now. ${r.need} more point${r.need === 1 ? '' : 's'} in your service log and you're a ${r.next.toLowerCase()}.`
    : 'Yard master. I\'ve got nothing left to teach you, but the systems keep changing.';
  return [DEX_LINES[0], where, ...DEX_LINES.slice(1)];
}


/* ---------- the ground ---------- */
function drawGround(z) {
  const M = { ':': { m: 'ballast' }, '=': { m: 'ballast' }, b: { m: 'ballast' }, Q: { m: 'ballast' }, O: { m: 'ballast' }, Z: { m: 'ballast' }, U: { m: 'ballast' }, T: { m: 'ballast' }, x: { m: 'ballast' }, y: { m: 'ballast' }, c: { m: 'concrete' }, p: { m: 'flags' }, M: { m: 'flags' }, w: { m: 'ballast', cls: 'low' } };
  hdGround(z, YARD_TERRAIN, { id: 'yard', mat: M, walls: { hi: 'concrete', mid: 'brick' }, coping: '#cfd1d8', fade: (x) => (x > 37 ? Math.max(0, 1 - (x - 37) / 1.6) : x < 3.4 ? Math.max(0, (x - 1.6) / 1.8) : 1),
    wallStyle: (x, y, k) => (k === 3 && x < 13.6 && y > 10 ? 'bank' : null), trod: () => 0.35, over: (ctx, g) => dressGround(g) });
}
// A road: sleepers in the ballast, then the two rails with their shine and shade, following the curve.
function layRoad(g, id, x0, x1, { rust = false } = {}) {
  const Y = x => roadY(id, x / TP) * TP, H = 15;
  for (let x = x0 * TP + 3; x < x1 * TP - 3; x += 13) { const y = Y(x), s = (Y(x + 8) - Y(x - 8)) / 16; for (let k = -H; k < H; k++) { const X = x - Math.round(k * s); g.px(hash2(x | 0, k >> 1) % 7 ? '#5f4330' : '#6f5140', X, y + k, 6, 1); } g.px('#83634c', x + Math.round(H * s), y - H, 6, 1); g.px('rgba(24,18,20,0.4)', x - Math.round(H * s), y + H, 6, 2); }
  if (!g.winter && rust) for (let x = x0 * TP; x < x1 * TP; x += 17) { const h = hash2(x | 0, 5), y = Y(x) + (h % 20) - 9; g.px('#4f7a3a', x + h % 9, y - 5, 1, 7); g.px('#6a9a48', x + h % 9 + 2, y - 7, 1, 9); g.px('#4f7a3a', x + h % 9 + 4, y - 3, 1, 5); if (h % 5 === 0) g.px('#f2d25a', x + h % 9 + 1, y - 9, 3, 2); }
  for (const o of [-9, 7]) for (let x = x0 * TP; x < x1 * TP; x++) { const y = Math.round(Y(x) + o); g.px('#23252f', x, y - 1, 1, 6); g.px(rust ? '#9a7a68' : '#dfe3ea', x, y, 1, 1); g.px(rust ? '#7a5a4a' : '#9aa0ae', x, y + 1, 1, 1); g.px(rust ? '#5a4034' : '#5d6272', x, y + 2, 1, 2); g.px('rgba(20,16,20,0.3)', x, y + 5, 1, 2); }
}
const oval = (g, cx, cy, rx, ry, col) => { for (let y = -ry; y < ry; y++) { const w = rx * Math.sqrt(1 - ((y + 0.5) / ry) ** 2); g.px(typeof col === 'function' ? col(y / ry) : col, cx - w, cy + y, w * 2, 1); } };
function dressGround(g) {
  // the platforms' edges follow the roads: paving out to the curve, a pale coping and a yellow line
  for (const [id, x0, x1, base, gap] of [['top', 15.4, 38, 7.1, 0.66], ['bottom', 27, 34.9, 23.1, 0.66]]) for (let x = x0 * TP; x < x1 * TP; x++) {
    const y0 = Math.round((roadY(id, x / TP) + gap) * TP), y1 = base * TP; for (let y = y0 + 8; y < y1; y += 2) g.px(g.mat('flags', x, y), x, y, 1, 2);
    g.px('rgba(20,16,24,0.35)', x, y0 - 3, 1, 4); g.px('#e8e2d2', x, y0, 1, 6); if (x % 22 === 0) g.px('#a99f8c', x, y0, 1, 6); g.px('#8f8776', x, y0 + 6, 1, 1); if ((x / 26 | 0) % 3) g.px(g.winter ? '#d9b04a' : '#eab93c', x, y0 + 10, 1, 4);
  }
  // the turntable's pit: a stone rim, a sunk floor, the ring rail, short roads to the roundhouse doors
  { const cx = TABLE.cx * TP, cy = TABLE.cy * TP, R = TABLE.r * TP; for (let i = 0; i < 5; i++) { const x = cx - 128 + i * 64, k = (x - cx) / R; const yt = 4.6 * TP + 10 * ((x - cx) / 162) ** 2, yb = Math.abs(k) < 1 ? cy - R * Math.sqrt(1 - k * k) + 6 : cy - 20; for (let y = yt; y < Math.min(yb, 6.2 * TP); y++) { if (((y - yt) | 0) % 12 < 5) g.px('#5f4330', x - 16, y, 32, 1); for (const o of [-9, 7]) { g.px('#23252f', x + o - 1, y, 5, 1); g.px('#c9ced8', x + o, y, 2, 1); } } }
    oval(g, cx, cy, R + 3, R + 3, '#5b5148'); oval(g, cx, cy, R, R, k => (k < -0.4 ? '#d9d0be' : '#c4baa6')); for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; for (let r = R - 11; r < R; r += 1) g.px('#93887a', cx + Math.cos(a) * r, cy + Math.sin(a) * r, 1, 1); }
    oval(g, cx, cy, R - 11, R - 11, '#3f3a3c'); oval(g, cx, cy + 5, R - 13, R - 17, k => (k < -0.55 ? '#5d5552' : '#7a706a')); for (let i = 0; i < 260; i++) { const a = hash2(i, 1) / 7, r = Math.sqrt((hash2(i, 2) % 1000) / 1000) * (R - 26); g.px(i % 3 ? '#8a8078' : '#665d58', cx + Math.cos(a) * r, cy + 5 + Math.sin(a) * r * 0.95, 3, 2); }
    for (let i = 0; i < 300; i++) { const a = i / 300 * Math.PI * 2, r = R - 24; g.px('#23252f', cx + Math.cos(a) * r, cy + 4 + Math.sin(a) * r, 4, 4); g.px('#b9bec9', cx + Math.cos(a) * r, cy + 4 + Math.sin(a) * r, 2, 1); } oval(g, cx, cy + 3, 12, 12, '#4a4e5c'); }
  // the roads
  layRoad(g, 'siding', ROADS.siding[0][0], 38.6, { rust: true }); layRoad(g, 'top', 10.75, 40); layRoad(g, 'loop', 17.4, 38.6); layRoad(g, 'bottom', 13.8, 40);
  // point levers where roads part, and check rails
  for (const [x, y] of [[33.4, 6.05], [18, 20.45], [35.5, 20.6]]) { const X = x * TP, Y = y * TP; g.px('#23252f', X, Y, 10, 6); g.px('#f2c14e', X + 1, Y + 1, 8, 2); g.px('#e9e0c8', X + 4, Y - 9, 2, 10); g.px('#c94f45', X + 3, Y - 12, 4, 4); }
  // steps and ramps
  steps(g, 14, 15, 9, 9, { n: 5, tread: '#cfd0d6', riser: '#8b8e99', cheek: '#b7bac4', dark: '#5d606c' }); steps(g, 29, 30, 19, 19, { n: 5, tread: '#cfd0d6', riser: '#8b8e99', cheek: '#b7bac4', dark: '#5d606c' });
  for (const [x0, y0, grass] of [[35, 11, false], [11, 17, true]]) { const X = x0 * TP, Y = y0 * TP - 8, w = 2 * TP, h = TP + 16; for (let y = 0; y < h; y++) { const k = y / h; for (let x = 0; x < w; x += 2) { const n = hash2(x, y) % 9; g.px(n === 0 ? '#a5a7b0' : n === 1 ? '#c9cad1' : '#b9bbc4', X + x, Y + y, 2, 1); } g.px(`rgba(20,18,28,${0.18 * (1 - k)})`, X, Y + y, w, 1); if (y % 8 === 3) g.px('rgba(60,62,74,0.35)', X + 6, Y + y, w - 12, 2); } for (const x of [0, w - 5]) for (let y = 0; y < h; y += 8) { g.px((y / 8) % 2 ? '#23252f' : '#f2c14e', X + x, Y + y, 5, 8); } if (g.winter) for (let i = 0; i < 26; i++) g.px('rgba(244,247,251,0.85)', X + 8 + hash2(i, 3) % (w - 22), Y + hash2(i, 5) % h, 8, 3); }
  // the apron: a painted loading bay, a manhole, drains, cracks with weeds, oil
  { const X = 20.4 * TP, Y = 17.25 * TP; for (let k = 0; k < 10; k++) g.px('rgba(238,190,66,0.8)', X + k * 34, Y + 16, 20, 4); }
  for (const [x, y] of [[20.7, 14.3], [31.4, 13.4]]) { oval(g, x * TP, y * TP, 11, 9, '#6f7280'); oval(g, x * TP, y * TP, 9, 7, k => (Math.round(k * 7) % 2 ? '#5d606c' : '#8b8e99')); }
  for (let i = 0; i < 16; i++) { const x = (14 + hash2(i, 41) % 19) * TP, y = (11.4 + (hash2(i, 43) % 70) / 10) * TP; if (YARD_TERRAIN.style[y / TP | 0]?.[x / TP | 0] !== 'apron') continue; if (i % 3 === 0) { oval(g, x, y, 13, 8, 'rgba(30,26,36,0.16)'); oval(g, x + 4, y + 1, 7, 4, 'rgba(30,26,36,0.18)'); } else { let X = x, Yy = y; for (let k = 0; k < 16; k++) { g.px('rgba(60,62,74,0.5)', X, Yy, 2, 1); X += 2; Yy += (hash2(k, i) % 3) - 1; } if (!g.winter) for (let k = 0; k < 3; k++) g.px('#5f8f45', x + k * 9, y - 3, 2, 5); } }
  // weeds and wild flowers through the ballast, oil between the rails
  if (!g.winter) for (let i = 0; i < 260; i++) { const x = (hash2(i, 71) % 400) / 10 * TP, y = (30 + hash2(i, 73) % 210) / 10 * TP, c = YARD_TERRAIN.code[y / TP | 0]?.[x / TP | 0]; if (c !== ':') continue; const f = g.fall; for (let k = 0; k < 4; k++) g.px(f ? ['#8a7a3a', '#a08a42'][k % 2] : ['#4f7a3a', '#6a9a48', '#5a8a40'][k % 3], x + k * 2, y - (hash2(i, k) % 7), 1, 5 + hash2(k, i) % 4); if (i % 4 === 0) g.px(i % 8 ? '#e8c84a' : '#c98ad0', x + 2, y - 8, 3, 3); }
  for (let i = 0; i < 30; i++) { const id = i % 2 ? 'top' : 'bottom', x = (16 + hash2(i, 81) % 22) * TP; oval(g, x, roadY(id, x / TP) * TP, 9 + i % 5, 3, 'rgba(24,18,24,0.28)'); }
  // the drain along the foot of the south bank: a stone channel with a culvert at one end and a grating at the other
  { const y = 24 * TP, x0 = 21 * TP, x1 = 27 * TP; for (let x = x0 - 6; x < x1 + 6; x++) { const e = Math.min(1, Math.min(x - x0 + 10, x1 + 10 - x) / 14), q = Math.round((1 - e) * 5); g.px('#8f8a80', x, y + 4 + q, 1, 24 - 2 * q); g.px('#c9c3b6', x, y + 4 + q, 1, 2); if (x % 19 === 0) g.px('#5d5952', x, y + 4 + q, 1, 24 - 2 * q); g.px('#2f5a66', x, y + 9 + q, 1, 14 - 2 * q); g.px('#1f404a', x, y + 9 + q, 1, 3); }
    g.px('#23252f', x0 - 9, y + 2, 16, 24); g.px('#14161e', x0 - 5, y + 8, 10, 14); g.px('#c4c7d0', x0 - 9, y + 2, 16, 3); for (let k = 0; k < 4; k++) g.px('#23252f', x1 - 12 + k * 4, y + 7, 2, 18); if (!g.winter) for (let i = 0; i < 22; i++) { const x = x0 + 14 + hash2(i, 9) % (x1 - x0 - 34); for (let k = 0; k < 3; k++) g.px(['#4f7a3a', '#6a9a48', '#3f6331'][k], x + k * 2, y + 26 - hash2(i, k) % 9, 1, 8); } }
  // the railwaymen's allotment on the meadow: a fenced bed with rows of vegetables
  { const X = 4.2 * TP, Y = 21.7 * TP, w = 3.7 * TP, h = 1.9 * TP; g.px('rgba(40,70,30,0.3)', X - 4, Y - 3, w + 8, h + 6); for (let y = 0; y < h; y++) g.px(y % 14 < 9 ? ['#7a5638', '#6f4d31', '#85603f'][hash2(y, 1) % 3] : '#5a3d27', X + (hash2(y, 3) % 3), Y + y, w - (hash2(y, 5) % 4), 1); if (!g.winter) for (let r = 0; r < 4; r++) for (let x = 6; x < w - 8; x += 9 + r) { const c = [['#5fa04a', '#7cc25c'], ['#3f8a4a', '#c94f45'], ['#7aa83c', '#e8a23c'], ['#4a8a5a', '#a8d08a']][r], y = Y + 5 + r * 14; g.px(c[0], X + x - 3, y, 8, 5); g.px(c[0], X + x - 1, y - 3, 4, 9); g.px(c[1], X + x, y, 3, 3); } else for (let i = 0; i < 30; i++) g.px('#f1f5fb', X + hash2(i, 2) % (w - 12), Y + hash2(i, 7) % (h - 4), 10, 3); for (const [x, y, ww, hh] of [[-6, -6, w + 12, 3], [-6, h + 3, w + 12, 3], [-6, -6, 3, h + 12], [w + 3, -6, 3, h + 12]]) { g.px('#5d3d25', X + x, Y + y + 1, ww, hh + 1); g.px('#b98a55', X + x, Y + y, ww, Math.max(1, hh - 1)); } }
}

/* ---------- buildings ---------- */
function drawHouse(z) {
  const { w, h, cx, bottom } = HOUSE, key = art.houseTex(z), left = Math.round(cx - w / 2), top = bottom - h, m = metaOf(key);
  z.house = { left, top, w, h, door: { x: cx, y: bottom - 1 } };
  shadow(z, cx, bottom, w - 22, 20);
  const img = z.add.image(left, top, key).setOrigin(0, 0).setScale(0.5).setDepth(bottom);
  // only the ground base blocks; you can walk round the back of the Switch House
  z.house.base = groundBase({ x: left + 6, y: top + 30, w: w - 12, h: h - 30 });
  z.addStatic(z.house.base.x, z.house.base.y, z.house.base.w, z.house.base.h);
  z.occ?.add({ id: 'switch-house', rect: { x: left, y: top, w, h }, front: bottom, parts: [img] });
  // at night the operating floor is one long lantern: its light falls on the apron and the platform
  litWindows(z, 'house', left, top, m.glass, {}); const g = z.add.graphics().setDepth(NIGHT_DEPTH + 1).setBlendMode('ADD'); for (const [x, y, ww, hh] of m.cabin) { g.fillStyle(0xffc46a, 0.62).fillRect(left + x / 2, top + y / 2, ww / 2, hh / 2); g.fillStyle(0xffe9b0, 0.3).fillRect(left + x / 2, top + y / 2, ww / 2, 5); } nightLights(z).push({ o: g, a: 1 });
  pool(z, cx, top + 50, 3.4, 1.0, { a: 0.55 }); pool(z, cx, bottom + 12, 3.6, 1.3, { a: 0.6 }); for (const [x, y] of m.lamps) pool(z, left + x / 2, top + y / 2, 0.4, 0.4, { a: 0.9 });
  const [r, gr] = m.sig; pool(z, left + r[0] / 2, top + r[1] / 2, 0.22, 0.22, { col: 0xff6a5a, a: 1 }); pool(z, left + gr[0] / 2, top + gr[1] / 2, 0.22, 0.22, { col: 0x6cf0a0, a: 1 });
}
function drawRoundhouse(z) {
  const key = art.roundhouseTex(z), w = art.RH.w / 2, h = art.RH.h / 2, left = TABLE.cx * T - w / 2, top = 2, m = metaOf(key), front = 5 * T + 2;
  const img = z.add.image(left, top, key).setOrigin(0, 0).setScale(0.5).setDepth(front); z.occ?.add({ id: 'roundhouse', rect: { x: left, y: top, w, h }, front, parts: [img] });
  for (const [x, y] of m.bays) { pool(z, left + x / 2, top + y / 2 - 9, 0.62, 0.8, { col: 0xffb45c, a: 0.75 }); pool(z, left + x / 2, top + y / 2 + 6, 0.7, 0.6, { a: 0.4 }); }
  // the turntable's bridge: it swings round now and then, stops against a road, and waits
  const cx = TABLE.cx * T, cy = TABLE.cy * T, b = z.add.image(cx, cy, art.tableTex(z)).setScale(0.44).setDepth(-5.5), sh = z.add.image(cx + 3, cy + 5, art.tableTex(z)).setScale(0.44).setDepth(-5.6).setTintFill(0x0b0c14).setAlpha(0.3);
  z.table = { b, sh, a: 0, from: 0, to: 0, u: 1, wait: 6, stops: [0, Math.PI / 2, 1.1, Math.PI / 2, 2.05, 0], i: 0, vents: m.vents.map(([x, y]) => [left + x / 2, top + y / 2]), smoke: z.add.graphics().setDepth(front + 0.5), puffs: [], t: 0 };
}
function moveTable(z, dt) {
  const t = z.table; if (!t) return;
  if (t.u < 1) { t.u = Math.min(1, t.u + dt / 5); const k = t.u * t.u * (3 - 2 * t.u); t.a = t.from + (t.to - t.from) * k; t.b.setRotation(t.a); t.sh.setRotation(t.a); if (t.u >= 1) t.wait = 9; } else if ((t.wait -= dt) <= 0) { t.i = (t.i + 1) % t.stops.length; t.from = t.a; t.to = t.stops[t.i]; t.u = 0; }
  // smoke from two of the vents
  t.t -= dt; if (t.t <= 0) { t.t = 0.5; const [x, y] = t.vents[t.i % 2 ? 1 : 4]; t.puffs.push({ x, y, r: 1.5, a: 0.5 }); } t.smoke.clear(); for (const p of t.puffs) { p.y -= dt * 7; p.x += dt * 3.5; p.r += dt * 1.7; p.a -= dt * 0.13; if (p.a > 0) t.smoke.fillStyle(0xdfe1e8, p.a).fillCircle(p.x, p.y, p.r); } t.puffs = t.puffs.filter(p => p.a > 0);
}

/* ---------- the signal mast ---------- */
// At the west end of the platform: a lattice post on a concrete plinth with a relay cabinet, and a signal head of five
// lamps, one per Yard rank, lit up to your rank. Stand by it to read where you are. The plinth fills its tile, and that
// tile is the whole collider (a terrain block), so you walk behind the post and round the plinth, never through either.
function drawMast(z) {
  const x = MAST.x * T + 8, base = (MAST.y + 1) * T, top = base - 88;
  if (!z.gantry) {
    const img = put(z, art.mastTex(z), x, base, { depth: base });
    z.occ?.add({ id: 'signal-mast', rect: { x: x - 8, y: top, w: 16, h: base - top }, front: base, parts: [img] });
    z.gantry = { lamps: z.add.graphics().setDepth(base + 0.1), glow: z.add.graphics().setDepth(NIGHT_DEPTH + 1).setBlendMode('ADD'), x: x - 0.5, top: top + 7, step: 7.5, door: { x: x - 16, y: base - 4 } };
  }
  const r = rankOf(), G = z.gantry;
  G.lamps.clear(); G.glow.clear();
  for (let k = 0; k < RANKS.length; k++) {
    const ly = G.top + k * G.step, on = k <= r.i, c = on ? (k === RANKS.length - 1 ? 0x6cc48a : 0xf2c14e) : 0x333748;
    G.lamps.fillStyle(c, 1).fillCircle(G.x, ly, 2);
    if (on) { G.lamps.fillStyle(0xfff6d6, 1).fillRect(G.x - 1.5, ly - 1.5, 1.5, 1.5); G.glow.fillStyle(0xffc870, 0.2).fillCircle(G.x, ly, 6).fillCircle(G.x, ly, 4); }
  }
  G.lit = r.i + 1;
}

/* ---------- the stock and what stands by the roads ---------- */
function drawTerrace(z) {
  const winter = currentSeason() === 'winter';
  for (const p of PARKED) {
    const cx = (p.x0 + p.x1 + 1) / 2, y = Math.round(roadY('siding', cx) * T + 5), img = put(z, art.parkedTex(z, p.kind), cx * T, y, { depth: y }); shadow(z, cx * T, y, 44, 8, 0.2);
    z.occ?.add({ id: `parked-${p.kind}`, rect: { x: cx * T - 24, y: y - 30, w: 48, h: 30 }, front: y, parts: [img] });
  }
  { const bottom = (TOWER.y1 + 1) * T, left = TOWER.x0 * T, img = z.add.image(left - 1, bottom, art.towerTex(z)).setOrigin(0, 1).setScale(0.5).setDepth(bottom); shadow(z, left + 16, bottom, 28, 12, 0.18); z.occ?.add({ id: 'water-tower', rect: { x: left, y: bottom - 98, w: 46, h: 98 }, front: bottom, parts: [img] }); }
  // buffer stops at the roads' west ends, and the spare sleepers
  const g = z.add.graphics(); g.setDepth(-7); const px = (c, x, y, w, h) => g.fillStyle(c, 1).fillRect(x, y, w, h);
  for (const [x, y] of [[SIDING.x0 * T - 8, roadY('siding', 14.7) * T], [13.3 * T, roadY('bottom', 13.7) * T]]) { px(0x16171f, x - 4, y - 11, 13, 20); px(0xb23f33, x - 3, y - 10, 11, 7); px(0xd8604f, x - 3, y - 10, 11, 2); px(0xf6f1e2, x - 1, y - 8, 3, 4); px(0xf6f1e2, x + 4, y - 8, 3, 4); px(0x5d6272, x - 3, y - 3, 3, 11); px(0x5d6272, x + 5, y - 3, 3, 11); px(0x8c8f9b, x - 3, y - 3, 1, 11); px(0x3b3d4c, x, y - 1, 5, 9); if (winter) px(0xf1f5fb, x - 3, y - 11, 11, 1); }
  { const x = SLEEPERS.x0 * T, b = (SLEEPERS.y + 1) * T; for (let r = 0; r < 4; r++) { const y = b - 5 - r * 4; if (r % 2) for (let k = 0; k < 4; k++) { px(0x2f2018, x + 1 + k * 8, y, 6, 4.5); px(0x6b4a34, x + 1.5 + k * 8, y + 0.5, 5, 3.5); px(0x8f6b4e, x + 1.5 + k * 8, y + 0.5, 5, 1); } else { px(0x2f2018, x, y, 32, 4.5); px(0x5f4330, x + 0.5, y + 0.5, 31, 3.5); px(0x83634c, x + 0.5, y + 0.5, 31, 1); } } if (winter) px(0xf1f5fb, x + 1, b - 18, 30, 1.5); }
  g.setDepth((SLEEPERS.y + 1) * T);
  // the ballast and the rails carry on past the east edge, along the scenery
  for (const [r, n] of [[6, 1], [20, 4]]) z.add.tileSprite(ZW * T, r * T, SKIRT_X, n * T, patTex(z, 'ballast')).setOrigin(0, 0).setTileScale(0.5, 0.5).setDepth(-9.55);
  for (const id of ['top', 'bottom']) { const e = z.add.graphics().setDepth(-9.5), y = roadY(id, 40) * T, x0 = ZW * T; for (let x = x0 + 2; x < x0 + SKIRT_X; x += 6.5) e.fillStyle(0x5f4330, 1).fillRect(x, y - 7.5, 3, 15); for (const o of [-4.5, 3.5]) { e.fillStyle(0x23252f, 1).fillRect(x0, y + o - 0.5, SKIRT_X, 3); e.fillStyle(0xdfe3ea, 1).fillRect(x0, y + o, SKIRT_X, 0.5); e.fillStyle(0x9aa0ae, 1).fillRect(x0, y + o + 0.5, SKIRT_X, 0.5); } }
}
function drawBridge(z) {
  const rows = BRIDGE.y1 - BRIDGE.y0 + 1, key = art.bridgeTex(z, rows), x = BRIDGE.x0 * T - 3, y = BRIDGE.y0 * T - 8;
  z.add.graphics().setDepth(-7.5).fillStyle(0x0b0c14, 0.32).fillRect(BRIDGE.x0 * T + 6, BRIDGE.y0 * T + 8, 2 * T + 8, rows * T - 8);
  z.add.image(x, y, key).setOrigin(0, 0).setScale(0.5).setDepth(-5.8); for (const [lx, ly] of metaOf(key).lamps) { pool(z, x + lx / 2, y + ly / 2 - 2, 0.35, 0.35, { a: 0.9 }); } pool(z, x + 19, y + rows * 8, 1.2, 1.6, { a: 0.22 });
}
function drawSmall(z) {
  for (const p of z.props) {
    if (p.name === 'semaphore') { const k = art.semaphoreTex(z, false), img = put(z, k, p.x, p.y); z.addStatic(p.x - 3, p.y - 5, 6, 5); const [lx, ly] = metaOf(k).lamp, l = pool(z, p.x - 15 + lx / 2, p.y - 59 + ly / 2, 0.3, 0.3, { col: 0xff6a5a, a: 1 }); (z.semaphores = z.semaphores || []).push({ img, l }); continue; }
    if (!art.hasSmall(p.name)) continue; const key = art.smallTex(z, p.name), img = put(z, key, p.x, p.y), b = YARD_BODIES[p.name]; z.addStatic(p.x - b[0] / 2, p.y - b[1], b[0], b[1]);
    z.add.graphics().setDepth(-5).fillStyle(0x10131f, 0.2).fillEllipse(p.x + 4, p.y - 1, img.displayWidth * 0.95, 6);
    if (p.name === 'hut') { z.occ?.add({ id: 'yard-hut', rect: { x: p.x - 21, y: p.y - 46, w: 42, h: 46 }, front: p.y, parts: [img] }); litWindows(z, 'hut', p.x - 21, p.y - 46, metaOf(key).glass); }
  }
}
function drawWagons(z) {
  loadYard();
  for (const w of z.wagons || []) { w.img.destroy(); w.glow?.destroy(); }
  z.wagons = []; let i = 0;
  WAGON_X.forEach((row, r) => row.forEach((c) => {
    const s = SYSTEMS[i], k = i++; if (!s) return; const lit = levelOf(s.id) > 0, at = wagonAt(r, c), key = art.wagonTex(z, s.id, SHORT[s.id] || s.id.toUpperCase().slice(0, 7), COLORS[k % COLORS.length], lit);
    const img = put(z, key, at.x, at.bottom).setRotation(Math.atan(at.slope));
    z.wagons.push({ id: s.id, img, lit, door: { x: at.x, y: at.bottom + 2 }, top: at.bottom - 32, w: img.displayWidth });
    if (lit) z.wagons[z.wagons.length - 1].glow = z.add.image(at.x + 18, at.bottom - 28, 'fx_glow').setBlendMode('ADD').setDepth(NIGHT_DEPTH + 1).setScale(0.3).setTint(0xffc870).setAlpha(0.45);
  }));
  if (!z.wagonBodies) { z.wagonBodies = true; const [bw, bh] = WAGON_BODY; for (const w of z.wagons) { z.addStatic(w.door.x - bw / 2, w.door.y - 2 - bh, bw, bh); shadow(z, w.door.x, w.door.y - 2, 44, 8, 0.2); } }
  z.occ?.remove('wagon');
  for (const w of z.wagons) z.occ?.add({ id: `wagon-${w.id}`, kind: 'wagon', rect: { x: w.door.x - w.w / 2, y: w.img.y - 30, w: w.w, h: 30 }, front: w.img.y, parts: [w.img] });
}

/* ---------- what moves ---------- */
// The shunter comes in from the east along the loop, stops by the buffers with a word on its horn, and goes back out.
// It waits for anyone standing on the line. The semaphore by the footbridge drops to clear while it's about.
function drawShunter(z) {
  const key = art.shunterTex(z), s = put(z, key, -100, 0).setVisible(false), lamp = z.add.image(0, 0, 'fx_glow').setBlendMode('ADD').setDepth(NIGHT_DEPTH + 1).setScale(0.9, 0.5).setAlpha(0);
  z.shunter = { s, lamp, x: ZW * T + 60, dir: -1, v: 0, wait: 5, on: false, smoke: z.add.graphics().setDepth(8000), puffs: [], pt: 0 };
  if (world.reducedMotion) { const x = 20.6 * T, y = roadY('loop', 20.6) * T + 5; s.setPosition(x, y).setDepth(y).setVisible(true); }
}
function moveShunter(z, dt) {
  const u = z.shunter, p = z.player; if (!u) return;
  if (!u.on) { u.lamp.setAlpha(0); if ((u.wait -= dt) > 0) return; u.on = true; u.s.setVisible(true); if (u.dir < 0) for (const s of z.semaphores || []) { s.img.setTexture(art.semaphoreTex(z, true)); s.l.setTint(0x6cf0a0); } }
  const end = u.dir < 0 ? 19.6 * T : ZW * T + 70, left = Math.abs(end - u.x), y = roadY('loop', u.x / T) * T + 5, ahead = (p.x - u.x) * u.dir, block = Math.abs(p.y - y) < 12 && ahead > -26 && ahead < 62;
  const want = block ? 0 : Math.min(34, 5 + left * 0.7); u.v += Math.max(-60 * dt, Math.min(14 * dt, want - u.v)); if (block && ahead < 34) u.v = 0; u.x += u.dir * u.v * dt;
  if (block && u.v === 0 && (u.horn = (u.horn || 0) - dt) <= 0) { u.horn = 4; sfx('bell', { vol: 0.35 }); }
  const under = u.x > (BRIDGE.x0 - 2) * T && u.x < (BRIDGE.x1 + 3) * T, slope = (roadY('loop', u.x / T + 0.8) - roadY('loop', u.x / T - 0.8)) / 1.6; u.s.setPosition(u.x, y).setRotation(Math.atan(slope)).setDepth(under ? -6.5 : y);
  const k = Math.max(0, Math.min(1, ((world.darkness || 0) - 0.2) / 0.3)); u.lamp.setPosition(u.x - 34, y - 14).setAlpha(k * 0.9);
  u.pt -= dt; if (u.pt <= 0 && u.v > 2 && !under) { u.pt = 0.22; u.puffs.push({ x: u.x - 12, y: y - 33, r: 1.4, a: 0.42 }); } u.smoke.clear(); for (const q of u.puffs) { q.y -= dt * 10; q.x += dt * 3; q.r += dt * 2.4; q.a -= dt * 0.28; if (q.a > 0) u.smoke.fillStyle(0xc9ccd6, q.a).fillCircle(q.x, q.y, q.r); } u.puffs = u.puffs.filter(q => q.a > 0);
  if (left < 1.5) { u.on = false; u.v = 0; u.wait = u.dir < 0 ? 8 : 22; if (u.dir > 0) { u.s.setVisible(false); u.x = ZW * T + 60; for (const s of z.semaphores || []) { s.img.setTexture(art.semaphoreTex(z, false)); s.l.setTint(0xff6a5a); } } u.dir = -u.dir; }
}
function drawLife(z) {
  const a = person(z, 'yard-hand-a', 'Rail worker', { seed: 23 }), b = person(z, 'yard-hand-b', 'Rail worker', { seed: 64 });
  z.rounds = [
    new Rounds(z, a, [{ x: 36.2 * T, y: 9.4 * T, wait: 3, face: 'right', via: [[36.2 * T, 8.6 * T], [24.6 * T, 8.6 * T]] }, { x: 24.6 * T, y: 8.7 * T, wait: 3, face: 'left', via: [[24.6 * T, 8.6 * T], [36.2 * T, 8.6 * T]] }], { speed: 25 }),
    new Rounds(z, b, [{ x: 31.2 * T, y: 13.6 * T, wait: 4, face: 'up', via: [[31.2 * T, 18.5 * T], [21.5 * T, 18.7 * T], [16.5 * T, 18.7 * T]] }, { x: 16.5 * T, y: 13.6 * T, wait: 3, face: 'right', via: [[16.5 * T, 18.7 * T], [21.5 * T, 18.7 * T], [31.2 * T, 18.5 * T]] }], { speed: 26, start: 1 }),
  ];
  stander(z, person(z, 'yard-barista', 'Barista', { seed: 7 }), 34.5 * T, 12.95 * T, 'down');
}
// The drain along the cutting: water runs out of a culvert at its west end and east into a grating.
const drawDrain = (z) => waterFx(z, { flows: [{ x0: 21, x1: 26, y0: 24, y1: 24, dir: 'e', speed: 14 }], falls: [], ponds: [], puddles: [], rows: YARD_TERRAIN.H });

export const YARD_LAYOUT = {
  exit: 'west',
  signLabel: 'TO THE CITY',
  spawn: (z, from) => from === 'inside' ? { x: HOUSE.cx, y: HOUSE.bottom + 14, facing: 'down' } : { x: 3 * T, y: 14 * T + 10, facing: 'right' },
  setup(z) { loadYard(); z.gantry = null; z.water = null; z.wagons = []; z.wagonBodies = false; z.terrain = null; z.walkRoute = null; z.walkLeg = null; z.walkBlock = null; Object.assign(z, { nightLights: null, nightK: -1, nightT: 0, semaphores: null, rounds: null, table: null, shunter: null }); },
  tile: yardTile,
  props: yardProps,
  landmark(z) { drawGround(z); drawRoundhouse(z); drawTerrace(z); drawBridge(z); z.water = drawDrain(z); drawHouse(z); drawWagons(z); drawMast(z); },
  guide(z) {
    drawSmall(z); drawShunter(z); drawLife(z);
    const key = person(z, 'yard-dex', 'Integration engineer', { seed: 31 });
    z.dex = { s: stander(z, key, DEX.x, DEX.y, 'down'), key, line: 0, door: { x: DEX.x, y: DEX.y - 12 }, stand: { x: DEX.x, y: DEX.y + 12 } };
    z.addStatic(DEX.x - 5, DEX.y - 5, 10, 5); nightTick(z, 9);
  },
  refresh(z) { drawWagons(z); drawMast(z); },
  update(z, dt) { dt = Math.min(dt, 0.1); z.water?.update(dt); terrainWalk(z); nightTick(z, dt); if (world.reducedMotion) return; moveTable(z, dt); moveShunter(z, dt); for (const r of z.rounds || []) r.update(dt, z.player); },
  hint: touch => touch ? 'The Integration Yard. Take the ramp down to the Switch House and tap its door to go in. Walk off the left edge to go back.' : 'The Integration Yard. Take the ramp down to the Switch House door and press E to go in. Walk off the left edge to go back.',
  spots: z => [{ kind: 'house', door: z.house.door, top: z.house.top + 34 }, { kind: 'dex', door: z.dex.door }, ...(z.gantry ? [{ kind: 'gantry', door: z.gantry.door, top: z.gantry.top }] : []), ...z.wagons.map(w => ({ kind: 'wagon', id: w.id, door: w.door, top: w.top }))],
  info(z, spot) {
    const tap = world.touch;
    if (spot.kind === 'house') return { title: 'Switch House', status: yardLine(), cls: 'ok', key: tap ? 'TAP TO GO IN' : 'E TO GO IN' };
    if (spot.kind === 'dex') return { title: 'Dex, integration engineer', status: 'Knows every system in the yard.', cls: 'done', key: tap ? 'TAP TO TALK' : 'E TO TALK' };
    if (spot.kind === 'gantry') { const r = rankOf(); return { title: 'Signal mast', status: `${r.i + 1} of ${RANKS.length} lamps lit · ${r.name}`, cls: 'ok', key: tap ? 'TAP TO READ' : 'E TO READ' }; }
    const s = SYSTEMS.find(x => x.id === spot.id), lv = levelOf(spot.id);
    return { title: s.name, status: lv ? `${LEVEL_NAMES[lv]} · which plan works?` : 'Not met yet', cls: lv ? 'ok' : 'done', key: lv ? (tap ? 'TAP TO PRACTICE' : 'E TO PRACTICE') : (tap ? 'TAP TO LOOK' : 'E TO LOOK') };
  },
  interact(z, spot) {
    if (spot.kind === 'house') { z.goRoom('inside', 'outside'); return; }
    if (spot.kind === 'dex') { z.talk(z.dex, dexLines(), 'yard-dex', 'Dex, yard hand'); return; }
    if (spot.kind === 'gantry') { const r = rankOf(); sfx('blip'); world.hud?.toast(`One lamp per Yard rank. You're a ${r.name.toLowerCase()}: ${r.says}${r.next ? ` ${r.need} more point${r.need === 1 ? '' : 's'} lights the next lamp (${r.next.toLowerCase()}).` : ' Every lamp is lit.'}`, 5200); return; }
    const s = SYSTEMS.find(x => x.id === spot.id), lv = levelOf(spot.id);
    // a wagon you've met: "which plan works?" for its job (practice, round/yard.js); one you haven't: where to meet it
    if (lv) { sfx('paper'); z.player.body.setVelocity(0, 0); z.target = null; bus.emit('hud:yard', { recall: s.id }); return; }
    sfx('blip');
    world.hud?.toast(`${s.name}, ${s.kind.charAt(0).toLowerCase() + s.kind.slice(1)}. You haven't met it yet: try the games in the Switch House.`, 5200);
  },
};
