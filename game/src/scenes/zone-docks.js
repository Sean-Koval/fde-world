// Decomposition Docks' layout for the zone scene: a harbour town's cove south of the city (the map, its levels and
// props: world/docksmap.js; the ground: side-ground.js; the landmarks' drawings: art-docks.js; what moves:
// side-life.js). On the quay: the Harbour Master's office, where both games are played, the fish market and the
// warehouses, the crane over the berth, the cargo ship moored at the long pier (its pennants fill in as you clear jobs,
// and it sails off when you finish one), the cutting yard, where a crate too big to sail is sawn into parts, a board with
// the next job on it, and Marlo the dock hand. Up on the lookout a
// signal mast flies a flag for each level you've cleared. The way back to the city is the path north. A path runs off
// the east edge onto Harbor Park's boardwalk (parkmap.js WEST_GATE): walk off it to go there, and come back the same
// way. The Harbor Park tram line crosses the green above the quay, from the north edge to the east edge
// (world/docksline.js), and a tram runs through now and then.
import { bus } from '../bus.js';
import { world } from '../world/state.js';
import { sfx } from '../audio/audio.js';
import { makeCanvas, hash2 } from '../world/util.js';
import { currentSeason } from '../world/seasons.js';
import { PUZZLES, LEVELS, levelPuzzles, nextPuzzle, loadDocks, starsFor, docksLine, clearedCount } from '../core/docks.js';
import { gateToDocksY, docksToGateY } from '../world/parkmap.js';
import { docksRails, docksLinePath, docksCut } from '../world/docksline.js';
import { PassingTram } from '../world/tram.js';
import { Pedestrians } from '../world/life.js';
import { Grid } from '../world/pathfind.js';
import { docksLean, FOOTROOM } from '../world/docksview.js';
import { SKIRT } from '../world/skirt.js';
import { standInZone } from '../world/bld3d.js';
import { ZW, ZH, DOCKS_TERRAIN, HARBOR_PARK, PIERS, STAIRS, SLIP, OFFICE, MARKET, WAREHOUSE, LIGHTHOUSE, CRANE, SHIP, HAND, YARD, BERTH, BEACH, BODIES, docksSolids, docksTile, docksProps } from '../world/docksmap.js';
import { hdGround, steps, planks, S as HD, TP, railArt } from './side-ground.js';
import { put, shadow, blob, litWindows, pool, glowLights, nightTick, metaOf, NIGHT_DEPTH, SNOWC } from './side-art.js';
import * as art from './art-docks.js';
import { seaFx, person, stander, Rounds, Gulls } from './side-life.js';
import { LIT } from '../world/lit.js';
export { docksTile, docksProps };

const T = 16;
const HAND_NAME = 'Marlo, dock hand';
const HAND_LINES = [
  'I\'m Marlo. I load ships for a living, and the trick is the same as yours: what goes in, and in what order.',
  'Every job in the Harbour Master\'s office is a pile of crates. Only some of them belong in the first sailing.',
  'Read what the customer told you before you touch a crate. The same job comes back with different news, and the crate you left ashore last week may be the one they need today.',
  'Your crew, their people and the long waits all run side by side. Start the slow thing early and it costs you nothing. Start it late and the whole harbour watches you wait.',
  'Agree how you\'ll know it worked before you build it. That crate is small, and it goes in first more often than not.',
  'News comes at sea on the bigger jobs. Move only what the news moves. Tearing up a good plan costs as much as keeping a bad one.',
  'See the big crate on the trestles? No hold takes it whole. Cut it so the first part is something somebody can use from one end to the other. A layer of it that nobody can use on its own is just freight.',
  'Where you cut matters more than how neat the cut is. One small part that works the whole way through beats a big part that waits for the rest.',
  'On the big jobs, ask the customer before you sail. What nobody mentioned is usually what sinks you.',
];


/* ---------- the ground ---------- */
const FADE = (x) => (x > 37.2 ? Math.max(0, 1 - (x - 37.2) / 1.2) : x < 2.6 ? Math.max(0, (x - 1.3) / 1.3) : 1);  // the walls run out into the woods at both ends
function drawGround(z) {
  const M = { c: { m: 'brick' }, R: { m: 'setts' }, F: { m: 'setts' }, q: { m: 'flags' }, s: { m: 'sand' }, r: { m: 'sand' }, m: { m: 'rock' } };
  const g = hdGround(z, DOCKS_TERRAIN, { id: 'docks', straight: true, mat: M, walls: { hi: 'stone', mid: 'quay' }, fade: FADE, sandy: true, coping: '#ddd2bd', trod: (x, y) => (y > 10 && y < 14 ? 0.6 : 0.2), over: (ctx, p) => { raggedGrass(ctx); dressGround(p); ctx.imageSmoothingEnabled = false; ctx.drawImage(railArt(ZW, ZH, docksRails(ZW), docksCut(ZW, ZH)), 0, 0, ZW * TP, ZH * TP); } });      // the tram's rails, and the fenced cuttings at the edges (they block in the terrain: tram only)
  // the sea keeps its depth past the map: the picture's last column and row carried on over the scenery's water, the
  // shallows there running out into deep water within a few tiles
  const key = `${g.key}_far`; if (!z.textures.exists(key)) {
    const src = g.canvas, H0 = 18 * TP, w = SKIRT.cols * 4, W = ZW * 4 + w, hh = ZH * 4 + SKIRT.rows * 4, [c, ctx] = makeCanvas(W, hh), out = ctx.createImageData(W, hh), q = src.getContext('2d', { willReadFrequently: true });
    const col = q.getImageData(ZW * TP - 1, 0, 1, ZH * TP).data, row = q.getImageData(0, ZH * TP - 1, ZW * TP, 1).data, deep = [16, 44, 92];
    for (let y = H0 / 8; y < hh; y++) for (let x = y < ZH * 4 ? ZW * 4 : 4; x < W; x++) {
      const e = Math.max(x - ZW * 4, 0), d = Math.max(y - ZH * 4, 0), k = Math.min(1, Math.max(e, d) / 16), inS = x < ZW * 4, a = inS ? row : col, o = inS ? (x * 8 + 4) * 4 : Math.min(ZH * TP - 1, y * 8 + 4) * 4;
      if (inS && a[o + 3] > 200) continue; const m = (y * W + x) * 4; const A = a[o + 3] * (1 - k) + 95 * k; for (let n = 0; n < 3; n++) out.data[m + n] = A ? (a[o + n] * a[o + 3] * (1 - k) + deep[n] * 95 * k) / A : 0; out.data[m + 3] = A;
    }
    ctx.putImageData(out, 0, 0); z.textures.addCanvas(key, c);
  }
  const t = z.textures.get(key), w = ZW * 4, h = ZH * 4; if (!t.has('east')) { t.add('east', 0, w, 72, SKIRT.cols * 4, h - 72); t.add('south', 0, 0, h, w + SKIRT.cols * 4, SKIRT.rows * 4); }
  z.add.image(ZW * T, 18 * T, key, 'east').setOrigin(0, 0).setScale(T / 4).setDepth(-9.6); z.add.image(0, ZH * T, key, 'south').setOrigin(0, 0).setScale(T / 4).setDepth(-9.6);
  z.shore = g.shore.filter(([x, y]) => !PIERS.some(p => x >= p.x0 * TP - 2 && x < (p.x1 + 1) * TP + 2 && y >= p.y0 * TP - 8 && y < (p.y1 + 1) * TP + 26));     // no foam over a deck
}
// Where the green runs into the woods or a path, its edge wanders a few px either way: the tiles' straight edges drew the
// margins of the quay as blocks. Each px between the straight edge and the wandering one takes the colour across it.
function raggedGrass(ctx) {
  const soft = ',."-', code = DOCKS_TERRAIN.code, R = 12, wob = (s, k) => { const n = (st, m) => { const i = Math.floor(s / st), f = s / st - i, u = f * f * (3 - 2 * f), h = (q) => (hash2(q, k * 7 + m) % 1000) / 500 - 1; return h(i) * (1 - u) + h(i + 1) * u; }; return Math.round(n(23, 1) * 8 + n(7, 2) * 3 + (hash2(s >> 1, k) % 3) - 1); };
  const edge = (vertical, line, from, len) => {
    const [x, y, w, h] = vertical ? [line - R, from, 2 * R, len] : [from, line - R, len, 2 * R], img = ctx.getImageData(x, y, w, h), src = new Uint8ClampedArray(img.data);
    for (let s = 0; s < len; s++) { const o = Math.max(-R + 1, Math.min(R - 1, wob(from + s, line))); for (let d = Math.min(0, o); d < Math.max(0, o); d++) { const at = (e) => (vertical ? s * w + R + e : (R + e) * w + s) * 4, i = at(d), j = at(-1 - d); for (let n = 0; n < 4; n++) img.data[i + n] = src[j + n]; } }
    ctx.putImageData(img, x, y);
  };
  const differ = (a, b) => a && b && a !== b && soft.includes(a) && soft.includes(b) && [a, b].some(c => c === ',');
  for (let x = 1; x < ZW; x++) for (let y = 0; y < ZH; y++) if (differ(code[y][x - 1], code[y][x])) { let e = y; while (e < ZH && differ(code[e][x - 1], code[e][x])) e++; edge(true, x * TP, y * TP, (e - y) * TP); y = e; }
  for (let y = 1; y < ZH; y++) for (let x = 0; x < ZW; x++) if (differ(code[y - 1][x], code[y][x])) { let e = x; while (e < ZW && differ(code[y - 1][e], code[y][e])) e++; edge(false, y * TP, x * TP, (e - x) * TP); x = e; }
}
// Everything flat that lies on the ground: steps, the slipway, the piers' decks and legs, ladders and tyres on the quay
// wall, crane rails, worn paint, puddles.
function dressGround(g) {
  for (const s of STAIRS) steps(g, s.x0, s.x1, s.y0, s.y1, { n: s.y1 > s.y0 ? 4 : 5 });
  // the slipway: a cobbled slope running down through the wall into the sand, a timber cradle track up its middle, low
  // stone sides that sink with it, green at the foot where the tide reaches
  { const X = SLIP.x0 * TP, Y = SLIP.y0 * TP - 6, w = (SLIP.x1 - SLIP.x0 + 1) * TP, h = 2 * TP + 26;
    for (let y = 0; y < h; y++) {
      const k = y / h, spread = Math.round(k * 7), rowH = 5 + Math.round(k * 3), r = Math.floor(y / rowH), f = y % rowH;
      for (let x = -spread; x < w + spread; x += 2) { const xx = x + spread + (r % 2) * 7, c = Math.floor(xx / 14), hh = hash2(c, r * 3); let col = f === rowH - 1 || xx % 14 < 2 ? '#8d7f6a' : ['#cbbca2', '#c0b197', '#d4c6ae', '#b8a98f'][hh % 4]; if (y > h - 34 && (hash2(x >> 1, y >> 1) % 34) < y - h + 34) col = hh % 2 ? '#6d8558' : '#5f774d'; g.px(col, X + x, Y + y, 2, 1); }
      if (y % rowH === 0) g.px('rgba(255,250,235,0.22)', X - spread, Y + y, w + 2 * spread, 1);
      g.px(`rgba(24,18,20,${(0.2 * (1 - k)).toFixed(3)})`, X - spread, Y + y, w + 2 * spread, 1);
      for (const s of [-1, 1]) { const ex = s < 0 ? X - spread - 6 : X + w + spread, hh = Math.max(3, Math.round(9 * (1 - k))); if (y > h - 8) continue; g.px('#e2d8c4', ex, Y + y - hh + 6, 6, 1); if (y % 14 === 0) g.px('#a89a82', ex, Y + y - hh + 6, 6, 1); if (s > 0) g.px('#8d7f6a', ex + 6, Y + y - hh + 7, 2, 1); else g.px('rgba(24,18,20,0.3)', ex + 6, Y + y, 5, 1); }
    }
    for (let y = 6; y < h - 6; y += 9) { g.px('#5d3d25', X + w / 2 - 24, Y + y, 48, 5); g.px('#8a6238', X + w / 2 - 24, Y + y, 48, 2); } for (const x of [-17, 13]) { g.px('#4a3a30', X + w / 2 + x, Y + 2, 5, h - 8); g.px('#b3a9a6', X + w / 2 + x, Y + 2, 2, h - 8); }
    if (g.winter) for (let i = 0; i < 90; i++) g.px('rgba(244,247,251,0.85)', X + hash2(i, 1) % (w - 12), Y + hash2(i, 2) % (h - 36), 9, 3); }
  // the piers: shadow on the water, legs under their seaward end, a planked deck with edge beams
  for (const p of PIERS) {
    const X = p.x0 * TP, w = (p.x1 - p.x0 + 1) * TP, Y = p.y0 * TP - (p.id === 'bend' ? 0 : 6), h = (p.y1 + 1) * TP - Y;
    g.px('rgba(8,22,44,0.38)', X + 8, Y + (p.id === 'bend' ? 0 : 38), w + 9, h - 14);
    if (p.id === 'bent') continue;
    for (let x = X + 4; x < X + w - 6; x += 20) { g.px('#2c1d13', x - 1, Y + h, 10, 26); g.px('#6b4a30', x, Y + h, 8, 25); g.px('#8a6242', x, Y + h, 2, 22); g.px('#3f5a42', x, Y + h + 17, 8, 7); g.px('rgba(232,245,251,0.7)', x - 2, Y + h + 23, 12, 2); }
    g.px('#4a3222', X, Y + h, w, 6); g.px('rgba(8,22,44,0.4)', X, Y + h + 6, w, 9);
  }
  { const p = PIERS.find(q => q.id === 'bent'), X = p.x0 * TP, w = 2 * TP, Y = (p.y1 + 1) * TP; for (let x = X + 4; x < X + w - 6; x += 20) { g.px('#2c1d13', x - 1, Y, 10, 26); g.px('#6b4a30', x, Y, 8, 25); g.px('#8a6242', x, Y, 2, 22); g.px('#3f5a42', x, Y + 17, 8, 7); g.px('rgba(232,245,251,0.7)', x - 2, Y + 23, 12, 2); } g.px('#4a3222', X, Y, w, 6); g.px('rgba(8,22,44,0.4)', X, Y + 6, w, 9); }
  for (const p of PIERS) {
    const X = p.x0 * TP, w = (p.x1 - p.x0 + 1) * TP, Y = p.y0 * TP - (p.id === 'bend' ? 0 : 6), h = (p.y1 + 1) * TP - Y, dir = p.id === 'bend' ? 'h' : 'v';
    planks(g, X, Y, w, h, dir); const edge = (x, y, ww, hh) => { g.px('#4a3222', x, y, ww, hh); g.px('#c49468', x + 1, y + 1, Math.max(1, ww - 3), Math.max(1, hh - 3)); };
    if (p.id === 'bend') { edge(X, Y, w, 6); edge(X, Y + h - 6, w, 6); edge(X + w - 6, Y, 6, h); } else if (p.id === 'bent') { edge(X, Y + 4, 6, h - 4); edge(X + w - 6, Y + 4, 6, h - 2 * TP - 4); edge(X, Y + h - 6, w, 6); } else { edge(X, Y + 4, 6, h - 4); edge(X + w - 6, Y + 4, 6, h - 4); edge(X, Y + h - 6, w, 6); }
  }
  // on the quay's wall: iron ladders and lorry tyres; on the quay: the crane's rails, a painted line, damp patches
  const ladder = (x, y) => { for (const dx of [0, 9]) g.px('#39404d', x + dx, y - 6, 2, 38); for (let k = 0; k < 30; k += 5) g.px('#5d6678', x + 1, y + k, 9, 2); };
  const tyre = (x, y) => { for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; g.px('#1d1f28', x + Math.cos(a) * 7, y + Math.sin(a) * 7, 4, 4); g.px('#3d414f', x + Math.cos(a) * 7, y + Math.sin(a) * 7, 2, 1); } g.px('#39404d', x + 1, y - 16, 2, 11); };
  ladder(29.4 * TP, 18 * TP); ladder(25.5 * TP, 16 * TP); ladder(16.2 * TP, 15 * TP); for (const x of [27.7, 28.6, 30.7, 31.8]) tyre(x * TP, 18.55 * TP); for (const x of [34.3, 35.3]) tyre(x * TP, 17.55 * TP);
  for (const y of [17.62]) { const Y = y * TP, X = 27.2 * TP, w = 5.6 * TP; g.px('#8b7a66', X, Y - 1, w, 8); g.px('#4a4c5a', X, Y, w, 5); g.px('#aeb2c0', X, Y, w, 2); }
  for (let x = 24.3 * TP; x < 37.6 * TP; x += 26) { g.px('rgba(226,170,52,0.8)', x, 12.05 * TP, 15, 4); if (hash2(x, 1) % 3 === 0) g.px('#cbbba1', x + 5, 12.05 * TP, 4, 4); }
  // what lies flat on the paving, so nobody has to walk round it: moss in the joints under the walls, iron drains, coils
  // of mooring line by the water
  for (let i = 0; i < 260; i++) {
    const x = 3 * TP + hash2(i, 41) % (33 * TP), y0 = 9 * TP + hash2(i, 43) % (6 * TP), tx = Math.floor(x / TP), up = DOCKS_TERRAIN.style[Math.floor(y0 / TP) - 1]?.[tx], at = Math.floor(y0 / TP);
    if (DOCKS_TERRAIN.style[at][tx] !== 'quay' || up !== 'seawall') continue; const y = at * TP + 2 + ((y0 % TP) ** 2 / TP) * 0.5; for (let k = 0; k < 2 + i % 4; k++) g.px(['#7f8f5c', '#93a068', '#6d7d50'][(i + k) % 3], x + k * 3, y + (hash2(i, k) % 3), 3, 2);
  }
  const drain = (x, y) => { g.px('#8d7f6a', x - 2, y - 2, 28, 18); g.px('#e6dac4', x - 2, y + 15, 28, 1); g.px('#2f3542', x, y, 24, 14); for (let k = 2; k < 23; k += 4) { g.px('#6d7690', x + k, y + 1, 2, 12); g.px('#97a0b6', x + k, y + 1, 1, 12); } }; drain(17 * TP + 6, 12.2 * TP); drain(29.3 * TP, 13.3 * TP); drain(10.4 * TP, 12.5 * TP);
  const coil = (cx, cy, n) => { for (let r = n; r > 0; r--) { const R = 3 + r * 3.4; for (let i = 0; i < R * 7; i++) { const a = i / (R * 7) * Math.PI * 2, x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R * 0.6; g.px('rgba(40,30,24,0.35)', x + 1, y + 2, 3, 2); } for (let i = 0; i < R * 7; i++) { const a = i / (R * 7) * Math.PI * 2, x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R * 0.6; g.px(i % 5 === 0 ? '#a98f58' : Math.sin(a) < -0.3 ? '#efe0b4' : '#d9c08a', x, y, 3, 2); } } for (let k = 0; k < 16; k++) g.px(k % 4 ? '#d9c08a' : '#a98f58', cx + 14 + k * 2, cy + 6 + Math.round(Math.sin(k / 3) * 2), 3, 2); }; coil(15.8 * TP, 14.45 * TP, 4); coil(34.1 * TP, 16.4 * TP, 3);
  if (!g.winter) for (const [x, y, w] of [[30.4, 12.9, 34]]) { const X = x * TP, Y = y * TP; g.px('rgba(66,78,96,0.55)', X, Y, w, 9); g.px('rgba(66,78,96,0.55)', X + 5, Y - 3, w - 12, 15); g.px('rgba(150,186,214,0.75)', X + 4, Y, w - 9, 7); g.px('rgba(206,228,242,0.9)', X + 7, Y + 1, (w / 2) | 0, 2); }
  // sawdust and chips round the cutting yard
  { const X = YARD.x * 2, Y = YARD.y * 2; for (let i = 0; i < 150; i++) { const a = (hash2(i, 81) % 628) / 100, r = Math.sqrt((hash2(i, 83) % 100) / 100), x = X + (i % 3 ? -14 : 28) + Math.cos(a) * r * 40, y = Y + 2 + Math.sin(a) * r * 13; g.px(['#e9d3a0', '#f3e2b8', '#d8bb80', '#c9a263'][i % 4], x, y, i % 9 ? 2 : 5, i % 9 ? 1 : 2); } }
  // a compass rose let into the lookout's paving
  { const X = 14.5 * TP, Y = 8.55 * TP; for (let i = 0; i < 80; i++) { const a = i / 80 * Math.PI * 2; g.px('#efe5cd', X + Math.cos(a) * 26, Y + Math.sin(a) * 17, 3, 2); } for (const [dx, dy, c] of [[1, 0, '#efe5cd'], [-1, 0, '#efe5cd'], [0, 1, '#efe5cd'], [0, -1, '#c94f45']]) for (let k = 0; k < 22; k++) { const w = Math.max(1, Math.round((22 - k) / 4)); if (dx) g.px(c, X + dx * k, Y - w / 2, 1, w); else g.px(c, X - w / 2, Y + dy * k * 0.66, w, 1); } }
  // shells and weed along the beach
  for (let i = 0; i < 26; i++) { const x = (2.2 + (hash2(i, 61) % 70) / 10) * TP, y = (19.4 + (hash2(i, 67) % 30) / 10) * TP; if (DOCKS_TERRAIN.code[Math.floor(y / TP)][Math.floor(x / TP)] !== 's') continue; g.px(['#fff6e2', '#f1b9a4', '#7d8f5a', '#5f7a4c'][i % 4], x, y, i % 4 > 1 ? 7 : 3, 2); }
}

/* ---------- buildings and landmarks ---------- */
// Adds a building's picture with its ground base, its shade and its lit windows.
function building(z, id, b, key, { windows, skip = 0, len = 16 } = {}) {
  const left = Math.round(b.cx - b.w / 2), top = b.bottom - b.h, img = z.add.image(left, top, key).setOrigin(0, 0).setDepth(b.bottom);
  const r = docksSolids()[id]; z.addStatic(r.x, r.y, r.w, r.h); shadow(z, b.cx, b.bottom, b.w - 14, len);
  const parts = [img]; z.occ?.add({ id: `docks-${id}`, rect: { x: left, y: top, w: b.w, h: b.h }, front: b.bottom, parts });
  if (windows) litWindows(z, id, left, top, windows, { skip });
  return { left, top, w: b.w, h: b.h, img, base: r, door: { x: b.cx, y: b.bottom - 1 } };
}
function drawBuildings(z) {
  z.office = standInZone(z, 'harbour', { left: OFFICE.left, bottom: OFFICE.bottom, id: 'docks-office' });
  const mk = art.marketTex(z), mm = metaOf(mk), m = building(z, 'market', MARKET, mk, { windows: mm.glass, len: 12 }); for (const [x, y] of mm.lamps) { pool(z, m.left + x / 2, m.top + y / 2, 0.7, 0.5, { a: 0.6 }); pool(z, m.left + x / 2, MARKET.bottom + 7, 0.95, 0.6, { a: 0.24 }); } pool(z, m.left + 44, m.top + 27, 1, 0.35, { a: 0.3 });
  const wk = art.warehouseTex(z), wm = metaOf(wk), w = building(z, 'warehouse', WAREHOUSE, wk, { windows: wm.glass, skip: 3 }); for (const [x, y] of wm.lamps) { pool(z, w.left + x / 2, w.top + y / 2, 0.4, 0.4, { a: 0.9 }); pool(z, w.left + x / 2, WAREHOUSE.bottom + 5, 1.2, 0.6, { a: 0.5 }); }
  // the lighthouse: its lamp turns, and at night two beams sweep the water
  const lk = art.lighthouseTex(z), lm = metaOf(lk), l = building(z, 'lighthouse', LIGHTHOUSE, lk, { windows: lm.glass, len: 14 }), lx = l.left + lm.lamp[0] / 2, ly = l.top + lm.lamp[1] / 2;
  pool(z, lx, ly, 1.1, 1.1, { col: 0xfff0b8, a: 1 }); pool(z, lx, LIGHTHOUSE.bottom + 4, 1.4, 0.6, { a: 0.3 });
  const beam = z.add.graphics().setDepth(NIGHT_DEPTH + 1).setBlendMode(LIT).setPosition(lx, ly); z.light = { beam, a: 0.6 };
  drawBeam(z.light);
}
function drawBeam(l) {
  const k = Math.max(0, Math.min(1, ((world.darkness || 0) - 0.25) / 0.3)); l.beam.clear(); if (!k) return;
  for (const s of [0, Math.PI]) {                         // each beam fades along its length
    const a = l.a + s, c = Math.cos(a), sn = Math.sin(a), L = 250;
    for (let i = 0; i < 12; i++) { const r0 = i / 12 * L, r1 = (i + 1) / 12 * L, f = (1 - i / 12) ** 1.6 * 0.2 * k; for (const q of [0.12, 0.06]) { const pt = (r, o) => ({ x: Math.cos(a + o) * r, y: Math.sin(a + o) * r * 0.5 }); const A = pt(r0, -q), B = pt(r1, -q), C = pt(r1, q), D = pt(r0, q); l.beam.fillStyle(0xfff0b8, f * 0.6).fillTriangle(A.x, A.y, B.x, B.y, C.x, C.y).fillTriangle(A.x, A.y, C.x, C.y, D.x, D.y); } }
    if (sn * 0.5 > 0.12) l.beam.fillStyle(0xfff0b8, 0.05 * k).fillEllipse(c * L * 0.8, sn * L * 0.4, 60, 16);
  }
}

/* ---------- the ship ---------- */
// Pennants along the line from the foremast to the bridge, one per job: lit (in its level's colour) once you've cleared it.
const PENNANT_COLS = [0xf2c14e, 0x6cc48a, 0x7fa8e8, 0xe06e5a];
const MAST = [161, 8], BRIDGE = [44, 21];
export function pennantSpots() {
  return PUZZLES.map((p, i) => { const t = (i + 0.7) / (PUZZLES.length + 0.4); return { id: p.id, level: p.level, x: Math.round(MAST[0] + (BRIDGE[0] - MAST[0]) * t), y: Math.round((MAST[1] + (BRIDGE[1] - MAST[1]) * t + 22 * t * (1 - t)) * 2) / 2 }; });
}
function drawPennants(z) {
  loadDocks();
  const g = z.pennants || (z.pennants = z.add.graphics());
  g.clear(); g.lineStyle(0.75, 0x23252f, 1).beginPath(); for (let i = 0; i <= 24; i++) { const t = i / 24, x = MAST[0] + (BRIDGE[0] - MAST[0]) * t, y = MAST[1] + (BRIDGE[1] - MAST[1]) * t + 22 * t * (1 - t); if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.strokePath();
  for (const s of pennantSpots()) {
    const lit = starsFor(s.id) >= 2, col = lit ? PENNANT_COLS[(s.level - 1) % PENNANT_COLS.length] : 0x6d7184;
    g.fillStyle(0x16171f, 1).fillTriangle(s.x - 0.5, s.y, s.x + 5.5, s.y, s.x + 2.5, s.y + 9);
    g.fillStyle(col, 1).fillTriangle(s.x + 0.5, s.y + 1, s.x + 4.5, s.y + 1, s.x + 2.5, s.y + 7);
    if (lit) g.fillStyle(0xffffff, 0.6).fillRect(s.x + 1, s.y + 1, 1.5, 1);
  }
  z.litPennants = clearedCount();
}
function drawShip(z) {
  const key = art.shipTex(z), { left, bottom, w, h } = SHIP, top = bottom - h;
  const sh = z.add.graphics().setDepth(-6); sh.fillStyle(0x0a1c38, 0.3).fillRect(left + 12, bottom - 4, w - 56, 7).fillStyle(0x0a1c38, 0.16).fillRect(left + 18, bottom + 3, w - 74, 5);
  const img = z.add.image(left, top, key).setOrigin(0, 0).setDepth(bottom);
  drawPennants(z);
  z.pennants.setPosition(left, top).setDepth(bottom + 0.5);
  // the gangway from the pier up to the deck, with a rope rail; mooring lines to the pier
  const gx = PIERS[0].x1 * T + 11, gy = 21 * T + 2, gang = z.add.graphics().setDepth(bottom + 0.6);
  gang.fillStyle(0x16171f, 1).fillPoints([{ x: gx, y: gy + 7 }, { x: gx + 21, y: gy - 6 }, { x: gx + 21, y: gy }, { x: gx, y: gy + 13 }], true); gang.fillStyle(0xb8895a, 1).fillPoints([{ x: gx + 0.5, y: gy + 7.8 }, { x: gx + 20.5, y: gy - 5 }, { x: gx + 20.5, y: gy - 0.8 }, { x: gx + 0.5, y: gy + 12 }], true);
  gang.fillStyle(0x6e4a30, 1); for (let k = 2; k < 20; k += 3) gang.fillRect(gx + k, gy + 7 - k * 0.62, 0.75, 5); gang.lineStyle(0.75, 0xe9e4d6, 1); for (const o of [0, 5]) gang.lineBetween(gx + 1, gy + o - 1, gx + 21, gy + o - 13); for (const k of [1, 11, 20]) gang.lineBetween(gx + k, gy + 5 - k * 0.62, gx + k, gy - 1 - k * 0.6);
  const lines = z.add.graphics().setDepth(bottom - 1); lines.lineStyle(1, 0x3a3226, 1); for (const [ax, ay, bx, by] of [[21.7 * T, 19.2 * T, left + 13, bottom - 31], [21.7 * T, 24.6 * T, left + 9, bottom - 27]]) { lines.beginPath(); lines.moveTo(ax, ay); for (let i = 1; i <= 8; i++) { const t = i / 8; lines.lineTo(ax + (bx - ax) * t, ay + (by - ay) * t + 10 * t * (1 - t)); } lines.strokePath(); }
  const lit = litWindows(z, 'ship', left, top, metaOf(key).glass, { skip: 4 }); const wet = pool(z, left + 40, bottom + 6, 1.6, 0.5, { a: 0.35 });
  z.ship = { img, left, top, w, h, home: left, door: { x: PIERS[0].x1 * T + 6, y: 21 * T + 4 }, sailing: false, extra: [...lit, wet], shore: [gang, lines], shadow: sh };
  z.occ?.add({ id: 'ship', rect: { x: left, y: top, w, h }, front: bottom, parts: () => [img, z.pennants] });
  if (!world.reducedMotion) z.tweens.add({ targets: [img, z.pennants, ...lit], y: '+=1', duration: 1700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
}
// Off she goes: the ship sails east out of the harbour, then a fresh one comes in to the berth.
export function sailShip(z) {
  const s = z.ship; if (!s || s.sailing) return;
  s.sailing = true;
  const parts = [s.img, z.pennants], all = [...parts, ...s.extra, s.shadow];
  if (world.reducedMotion) { s.sailing = false; return; }
  sfx('whoosh'); s.shore.forEach(o => o.setVisible(false));
  all.forEach(o => { o.sx = o.x; });
  z.tweens.add({ targets: all, x: `+=${ZW * T - s.left + 40}`, duration: 3400, ease: 'Sine.easeIn',
    onComplete: () => {
      all.forEach(o => { o.x = o.sx; }); s.img.x = s.home; z.pennants.x = s.home; parts.forEach(o => o.setAlpha(0)); s.shadow.setAlpha(0);
      z.tweens.add({ targets: [...parts, s.shadow], alpha: 1, duration: 700, delay: 500, onComplete: () => { s.sailing = false; s.shore.forEach(o => o.setVisible(true)); } });
    } });
}

/* ---------- the crane ---------- */
// The crane works: it lifts a crate off the quay, swings its jib a little and lowers the crate toward the ship's hold.
function drawCrane(z) {
  const key = art.craneTex(z), { w, h } = CRANE, left = Math.round(CRANE.x - w / 2), top = CRANE.bottom - h, m = metaOf(key), D = CRANE.bottom;
  const img = z.add.image(left, top, key).setOrigin(0, 0).setDepth(D); shadow(z, CRANE.x, CRANE.bottom - 1, w - 8, 14, 0.16);
  const px = left + m.pivot[0] / 2, py = top + m.pivot[1] / 2;
  const jib = z.add.image(px, py, art.jibTex(z)).setOrigin(1 - 5 / art.JIB.w, 0.5).setDepth(D + 0.3);
  const ropes = z.add.graphics().setDepth(D + 0.25), load = z.add.image(0, 0, art.crateTex(z)).setOrigin(0.5, 0).setDepth(D + 0.4);
  z.crane = { img, hook: load, jib, ropes, left, top, w, h, px, py, mast: [left + m.mast[0] / 2, top + m.mast[1] / 2], t: 0 };
  for (const id of ['craneL', 'craneR']) { const r = docksSolids()[id]; z.addStatic(r.x, r.y, r.w, r.h); }    // only its feet block; walk between the legs
  z.occ?.add({ id: 'crane', rect: { x: left, y: top + 30, w, h: h - 30 }, front: D, parts: () => [img, load] });
  pool(z, left + m.beacon[0] / 2, top + m.beacon[1] / 2, 0.35, 0.35, { col: 0xff6a5a, a: 1 }); pool(z, CRANE.x, CRANE.bottom - 6, 2.1, 0.9, { col: 0xffe2a8, a: 0.42 });
  moveCrane(z.crane, 0);
}
function moveCrane(c, dt) {
  c.t += dt; const k = (Math.sin(c.t * 0.28 - 1.2) + 1) / 2, e = k * k * (3 - 2 * k), a = 0.99 + 0.1 * Math.sin(c.t * 0.28 + 0.4), L = art.JIB.w / 2 - 5;
  c.jib.setRotation(a); const tx = c.px - Math.cos(a) * L, ty = c.py - Math.sin(a) * L, len = 70 + e * 168, sway = Math.sin(c.t * 1.3) * 1.6, hx = tx + sway, hy = ty + len;
  c.load = [hx, hy]; c.hook.setPosition(hx, hy).setRotation(-sway * 0.012).setDepth(hy > 17.4 * T ? SHIP.bottom + 0.8 : CRANE.bottom + 0.4); c.ropes.setDepth(hy > 17.4 * T ? SHIP.bottom + 0.7 : CRANE.bottom + 0.25);
  c.ropes.clear(); c.ropes.lineStyle(0.75, 0x23252f, 1).lineBetween(c.mast[0], c.mast[1], tx + 4, ty + 1).lineBetween(c.mast[0], c.mast[1], c.px - Math.cos(a) * L * 0.55, c.py - Math.sin(a) * L * 0.55 - 3).lineBetween(tx, ty + 1, hx, hy + 1).lineBetween(tx + 1.5, ty + 1, hx + 1, hy + 1);
}

/* ---------- the cutting yard ---------- */
// The saw in its cut and the light of the work lamp. A dock hand comes by on his rounds and saws for a while (drawLife).
function drawYard(z, p, img) {
  const left = p.x - img.displayWidth / 2, top = p.y - img.displayHeight, [sx, sy] = art.YARD_SAW, saw = z.add.image(left + sx / 2, top + sy / 2, art.sawTex(z)).setDepth(p.y + 0.1);
  z.yard = { x: p.x, y: p.y, top, img, saw, sx: saw.x, sy: saw.y, t: 0, dust: z.add.graphics().setDepth(p.y + 0.2) };
  pool(z, left + 22, top + 16.5, 0.45, 0.4, { a: 0.95 }); pool(z, left + 32, top + 34, 1.5, 0.9, { a: 0.28 }); pool(z, left + 32, p.y + 4, 1.7, 0.6, { a: 0.32 });
}
// Back and forth along the cut, with dust falling, while someone is at it.
function moveSaw(z, dt) {
  const y = z.yard, r = z.rounds?.[1]; if (!y || !r) return; const on = r.stops[r.i].saw && !r.legs.length && r.wait > 0.6;
  if (!on) { if (y.on) { y.on = false; y.dust.clear(); y.saw.setPosition(y.sx, y.sy); } return; }
  y.on = true; y.t += dt; const k = Math.round(Math.sin(y.t * 5) * 5) / 2; y.saw.setPosition(y.sx + k, y.sy - k); y.dust.clear().fillStyle(0xf0d9a4, 0.95);
  for (let i = 0; i < 6; i++) { const f = (y.t * 1.5 + i / 6) % 1; y.dust.fillRect(Math.round((y.sx - 5 + (hash2(i, 5) % 9) - 4) * 2) / 2, y.sy + 7 + f * f * 26, 1, 1); }
}

/* ---------- small things ---------- */
function drawSmallProps(z) {
  for (const p of z.props) {
    if (!art.hasSmall(p.name)) continue;
    const key = art.smallTex(z, p.name), img = put(z, key, p.x, p.y, { depth: p.y }); const b = BODIES[p.name]; if (b) z.addStatic(p.x - b[0] / 2, p.y - b[1], b[0], b[1]);
    if (['cargo', 'cargo2', 'signalmast', 'cutyard'].includes(p.name)) z.occ?.add({ id: `${p.name}@${p.x}`, kind: 'prop', rect: { x: p.x - img.displayWidth / 2, y: p.y - (p.name === 'cutyard' ? 36 : img.displayHeight), w: img.displayWidth, h: p.name === 'cutyard' ? 36 : img.displayHeight }, front: p.y, parts: p.name === 'cutyard' ? () => [img, z.yard?.saw].filter(Boolean) : [img] });
    blob(z, p.x + 4, p.y - 1, Math.max(12, img.displayWidth * 0.8), 6, 0.2);
    if (p.name === 'parksign') { z.parkSign = { x: p.x, y: p.y, door: { x: p.x, y: p.y + 1 }, top: p.y - 29 }; pool(z, p.x, p.y - 20, 0.6, 0.4, { a: 0.35 }); }
    if (p.name === 'cutyard') drawYard(z, p, img);
    if (p.name === 'signalmast') z.mast = { x: p.x, y: p.y, top: p.y - 86, door: { x: p.x + 2, y: p.y + 1 } };
  }
  for (const b of BEACH) { const key = b.name.startsWith('boat') ? art.beachBoatTex(z, b.name === 'boat_blue' ? 0 : 1) : art.smallTex(z, b.name); put(z, key, b.x, b.y, { depth: b.y }); const r = docksSolids()[b.name]; z.addStatic(r.x, r.y, r.w, r.h); blob(z, b.x + 4, b.y - 1, b.w * 1.2, 7, 0.18); }
  // the iron rail along the edge of the promenade and the lookout: straight runs, with a return down each side of a bay
  const t = DOCKS_TERRAIN, wall = (x, y) => t.kind[y]?.[x] === 'face' && t.style[y][x] === 'seawall', high = (x, y) => t.level[y]?.[x] === 2;
  for (let x = 2; x < 38; x++) for (let y = 5; y < 11; y++) {
    if (wall(x, y)) z.add.image(x * T, y * T - 24, art.railTex(z)).setOrigin(0, 0).setDepth(y * T + 1);
    if (y > 6 && high(x, y) && t.kind[y][x] === 'walk') for (const [d, X] of [[-1, x * T], [1, (x + 1) * T - 4]]) if (!high(x + d, y) && t.kind[y][x + d] !== 'stairs' && x + d > 1 && x + d < 38) z.add.image(X, y * T - 13, art.railSideTex(z)).setOrigin(0, 0).setDepth((y + 1) * T - 1);
  }
}
// The board at the foot of the stairs shows the job worth doing next; the berth sign, who the ship is loading for.
function drawBoards(z) {
  loadDocks();
  const p = z.props.find(q => q.name === 'jobboard'), next = nextPuzzle() || PUZZLES[PUZZLES.length - 1], lv = LEVELS[next.level - 1], cut = (s, n) => (s.length > n ? s.slice(0, n - 1).trim() + '.' : s);
  const k1 = art.jobBoardTex(z, `${next.id}_${starsFor(next.id)}`, { title: cut(next.company.toUpperCase(), 17), lines: [`${lv.name.toUpperCase()} JOB`, `${next.crates.length} CRATES`], stars: starsFor(next.id) });
  const k2 = art.berthSignTex(z, next.id, cut(next.company.split(' ')[0].toUpperCase(), 11), ['#d9a03a', '#4f9a62', '#4a78b8', '#c94f45'][(next.level - 1) % 4]);
  if (!z.board) {
    z.board = { img: put(z, k1, p.x, p.y), door: { x: p.x, y: p.y + 1 }, top: p.y - 43 }; z.berth = { img: put(z, k2, BERTH.x, BERTH.y, { depth: -4 }) }; pool(z, BERTH.x, BERTH.y - 9, 0.9, 0.4, { a: 0.3 });
    const [w, h] = BODIES.jobboard; z.addStatic(p.x - w / 2, p.y - h, w, h); blob(z, p.x + 4, p.y - 1, w * 1.1, 6, 0.2);
    pool(z, p.x, p.y - 30, 1.2, 0.9, { a: 0.22 }); pool(z, p.x, p.y + 1, 1, 0.4, { a: 0.3 });          // light on the board without washing out what it says
  } else { z.board.img.setTexture(k1); z.berth.img.setTexture(k2); }
  z.board.next = next;
}
// The signal mast on the lookout: one flag for each of the four levels, hoisted once every job in it is cleared; the
// part you've done fills in from the hoist.
const FLAGS = [[0xf2c14e, 0x2b4a7a], [0x6cc48a, 0xf6f1e2], [0x7fa8e8, 0xf6f1e2], [0xe06e5a, 0xf6f1e2]];
function drawFlags(z, t = 0) {
  const m = z.mast; if (!m) return; const g = m.g || (m.g = z.add.graphics().setDepth(m.y + 0.5)); g.clear();
  LEVELS.forEach((lv, i) => {
    const ps = levelPuzzles(lv.n), done = ps.filter(p => starsFor(p.id) >= 2).length / ps.length, up = done >= 1, x = m.x - 16 + (i > 1 ? 18 : 0) + (i % 2) * 0 + (i > 1 ? 1 : 0), y = m.top + 21 + (i % 2) * 14;
    for (let k = 0; k < 14; k++) { const wv = Math.round(Math.sin(t * 5 + k * 0.55 + i) * (k / 9) * 2) / 2, on = k / 14 < done; g.fillStyle(0x23252f, 1).fillRect(x + k, y + wv - 0.5, 1, 11); g.fillStyle(on ? FLAGS[i][0] : 0x8b8e9c, 1).fillRect(x + k, y + wv, 1, 10); if (on) g.fillStyle(FLAGS[i][1], 1).fillRect(x + k, y + wv + 4, 1, 2); }
    if (up) g.fillStyle(0xffffff, 0.7).fillRect(x + 1, y + 1, 3, 1);
  });
  m.flags = LEVELS.map(lv => levelPuzzles(lv.n).filter(p => starsFor(p.id) >= 2).length);
}

// The Harbor Park line across the green above the quay: rails from the north edge (the city) round one corner to
// the east edge (Harbor Park), drawn like the city's, and a tram that runs through now and then.
function drawLine(z) {
  // the tram runs from the far edge of the skirt to the far edge of the skirt (Zone.js buildSkirt draws the rails on
  // out there), so on any window it rolls in along rails out of the scenery, never out of the dark past the map
  const pts = docksLinePath(ZW, T).map(p => p.slice());
  pts[0][1] = -SKIRT.rows * T; pts[pts.length - 1][0] = (ZW + SKIRT.cols) * T;
  z.passingTram = new PassingTram(z, pts);
}

/* ---------- the water and what floats on it ---------- */
function drawWater(z) {
  const near = docksProps(), lamps = near.filter(p => p.name === 'lamp' && p.ty >= 13).map(p => { let y = p.ty; while (y < ZH - 1 && !['water', 'bridge'].includes(DOCKS_TERRAIN.kind[y][p.tx])) y++; return [p.x, y * T + 6, 0xffc87a, y - p.ty]; }).filter(l => l[3] < 5).map(l => [l[0], l[1], l[2], l[0] > SHIP.left ? 5 : 12]);          // short beside the ship: no light on its side
  z.seaFx = seaFx(z, { reflect: [...lamps, [33.2 * T, 18.6 * T, 0xffe2a8, 4], [18.4 * T, 27.2 * T, 0xff7a5c]], rects: [[0, 15, 40, 13], [40, 18, SKIRT.cols, SKIRT.rows + 10], [1, 28, 39, SKIRT.rows]], shore: z.shore });
  const bob = (o, d, dur, ang = 0) => { if (!world.reducedMotion) z.tweens.add({ targets: o, y: `+=${d}`, ...(ang ? { angle: { from: -ang, to: ang } } : {}), duration: dur, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }); return o; };
  const float = (key, x, y, opt = {}) => { blob(z, x + 1, y - 1, (opt.w || 30) * 1.02, 6, 0.28, -6); return bob(put(z, key, x, y, opt), opt.d || 1, opt.dur || 1600, opt.ang || 0); };
  // few boats, with water between them: a rowboat and a sailboat in the cove, the water taxi at the end of its own pier
  const boat = float(art.rowboatTex(z, 0), 12 * T - 4, 17.5 * T, { w: 34, dur: 2100, ang: 1.2 });
  float(art.sailboatTex(z), 18.2 * T, 24.2 * T, { w: 44, dur: 2300, ang: 1 }); const taxi = float(art.taxiTex(z), 37.3 * T, 22.9 * T, { w: 54, dur: 1900 }); litWindows(z, 'taxi', taxi.x - taxi.displayWidth / 2, taxi.y - taxi.displayHeight, metaOf(art.taxiTex(z)).glass);
  float(art.buoyTex(z), 18.4 * T, 27 * T, { w: 10, ang: 5, dur: 1300 }); pool(z, 18.4 * T, 27 * T - 19, 0.35, 0.35, { col: 0xff7a5c, a: 1 });
  // a tug crosses outside the breakwater now and then
  const tk = art.tugTex(z), tug = put(z, tk, -80, 27.7 * T, { depth: 27.7 * T }), wake = z.add.graphics().setDepth(-9.2); tug.setVisible(false);
  z.water = { boat, tug: { s: tug, wake, wait: 7, u: null, dir: 1, t: 0 } };
}
function moveTug(z, dt) {
  const u = z.water.tug, s = u.s; u.wake.clear(); if (u.u === null) { if ((u.wait -= dt) > 0) return; u.u = 0; s.setVisible(true).setFlipX(u.dir < 0); }
  u.u += dt * 21; u.t += dt; const x = u.dir > 0 ? 20 + u.u : ZW * T + 90 - u.u, out = u.dir > 0 ? x > ZW * T + 90 : x < 3 * T, y = 27.7 * T + Math.sin(u.t * 2) * 0.7; s.setPosition(x, y).setAlpha(Math.min(1, Math.max(0, (u.dir > 0 ? x - 20 : x - 3 * T) / 40)));
  for (let i = 0; i < 26; i++) { const d = 30 + i * 4.2, a = (1 - i / 26) * 0.7 * s.alpha, w = 1 + i * 0.32, xx = x - u.dir * d; if (xx < 20) continue; u.wake.fillStyle(0xeef8fc, a).fillRect(xx, y - 3 - w + Math.sin(u.t * 6 + i), 4, 1).fillRect(xx, y - 1 + w * 0.6 + Math.cos(u.t * 6 + i), 4, 1); if (i < 7) u.wake.fillStyle(0xffffff, a * 0.6).fillRect(xx, y - 2, 4, 2); }
  if (out) { u.u = null; u.wait = 26; u.dir = -u.dir; s.setVisible(false); u.wake.clear(); }
}

/* ---------- people, gulls, a cat ---------- */
function drawLife(z) {
  const carry = art.workerCrateTex(z), a = person(z, 'docks-worker-a', 'Dock hand', { seed: 12 }), b = person(z, 'docks-worker-b', 'Dock hand', { seed: 91 });
  z.rounds = [
    new Rounds(z, a, [{ x: 33.2 * T, y: 12.1 * T, wait: 2.5, face: 'up', carry: true, via: [[33.2 * T, 14.6 * T], [31 * T, 14.6 * T]] }, { x: 31 * T, y: 16.8 * T, wait: 2, face: 'down', via: [[31 * T, 14.6 * T], [33.2 * T, 14.6 * T]] }], { carryKey: carry, speed: 26 }),
    new Rounds(z, b, [{ x: 26.6 * T, y: 12.4 * T, wait: 3, face: 'up', carry: true, via: [[26.6 * T, 11.95 * T], [14.5 * T, 11.95 * T], [11.4 * T, 13 * T]] }, { x: 11.4 * T, y: 14.6 * T, wait: 3, face: 'left', via: [[11.4 * T, 13 * T], [14.5 * T, 11.95 * T], [23 * T, 12.6 * T]] }, { x: YARD.x + 25, y: YARD.y - 19, wait: 9, face: 'down', saw: true }], { carryKey: carry, speed: 23, start: 1 }),
  ];
  // someone fishing off the end of the bent pier, a fishmonger behind the stalls, two people looking out to sea
  const f = person(z, 'docks-fisher', 'Retired', { seed: 33 }); z.fisher = { s: stander(z, f, 17.35 * T, 19.75 * T, 'right'), rod: z.add.graphics().setDepth(19.75 * T + 0.5), t: 0 }; drawRod(z.fisher, 0);
  stander(z, person(z, 'docks-monger', 'Shopkeeper', { seed: 58 }), 25.2 * T, 12 * T + 2, 'down'); stander(z, person(z, 'docks-visitor', 'Visitor', { seed: 74 }), 31.3 * T, 6.9 * T, 'down'); stander(z, person(z, 'docks-taxi', 'Skipper', { seed: 17 }), 36.6 * T, 18.6 * T, 'left');
  z.gulls = new Gulls(z, [0, 1, 2, 3].map(f2 => art.gullTex(z, f2)), { perches: [[20.2 * T, 24.8 * T], [15.6 * T, 24.6 * T], [17.5 * T, 14 * T + 6], [6.3 * T, 22.6 * T], [13.3 * T, 17.4 * T]], wheel: [[26 * T, 20 * T, 70], [9 * T, 22 * T, 52], [33 * T, 24 * T, 88]] });
  const cr = z.props.find(p => p.name === 'cargo'); z.cat = { s: z.add.image(cr.x - 8, cr.y - 25, art.catTex(z, 0)).setOrigin(0.5, 1).setDepth(cr.y + 0.2), t: 0 };
}
function drawRod(f, t) {
  const x = f.s.x + 5, y = f.s.y - 13, tx = x + 19, ty = y - 13 + Math.sin(t * 1.2) * 0.7, fx = tx + 5, fy = f.s.y + 13 + Math.sin(t * 2.1) * 0.8;
  f.rod.clear(); f.rod.lineStyle(1, 0x5d3d25, 1).lineBetween(x, y, tx, ty).lineStyle(0.5, 0xe8eef2, 0.8).lineBetween(tx, ty, fx, fy); f.rod.fillStyle(0xe2614f, 1).fillRect(fx - 1, fy - 1, 2, 2).fillStyle(0xffffff, 1).fillRect(fx - 1, fy + 1, 2, 1);
}

// Residents of the working quay and the piers: they stroll, stop to talk, and fish off a pier end (world/life.js).
// They keep to the quay's own level, off the stairs, the slipway and the corridor east, and clear of everything solid.
function addAnglers(z) {
  const grid = new Grid(ZW, ZH), mask = new Uint8Array(ZW * ZH), t = DOCKS_TERRAIN;
  for (let y = 9; y < 26; y++) for (let x = 2; x < 38; x++) {
    if (!'qP'.includes(t.code[y][x])) continue;
    const px = x * T + 8, py = y * T + 12;
    if (z.colliders.some(c => Math.abs(c.x - px) < c.width / 2 + 5 && Math.abs(c.y - py + 4) < c.height / 2 + 3)) continue;
    mask[grid.idx(x, y)] = 1;
  }
  const map = { place: 'docks', props: [], lots: [{ stand: z.office.door }, z.hand, { stand: z.ship.door }], starts: [[6, 15], [21, 19], [33, 13]].map(([x, y]) => grid.idx(x, y)) };
  z.peds = new Pedestrians(z, map, grid, mask, map.starts.length);
  z.peds.spots = [[20, 25], [13, 19], [20, 22]].map(([tx, ty]) => ({ kind: 'fish', places: [{ tx, ty, x: tx * T + 8, y: ty * T + 12, dir: 'left' }] }));
  z.events.once('shutdown', () => { z.peds = null; });
}

export const DOCKS_LAYOUT = {
  exit: 'north',
  signLabel: 'TO THE CITY',
  // in from the city at the top of the path; in from Harbor Park on the east path, on the row you left the park by
  // and out of the Harbour Master's office at its door
  spawn: (z, from) => from === 'park'
    ? { x: (ZW - 2) * T + 4, y: Math.max(HARBOR_PARK.y0 * T + 6, Math.min((HARBOR_PARK.y1 + 1) * T - 2, z.fromY != null ? gateToDocksY(z.fromY) : (HARBOR_PARK.y0 + 1) * T + 10)), facing: 'left' }
    : from === 'inside' ? { x: OFFICE.cx, y: OFFICE.bottom + 14, facing: 'down' }
    : { x: 20 * T + 8, y: 2 * T + 12, facing: 'down' },
  // the second way out: off the east edge along the path, into Harbor Park on the same row
  sideExit(z) {
    const p = z.player, v = p.body.velocity, row = Math.floor((p.y - 3) / T);
    if (p.x > ZW * T - 6 && v.x > 5 && row >= HARBOR_PARK.y0 - 1 && row <= HARBOR_PARK.y1 + 1) return { to: 'park', y: docksToGateY(p.y) };
    return null;
  },
  setup(z) { loadDocks(); Object.assign(z, { pennants: null, board: null, mast: null, terrain: null, nightLights: null, nightK: -1, nightT: 0, rounds: null }); },
  // the city's zoom, like every side map (the skirt fills a big window); toward the quay the camera leans south a little
  footroom: FOOTROOM,
  lean: (z, py, vh) => docksLean(py, vh),
  tile: docksTile,
  lights: glowLights, ownWater: true,
  rails: (zw) => docksRails(zw),   // the Harbor Park line runs on through the skirt (Zone.js buildSkirt)
  props: docksProps,
  landmark(z) { drawGround(z); drawWater(z); drawLine(z); drawBuildings(z); drawShip(z); drawCrane(z); },
  guide(z) {
    drawSmallProps(z); drawBoards(z); drawFlags(z);
    const key = person(z, 'docks-marlo', 'Dock hand', { seed: 47 });
    z.hand = { s: stander(z, key, HAND.x, HAND.y, 'right'), key, line: 0, door: { x: HAND.x, y: HAND.y - 12 }, stand: { x: HAND.x, y: HAND.y + 12 } };
    const r = docksSolids().hand; z.addStatic(r.x, r.y, r.w, r.h);
    drawLife(z); addAnglers(z); nightTick(z, 9);
  },
  refresh(z) { drawPennants(z); drawBoards(z); drawFlags(z); },
  sail(z) { sailShip(z); },
  update(z, dt) {
    dt = Math.min(dt, 0.1); z.passingTram?.update(dt, z.player); nightTick(z, dt); z.peds?.update(dt, z.player);
    if (world.reducedMotion) return;
    z.seaFx?.update(dt); if (z.crane) moveCrane(z.crane, dt); moveSaw(z, dt); if (z.water?.tug) moveTug(z, dt); for (const r of z.rounds || []) r.update(dt, z.player); z.gulls?.update(dt, z.player);
    if (z.light) { z.light.a += dt * 0.5; drawBeam(z.light); }
    z.lifeT = (z.lifeT || 0) + dt; if ((z.lifeTick = (z.lifeTick || 0) - dt) <= 0) { z.lifeTick = 0.1; drawFlags(z, z.lifeT); if (z.fisher) drawRod(z.fisher, z.lifeT); if (z.cat) { const k = Math.floor(z.lifeT * 1.4) % 7 === 0 ? 1 : 0; if (k !== z.cat.k) { z.cat.k = k; z.cat.s.setTexture(art.catTex(z, k)); } } }
  },
  hint: touch => touch ? 'Decomposition Docks. Tap the Harbour Master\'s door to go in. Walk off the top for the city, or east along the quay for Harbor Park.' : 'Decomposition Docks. Walk to the Harbour Master\'s door and press E to go in. Walk off the top edge for the city, or east along the quay for Harbor Park.',
  spots: z => [
    { kind: 'office', door: z.office.door, top: z.office.top + 40 },
    { kind: 'ship', door: z.ship.door, top: z.ship.door.y - 30 },
    { kind: 'hand', door: z.hand.door },
    { kind: 'board', door: z.board.door, top: z.board.top },
    { kind: 'yard', door: { x: z.yard.x, y: z.player.y < z.yard.y - 5 ? z.yard.y - 28 : z.yard.y + 1 }, top: z.yard.top + 14 },      // from either side of it
    { kind: 'mast', door: z.mast.door, top: z.mast.top },
    { kind: 'parksign', door: z.parkSign.door, top: z.parkSign.top },
  ],
  info(z, spot) {
    const tap = world.touch;
    if (spot.kind === 'resident') return z.peds.info(spot);
    if (spot.kind === 'office') return { title: 'Harbour Master', status: docksLine(), cls: 'ok', key: tap ? 'TAP TO GO IN' : 'E TO GO IN' };
    if (spot.kind === 'ship') return { title: 'MV First Slice', status: 'Load the Ship: pick a job, sort its crates, and sail on the day.', cls: 'ok', key: tap ? 'TAP TO LOAD' : 'E TO LOAD' };
    if (spot.kind === 'board') { const n = z.board.next; return { title: `Next job: ${n.company}`, status: `${n.job}. ${LEVELS[n.level - 1].name} level. Read what they told you before you load.`, cls: 'ok', key: tap ? 'TAP FOR THE JOBS' : 'E FOR THE JOBS' }; }
    if (spot.kind === 'yard') return { title: 'The cutting yard', status: 'A crate too big to sail gets cut here. The part they need first goes aboard. The rest waits ashore.', cls: 'ok', key: tap ? 'TAP FOR THE JOBS' : 'E FOR THE JOBS' };
    if (spot.kind === 'mast') { const ps = LEVELS.map(l => { const q = levelPuzzles(l.n); return `${l.name} ${q.filter(p => starsFor(p.id) >= 2).length}/${q.length}`; }); return { title: 'Signal mast', status: `A flag for each level, filled as you clear its jobs. ${ps.join(', ')}.`, cls: 'done', key: tap ? 'TAP TO READ' : 'E TO READ' }; }
    if (spot.kind === 'hand') return { title: HAND_NAME, status: 'Has loaded more ships than anyone.', cls: 'done', key: tap ? 'TAP TO TALK' : 'E TO TALK' };
    return { title: 'Harbor Park', status: 'Ten more companies in five districts. Walk east along the path, or ride the tram from any city stop.', cls: 'done', key: tap ? 'TAP TO READ' : 'E TO READ' };
  },
  interact(z, spot) {
    if (spot.kind === 'resident') { z.peds?.talk(spot); return; }
    if (spot.kind === 'office') { z.goRoom('inside', 'outside'); return; }
    if (['ship', 'board', 'yard'].includes(spot.kind)) { sfx('click'); z.player.body.setVelocity(0, 0); z.target = null; bus.emit('hud:docks', { view: 'jobs' }); return; }
    if (spot.kind === 'hand') { z.talk(z.hand, HAND_LINES, 'docks-hand', HAND_NAME); return; }
    sfx('blip');
    if (spot.kind === 'mast') { world.hud?.toast(clearedCount() ? `Each flag is a level of jobs, filling in from the pole as you clear them. ${docksLine()}` : 'Each flag is a level of jobs. Clear a level\'s jobs with two stars or more and its flag fills in.', 4600); return; }
    world.hud?.toast('Harbor Park: ten more companies in five districts round a green, east along this path. A tram runs from its green back to the city.', 4600);
  },
};
