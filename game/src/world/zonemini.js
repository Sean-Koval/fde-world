// A side zone's small map for the HUD's top-right corner, drawn the way the World Map draws the zone: its own ground
// tiles in the season's minimap colours, trees as round crowns, its buildings and landmarks (worldgeo.js LANDMARKS),
// the tram line where it crosses (the Docks), and an arrow at each way out with where it leads (worldgeo.js exitsOf,
// the same links the World Map draws, so the two never disagree). Zone.js builds it on entering a zone; hud.js
// draws it with you and the doors on top.
import { makeCanvas, hash2 } from './util.js';
import { minimapColour, minimapFleck } from './minimap-colors.js';
import { LANDMARKS, exitsOf, regionById } from './worldgeo.js';
import { docksRails } from './docksline.js';

export const ZS = 6; // pixels a tile in the base
const T = 16;
const NAME = { city: 'CITY', park: 'HARBOR PARK', spire: 'SPIRE', yard: 'YARD', works: 'WORKS', docks: 'DOCKS' };

export function zoneMiniBase(id, ground, props, season) {
  const H = ground.length, W = ground[0].length;
  const [c, ctx] = makeCanvas(W * ZS, H * ZS);
  const px = (x, y, col, w = ZS, h = ZS) => { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); };
  const tree = (X, Y, h) => {
    const dark = season === 'winter' ? '#2b4f33' : '#2a5330', mid = season === 'fall' && h % 4 === 0 ? '#b9782f' : '#3d7340';
    px(X + 1, Y + 1, dark, ZS - 2, ZS - 1); px(X, Y + 2, dark, ZS, ZS - 3);
    px(X + 2, Y + 2, mid, 2, 2); px(X + 2, Y + 2, season === 'winter' ? '#f4f6fa' : '#5c9a4e', 1, 1);
  };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const n = ground[y][x], X = x * ZS, Y = y * ZS;
    px(X, Y, minimapColour(n === 'grass_dark' ? 'grass' : n, season));
    const f = minimapFleck(n, season, x, y); if (f) px(X + (x + y) % 4, Y + (x * 3 + y) % 4, f, 1, 1);
    if (n === 'grass_dark' && hash2(x + 3, y + 7) % 3 !== 0) tree(X, Y, hash2(x, y)); // the edge: woods, as on the World Map
  }
  if (id === 'docks') for (const [x, y] of docksRails(W)) { px(x * ZS, y * ZS, '#8a857f'); px(x * ZS + 1, y * ZS, '#5f5b66', 1, ZS); px(x * ZS + ZS - 2, y * ZS, '#5f5b66', 1, ZS); }
  for (const p of props || []) {
    if (!/^tree|^bush/.test(p.name)) continue;
    const tx = Math.floor(p.x / T), ty = Math.floor((p.y - 4) / T);
    if (tx >= 0 && ty >= 0 && tx < W && ty < H) tree(tx * ZS, ty * ZS, hash2(tx, ty));
  }
  for (const [x, y, w, h, col, roof] of LANDMARKS[id] || []) {
    const X = Math.round(x * ZS), Y = Math.round(y * ZS), Wd = Math.max(2, Math.round(w * ZS)), Hd = Math.max(2, Math.round(h * ZS));
    px(X - 1, Y - 1, '#0b0c14', Wd + 2, Hd + 2); px(X, Y, col, Wd, Hd);
    if (roof) px(X, Y, roof, Wd, Math.max(1, Math.round(Hd / 4)));
    if (season === 'winter') px(X, Y, '#fbf7ef', Wd, 1);
  }
  return c;
}
// The ways out, labelled with where they go, for hud.initZoneMap.
export function zoneMiniExits(id) {
  return exitsOf(id).map(e => ({ x: e.x, y: e.y, edge: e.edge, tram: e.by === 'tram', label: e.by === 'tram' ? 'TRAM' : NAME[e.to] }));
}
export const zoneMiniTitle = id => (regionById(id)?.name || '').toUpperCase();
