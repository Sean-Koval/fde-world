// PLACEHOLDER ART (world owner). Procedural stand-ins that use the same names and JSON shapes as the art
// contract in docs/ARCHITECTURE.md, so the game runs before (or without) the art owner's atlases.
// Everything here is drawn in code; real art from game/src/assets/** replaces it frame by frame.
import { makeCanvas, mulberry32, shade, hash2 } from './util.js';

const P = {
  grass: '#5d9e4b', grassL: '#74b35a', grassD: '#467d3b', grassDD: '#386a33',
  path: '#c9a66b', pathD: '#b08f5a', side: '#bdbbc6', sideSeam: '#a2a0ad', sideL: '#d2d0da', sideEdge: '#8f8d9b',
  road: '#41434f', roadS: '#4b4e5c', roadD: '#383a46', yellow: '#e8c45a', white: '#ecebf2', curb: '#9a98a6', curbL: '#d6d4de',
  plaza: '#dcc9a4', plazaS: '#c7b18b', plazaT: '#a88e66', water: '#3d7cc2', waterL: '#80b8ea', waterD: '#2c5d97',
  hedge: '#3d7a3a', hedgeL: '#58994b', hedgeD: '#295427', wood: '#8a5a3a', woodL: '#a87148', woodD: '#5f3c26',
  ink: '#1d1a24', glass: '#8fc4dc', glassD: '#5d93b2', lit: '#ffd77a', litD: '#f0b24a',
};
const r = (ctx, x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
const px = (ctx, x, y, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, 1, 1); };

// ---------------------------------------------------------------- tiles
const TILE_NAMES = ['grass', 'grass_flowers', 'grass_dark', 'path', 'sidewalk', 'sidewalk_edge_n', 'sidewalk_edge_s',
  'sidewalk_edge_e', 'sidewalk_edge_w', 'sidewalk_corner_ne', 'sidewalk_corner_nw', 'sidewalk_corner_se',
  'sidewalk_corner_sw', 'road', 'road_line_h', 'road_line_v', 'crosswalk_h', 'crosswalk_v', 'road_curb_n', 'road_curb_s',
  'road_curb_e', 'road_curb_w', 'plaza', 'plaza_trim', 'water', 'hedge', 'fence_h', 'fence_v', 'floor_wood',
  'floor_carpet_a', 'floor_carpet_b', 'floor_tile', 'wall_face', 'wall_top', 'wall_window', 'rug'];
const VARIANTS = { grass: 3, grass_flowers: 2, road: 2, sidewalk: 2, plaza: 2, water: 1 };

function speckle(ctx, seed, base, cols, n) {
  r(ctx, 0, 0, 16, 16, base);
  const rnd = mulberry32(seed);
  for (let i = 0; i < n; i++) px(ctx, (rnd() * 16) | 0, (rnd() * 16) | 0, cols[(rnd() * cols.length) | 0]);
}
function drawTile(ctx, name, v) {
  const seed = 99 + v * 31 + name.length * 7;
  switch (name) {
    case 'grass': {
      speckle(ctx, seed, P.grass, [P.grassL, P.grassD], 14);
      const rnd = mulberry32(seed + 5);
      for (let i = 0; i < 3; i++) { const x = (rnd() * 14) | 0, y = 2 + ((rnd() * 12) | 0); px(ctx, x, y, P.grassD); px(ctx, x + 1, y - 1, P.grassL); px(ctx, x + 2, y, P.grassD); }
      break;
    }
    case 'grass_flowers': {
      drawTile(ctx, 'grass', v + 1);
      const rnd = mulberry32(seed + 11); const fc = ['#f2d15c', '#ee8fa0', '#f4f1e8', '#b49ae8'];
      for (let i = 0; i < 4; i++) { const x = 1 + ((rnd() * 13) | 0), y = 1 + ((rnd() * 13) | 0); const c = fc[(rnd() * 4) | 0]; px(ctx, x, y, c); px(ctx, x + 1, y, c); px(ctx, x, y + 1, c); px(ctx, x + 1, y + 1, shade(c, -0.25)); }
      break;
    }
    case 'grass_dark': speckle(ctx, seed, P.grassD, [P.grassDD, P.grass], 16); break;
    case 'path': speckle(ctx, seed, P.path, [P.pathD, shade(P.path, 0.15)], 18); break;
    case 'sidewalk': case 'sidewalk_edge_n': case 'sidewalk_edge_s': case 'sidewalk_edge_e': case 'sidewalk_edge_w':
    case 'sidewalk_corner_ne': case 'sidewalk_corner_nw': case 'sidewalk_corner_se': case 'sidewalk_corner_sw': {
      r(ctx, 0, 0, 16, 16, P.side);
      r(ctx, 0, 0, 16, 1, P.sideL); r(ctx, 0, 8, 16, 1, P.sideL);
      r(ctx, 0, 7, 16, 1, P.sideSeam); r(ctx, 0, 15, 16, 1, P.sideSeam);
      r(ctx, v ? 4 : 11, 0, 1, 7, P.sideSeam); r(ctx, v ? 12 : 3, 8, 1, 7, P.sideSeam);
      if (v) { px(ctx, 6, 3, P.sideSeam); px(ctx, 13, 11, P.sideSeam); }
      const e = name.split('_').pop();
      const edges = name.includes('corner') ? e.split('') : (name.includes('edge') ? [e] : []);
      for (const d of edges) {
        if (d === 'n') { r(ctx, 0, 0, 16, 2, P.sideEdge); r(ctx, 0, 2, 16, 1, P.sideL); }
        if (d === 's') { r(ctx, 0, 14, 16, 2, P.sideEdge); }
        if (d === 'w') { r(ctx, 0, 0, 2, 16, P.sideEdge); }
        if (d === 'e') { r(ctx, 14, 0, 2, 16, P.sideEdge); }
      }
      break;
    }
    case 'road': speckle(ctx, seed, P.road, [P.roadS, P.roadD], 10); break;
    case 'road_line_h': drawTile(ctx, 'road', 0); r(ctx, 1, 7, 6, 2, P.yellow); r(ctx, 9, 7, 6, 2, P.yellow); break;
    case 'road_line_v': drawTile(ctx, 'road', 1); r(ctx, 7, 1, 2, 6, P.yellow); r(ctx, 7, 9, 2, 6, P.yellow); break;
    case 'crosswalk_h': drawTile(ctx, 'road', 0); for (let x = 1; x < 16; x += 4) r(ctx, x, 0, 2, 16, P.white); break;
    case 'crosswalk_v': drawTile(ctx, 'road', 1); for (let y = 1; y < 16; y += 4) r(ctx, 0, y, 16, 2, P.white); break;
    case 'road_curb_n': drawTile(ctx, 'road', 0); r(ctx, 0, 0, 16, 2, P.curb); r(ctx, 0, 0, 16, 1, P.curbL); r(ctx, 0, 2, 16, 1, P.roadD); break;
    case 'road_curb_s': drawTile(ctx, 'road', 1); r(ctx, 0, 14, 16, 2, P.curb); r(ctx, 0, 14, 16, 1, P.curbL); break;
    case 'road_curb_w': drawTile(ctx, 'road', 0); r(ctx, 0, 0, 2, 16, P.curb); r(ctx, 0, 0, 1, 16, P.curbL); r(ctx, 2, 0, 1, 16, P.roadD); break;
    case 'road_curb_e': drawTile(ctx, 'road', 1); r(ctx, 14, 0, 2, 16, P.curb); r(ctx, 15, 0, 1, 16, P.curbL); r(ctx, 13, 0, 1, 16, P.roadD); break;
    case 'plaza': {
      r(ctx, 0, 0, 16, 16, P.plaza);
      r(ctx, 0, 0, 8, 8, shade(P.plaza, v ? 0.06 : -0.03)); r(ctx, 8, 8, 8, 8, shade(P.plaza, v ? 0.06 : -0.03));
      r(ctx, 0, 15, 16, 1, P.plazaS); r(ctx, 15, 0, 1, 16, P.plazaS); r(ctx, 0, 7, 16, 1, P.plazaS); r(ctx, 7, 0, 1, 16, P.plazaS);
      break;
    }
    case 'plaza_trim': r(ctx, 0, 0, 16, 16, P.plazaT); r(ctx, 0, 0, 16, 1, shade(P.plazaT, 0.2)); for (let x = 0; x < 16; x += 4) r(ctx, x, 7, 1, 2, shade(P.plazaT, -0.25)); r(ctx, 0, 15, 16, 1, shade(P.plazaT, -0.3)); break;
    case 'water': {
      r(ctx, 0, 0, 16, 16, P.water);
      r(ctx, 2, 4, 4, 1, P.waterL); r(ctx, 9, 10, 5, 1, P.waterL); r(ctx, 11, 3, 2, 1, P.waterL); r(ctx, 4, 13, 3, 1, P.waterD);
      break;
    }
    case 'hedge': {
      r(ctx, 0, 0, 16, 16, P.hedge);
      const rnd = mulberry32(7);
      for (let i = 0; i < 18; i++) { const x = (rnd() * 15) | 0, y = (rnd() * 12) | 0; px(ctx, x, y, P.hedgeL); px(ctx, x + 1, y + 1, P.hedgeD); }
      r(ctx, 0, 13, 16, 3, P.hedgeD); r(ctx, 0, 0, 16, 1, P.hedgeL);
      break;
    }
    case 'fence_h': drawTile(ctx, 'grass', 0); r(ctx, 0, 6, 16, 2, P.woodL); r(ctx, 0, 10, 16, 2, P.wood); r(ctx, 2, 3, 2, 11, P.woodD); r(ctx, 11, 3, 2, 11, P.woodD); break;
    case 'fence_v': drawTile(ctx, 'grass', 1); r(ctx, 6, 0, 2, 16, P.woodL); r(ctx, 9, 0, 2, 16, P.wood); r(ctx, 5, 3, 7, 2, P.woodD); r(ctx, 5, 11, 7, 2, P.woodD); break;
    case 'floor_wood': {
      r(ctx, 0, 0, 16, 16, '#b27c4d');
      for (let y = 0; y < 16; y += 4) { r(ctx, 0, y + 3, 16, 1, '#8e5f39'); r(ctx, (y * 5) % 16, y, 1, 3, '#8e5f39'); }
      r(ctx, 0, 0, 16, 1, '#c48d5c');
      break;
    }
    case 'floor_carpet_a': speckle(ctx, 3, '#56649f', ['#4d5a90', '#606ead'], 22); break;
    case 'floor_carpet_b': speckle(ctx, 4, '#7d4d5c', ['#704452', '#895667'], 22); break;
    case 'floor_tile': r(ctx, 0, 0, 16, 16, '#d6dbe2'); r(ctx, 0, 15, 16, 1, '#b7bdc8'); r(ctx, 15, 0, 1, 16, '#b7bdc8'); r(ctx, 0, 7, 16, 1, '#c6ccd6'); r(ctx, 7, 0, 1, 16, '#c6ccd6'); break;
    case 'wall_face': r(ctx, 0, 0, 16, 16, '#e3d8c2'); r(ctx, 0, 13, 16, 3, '#a48e6e'); r(ctx, 0, 12, 16, 1, '#c9b99c'); r(ctx, 0, 0, 16, 1, '#d1c5ad'); break;
    case 'wall_top': r(ctx, 0, 0, 16, 16, '#5d4d42'); r(ctx, 0, 14, 16, 2, '#4a3c33'); r(ctx, 0, 0, 16, 1, '#6e5d50'); break;
    case 'wall_window': {
      drawTile(ctx, 'wall_face', 0);
      r(ctx, 2, 1, 12, 10, '#f2eee4'); r(ctx, 3, 2, 10, 8, '#9fd0ea'); r(ctx, 3, 6, 10, 4, '#86bcdc');
      r(ctx, 7, 2, 2, 8, '#f2eee4'); px(ctx, 4, 3, '#dff1fb'); px(ctx, 5, 3, '#dff1fb'); px(ctx, 4, 4, '#dff1fb');
      break;
    }
    case 'rug': {
      r(ctx, 0, 0, 16, 16, '#b4553f'); r(ctx, 2, 2, 12, 12, '#c9714f'); r(ctx, 5, 5, 6, 6, '#e3b36a'); r(ctx, 7, 7, 2, 2, '#b4553f');
      break;
    }
    default: r(ctx, 0, 0, 16, 16, '#ff00ff');
  }
}
export function placeholderTiles() {
  const list = [];
  for (const n of TILE_NAMES) for (let v = 0; v < (VARIANTS[n] || 1); v++) list.push([n, v]);
  const cols = 8, rows = Math.ceil(list.length / cols);
  const [c, ctx] = makeCanvas(cols * 16, rows * 16);
  const tiles = {};
  list.forEach(([n, v], i) => {
    ctx.save(); ctx.translate((i % cols) * 16, ((i / cols) | 0) * 16);
    ctx.beginPath(); ctx.rect(0, 0, 16, 16); ctx.clip();
    drawTile(ctx, n, v); ctx.restore();
    if (VARIANTS[n] > 1) (tiles[n] = tiles[n] || []).push(i); else tiles[n] = i;
  });
  return { canvas: c, json: { tileSize: 16, columns: cols, tiles, placeholder: true } };
}

// ---------------------------------------------------------------- atlas packing
function pack(items, width = 256) {
  // items: [{name, w, h, draw(ctx), anchor, collide, anim}]
  let x = 0, y = 0, rowH = 0;
  for (const it of items) {
    if (x + it.w > width) { x = 0; y += rowH + 1; rowH = 0; }
    it.x = x; it.y = y; x += it.w + 1; rowH = Math.max(rowH, it.h);
  }
  const H = y + rowH;
  const [c, ctx] = makeCanvas(width, H);
  const frames = {};
  for (const it of items) {
    ctx.save(); ctx.translate(it.x, it.y); ctx.beginPath(); ctx.rect(0, 0, it.w, it.h); ctx.clip();
    it.draw(ctx, it.w, it.h); ctx.restore();
    const { name, draw, ...meta } = it;
    frames[name] = meta;
  }
  return { canvas: c, frames };
}
function outline(ctx, w, h, color = P.ink) {
  const img = ctx.getImageData(0, 0, w, h); const d = img.data;
  const out = new Uint8ClampedArray(d);
  const [cr, cg, cb] = [parseInt(color.slice(1, 3), 16), parseInt(color.slice(3, 5), 16), parseInt(color.slice(5, 7), 16)];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4; if (d[i + 3] > 0) continue;
    const n = (xx, yy) => xx >= 0 && yy >= 0 && xx < w && yy < h && d[(yy * w + xx) * 4 + 3] > 0;
    if (n(x - 1, y) || n(x + 1, y) || n(x, y - 1) || n(x, y + 1)) { out[i] = cr; out[i + 1] = cg; out[i + 2] = cb; out[i + 3] = 255; }
  }
  ctx.putImageData(new ImageData(out, w, h), 0, 0);
}
const ell = (ctx, cx, cy, rx, ry, c) => {
  ctx.fillStyle = c;
  for (let y = -ry; y <= ry; y++) { const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + 0.01)))); ctx.fillRect(cx - half, cy + y, half * 2 + 1, 1); }
};
const shadow = (ctx, cx, cy, rx, ry) => { ctx.globalAlpha = 0.28; ell(ctx, cx, cy, rx, ry, '#141020'); ctx.globalAlpha = 1; };

// ---------------------------------------------------------------- props
function carDraw(body, dir) {
  return (ctx, w, h) => {
    shadow(ctx, w / 2, h - 3, w / 2 - 2, 2);
    const d = shade(body, -0.3), l = shade(body, 0.3);
    if (dir === 'h') {
      r(ctx, 1, 4, w - 2, h - 7, body); r(ctx, 1, h - 5, w - 2, 2, d); r(ctx, 2, 3, w - 4, 1, l);
      r(ctx, 9, 5, 14, h - 11, shade(body, 0.12)); r(ctx, 10, 5, 4, h - 11, P.glassD); r(ctx, 19, 5, 4, h - 11, P.glass);
      r(ctx, 3, h - 3, 6, 3, P.ink); r(ctx, w - 9, h - 3, 6, 3, P.ink);
      r(ctx, w - 2, 6, 1, 3, P.lit); r(ctx, 1, 6, 1, 3, '#d8434a');
      outline(ctx, w, h);
    } else {
      r(ctx, 3, 2, w - 6, h - 5, body); r(ctx, 3, h - 6, w - 6, 3, d); r(ctx, 4, 2, w - 8, 1, l);
      r(ctx, 5, 7, w - 10, 5, P.glass); r(ctx, 5, 18, w - 10, 4, P.glassD); r(ctx, 5, 12, w - 10, 6, shade(body, 0.12));
      r(ctx, 1, 5, 2, 5, P.ink); r(ctx, w - 3, 5, 2, 5, P.ink); r(ctx, 1, h - 11, 2, 5, P.ink); r(ctx, w - 3, h - 11, 2, 5, P.ink);
      r(ctx, 5, 2, 2, 1, P.lit); r(ctx, w - 7, 2, 2, 1, P.lit);
      outline(ctx, w, h);
    }
  };
}
function fountainDraw(f) {
  return (ctx, w, h) => {
    shadow(ctx, 24, 36, 22, 4);
    ell(ctx, 24, 27, 22, 10, '#a69780'); ell(ctx, 24, 26, 21, 9, '#cdbf9f'); ell(ctx, 24, 27, 18, 7, P.waterD); ell(ctx, 24, 26, 17, 6, P.water);
    r(ctx, 21, 12, 6, 14, '#bfb194'); r(ctx, 21, 12, 2, 14, '#d9ccb0'); ell(ctx, 24, 13, 7, 3, '#cdbf9f'); ell(ctx, 24, 13, 5, 2, P.water);
    const rnd = mulberry32(5 + f * 17);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + f * 0.6; const x = 24 + Math.cos(a) * 12, y = 26 + Math.sin(a) * 4; px(ctx, x | 0, y | 0, P.waterL); px(ctx, (x | 0) + 1, y | 0, '#e3f2ff'); }
    // jet
    const jh = [9, 11, 10][f];
    r(ctx, 23, 13 - jh, 2, jh, '#cfe8ff'); px(ctx, 22, 13 - jh + (f % 2), '#e9f6ff'); px(ctx, 25, 14 - jh + ((f + 1) % 2), '#e9f6ff');
    for (let i = 0; i < 5; i++) px(ctx, 18 + ((rnd() * 12) | 0), 4 + ((rnd() * 8) | 0), '#cfe8ff');
    outline(ctx, w, h);
  };
}
function personBlob(ctx, x, c) { r(ctx, x, 0, 4, 4, c); }
export function placeholderProps() {
  const items = [];
  const add = (name, w, h, draw, collide = null, anim = null, anchor = [0.5, 1]) => items.push({ name, w, h, draw, anchor, collide, anim });
  add('tree_round', 32, 42, (ctx, w, h) => {
    shadow(ctx, 16, 38, 12, 3);
    r(ctx, 14, 26, 4, 14, '#6b4a32'); r(ctx, 14, 26, 1, 14, '#8a6243');
    ell(ctx, 16, 18, 13, 12, '#3f7d3a'); ell(ctx, 13, 15, 9, 8, '#4f9446'); ell(ctx, 11, 12, 5, 4, '#68ad57'); ell(ctx, 20, 22, 7, 5, '#356c33');
    outline(ctx, w, h);
  }, { x: 12, y: 34, w: 8, h: 6 });
  add('tree_pine', 24, 44, (ctx, w, h) => {
    shadow(ctx, 12, 40, 9, 3); r(ctx, 11, 34, 3, 8, '#6b4a32');
    for (let i = 0; i < 4; i++) { const y = 4 + i * 8, hw = 3 + i * 2.5; for (let k = 0; k < 10; k++) { const ww = Math.round(hw * (k / 10)); r(ctx, 12 - ww, y + k, ww * 2 + 1, 1, k < 3 ? '#4a8a4a' : '#2f6338'); } }
    r(ctx, 11, 2, 2, 3, '#4a8a4a');
    outline(ctx, w, h);
  }, { x: 9, y: 36, w: 6, h: 6 });
  add('bush', 18, 15, (ctx, w, h) => { shadow(ctx, 9, 12, 8, 2); ell(ctx, 9, 8, 8, 6, '#3f7d3a'); ell(ctx, 7, 6, 5, 3, '#58994b'); px(ctx, 5, 5, '#7cbf62'); outline(ctx, w, h); }, { x: 2, y: 6, w: 14, h: 8 });
  add('flower_bed', 32, 16, (ctx, w, h) => {
    r(ctx, 1, 3, 30, 12, '#7a5236'); r(ctx, 2, 4, 28, 9, '#5a3c2a'); const fc = ['#f2d15c', '#ee8fa0', '#f4f1e8', '#b49ae8', '#e8664f'];
    const rnd = mulberry32(3); for (let i = 0; i < 16; i++) { const x = 3 + ((rnd() * 25) | 0), y = 4 + ((rnd() * 7) | 0); px(ctx, x, y + 1, '#4f9446'); px(ctx, x, y, fc[(rnd() * 5) | 0]); }
    outline(ctx, w, h);
  }, { x: 1, y: 4, w: 30, h: 11 });
  const lamp = (lit) => (ctx, w, h) => {
    shadow(ctx, 5, h - 2, 4, 1); r(ctx, 4, 6, 2, h - 8, '#3b3d4c'); r(ctx, 3, h - 4, 4, 3, '#2c2d38'); r(ctx, 1, 1, 8, 6, '#3b3d4c');
    r(ctx, 2, 3, 6, 3, lit ? P.lit : '#c9c4a8'); if (lit) r(ctx, 3, 4, 4, 1, '#fff2c4'); r(ctx, 3, 0, 4, 1, '#3b3d4c');
    outline(ctx, w, h);
  };
  add('lamp', 10, 34, lamp(false), { x: 3, y: 30, w: 4, h: 4 });
  add('lamp_lit', 10, 34, lamp(true), { x: 3, y: 30, w: 4, h: 4 });
  add('bench', 26, 16, (ctx, w, h) => {
    shadow(ctx, 13, 14, 12, 2); r(ctx, 1, 2, 24, 3, P.woodL); r(ctx, 1, 6, 24, 3, P.woodL); r(ctx, 1, 5, 24, 1, P.woodD); r(ctx, 1, 9, 24, 1, P.woodD);
    r(ctx, 3, 10, 2, 4, '#3b3d4c'); r(ctx, 21, 10, 2, 4, '#3b3d4c'); outline(ctx, w, h);
  }, { x: 1, y: 7, w: 24, h: 7 });
  add('bin', 11, 15, (ctx, w, h) => { shadow(ctx, 5, 13, 5, 1); r(ctx, 1, 3, 9, 10, '#4f6d5b'); r(ctx, 1, 3, 9, 1, '#6c8f79'); r(ctx, 0, 1, 11, 2, '#3c5546'); r(ctx, 3, 5, 1, 6, '#3c5546'); r(ctx, 7, 5, 1, 6, '#3c5546'); outline(ctx, w, h); }, { x: 1, y: 9, w: 9, h: 5 });
  add('hydrant', 10, 13, (ctx, w, h) => { shadow(ctx, 5, 11, 4, 1); r(ctx, 3, 2, 4, 9, '#d24a43'); r(ctx, 1, 5, 8, 2, '#b13a35'); r(ctx, 3, 1, 4, 1, '#e8746b'); r(ctx, 4, 3, 1, 6, '#e8746b'); outline(ctx, w, h); }, { x: 2, y: 8, w: 6, h: 4 });
  add('mailbox', 12, 18, (ctx, w, h) => { shadow(ctx, 6, 16, 5, 1); r(ctx, 1, 2, 10, 10, '#3a5fa8'); r(ctx, 1, 2, 10, 2, '#5b81c8'); r(ctx, 3, 5, 6, 1, P.ink); r(ctx, 3, 12, 2, 4, '#2b3e6b'); r(ctx, 7, 12, 2, 4, '#2b3e6b'); outline(ctx, w, h); }, { x: 1, y: 11, w: 10, h: 6 });
  add('bus_stop', 42, 34, (ctx, w, h) => {
    shadow(ctx, 21, 31, 20, 2); r(ctx, 2, 2, 38, 4, '#2f6f8f'); r(ctx, 2, 2, 38, 1, '#5aa6c8'); r(ctx, 3, 6, 2, 26, '#3b3d4c'); r(ctx, 37, 6, 2, 26, '#3b3d4c');
    ctx.globalAlpha = 0.55; r(ctx, 5, 7, 32, 18, P.glass); ctx.globalAlpha = 1; r(ctx, 8, 22, 26, 3, P.woodL); r(ctx, 8, 25, 26, 1, P.woodD);
    r(ctx, 30, 8, 6, 8, '#f2c14e'); r(ctx, 31, 10, 4, 1, P.ink); r(ctx, 31, 12, 3, 1, P.ink);
    outline(ctx, w, h);
  }, { x: 3, y: 26, w: 36, h: 6 });
  for (let f = 0; f < 3; f++) add('fountain_' + f, 48, 40, fountainDraw(f), { x: 3, y: 18, w: 42, h: 19 });
  add('fountain', 48, 40, fountainDraw(0), { x: 3, y: 18, w: 42, h: 19 }, ['fountain_0', 'fountain_1', 'fountain_2']);
  for (const [cn, col] of [['red', '#c8443f'], ['blue', '#3f6fc8'], ['white', '#dcdce6']]) {
    add(`car_${cn}_h`, 32, 20, carDraw(col, 'h'), { x: 1, y: 6, w: 30, h: 12 }, null, [0.5, 0.75]);
    add(`car_${cn}_v`, 20, 32, carDraw(col, 'v'), { x: 2, y: 4, w: 16, h: 26 }, null, [0.5, 0.85]);
  }
  add('desk', 32, 22, (ctx, w, h) => { shadow(ctx, 16, 20, 15, 2); r(ctx, 1, 4, 30, 8, '#b5895e'); r(ctx, 1, 4, 30, 1, '#d1a77a'); r(ctx, 1, 12, 30, 7, '#8a6442'); r(ctx, 3, 13, 10, 5, '#7a5638'); r(ctx, 4, 15, 8, 1, '#c9a070'); outline(ctx, w, h); }, { x: 1, y: 8, w: 30, h: 12 });
  add('desk_computer', 32, 28, (ctx, w, h) => {
    shadow(ctx, 16, 26, 15, 2); r(ctx, 1, 10, 30, 8, '#b5895e'); r(ctx, 1, 10, 30, 1, '#d1a77a'); r(ctx, 1, 18, 30, 7, '#8a6442'); r(ctx, 3, 19, 10, 5, '#7a5638');
    r(ctx, 11, 1, 12, 9, '#2c2d38'); r(ctx, 12, 2, 10, 6, '#5fc4d8'); r(ctx, 13, 3, 5, 1, '#d8f6ff'); r(ctx, 13, 5, 7, 1, '#9ee3f0'); r(ctx, 16, 10, 2, 1, '#2c2d38');
    r(ctx, 5, 12, 6, 2, '#e8e6ef'); r(ctx, 24, 11, 3, 3, '#f4f1e8'); outline(ctx, w, h);
  }, { x: 1, y: 14, w: 30, h: 12 });
  add('chair', 12, 15, (ctx, w, h) => { r(ctx, 2, 1, 8, 7, '#3e4a6e'); r(ctx, 2, 8, 8, 3, '#2f3854'); r(ctx, 5, 11, 2, 3, '#2c2d38'); r(ctx, 2, 13, 8, 1, '#2c2d38'); outline(ctx, w, h); }, null);
  add('plant_pot', 14, 22, (ctx, w, h) => { shadow(ctx, 7, 20, 5, 1); r(ctx, 3, 13, 8, 7, '#c0623f'); r(ctx, 3, 13, 8, 1, '#d98a63'); ell(ctx, 7, 8, 6, 6, '#3f7d3a'); ell(ctx, 5, 6, 3, 3, '#58994b'); px(ctx, 9, 3, '#58994b'); outline(ctx, w, h); }, { x: 3, y: 16, w: 8, h: 5 });
  add('whiteboard', 40, 28, (ctx, w, h) => {
    r(ctx, 1, 1, 38, 22, '#c9ccd6'); r(ctx, 2, 2, 36, 20, '#f6f7fb'); r(ctx, 5, 5, 12, 1, '#4f7fd8'); r(ctx, 5, 8, 18, 1, '#4f7fd8'); r(ctx, 5, 11, 9, 1, '#d8574f');
    r(ctx, 24, 5, 10, 7, '#e3e6ee'); r(ctx, 25, 6, 3, 2, '#6cc489'); r(ctx, 29, 9, 3, 2, '#f2c14e'); r(ctx, 26, 8, 4, 1, '#888'); r(ctx, 5, 15, 26, 1, '#9aa'); r(ctx, 1, 23, 38, 2, '#9fa3b2'); r(ctx, 6, 25, 2, 3, '#7a7e8c'); r(ctx, 32, 25, 2, 3, '#7a7e8c');
    outline(ctx, w, h);
  }, null);
  add('bookshelf', 26, 34, (ctx, w, h) => {
    r(ctx, 1, 1, 24, 32, '#7a5236'); r(ctx, 3, 3, 20, 28, '#4f3524');
    const bc = ['#c8443f', '#3f6fc8', '#f2c14e', '#6cc489', '#b49ae8', '#e8e6ef']; const rnd = mulberry32(9);
    for (let s = 0; s < 4; s++) { const y = 3 + s * 7; r(ctx, 3, y + 6, 20, 1, '#7a5236'); let x = 4; while (x < 22) { const bw = 1 + ((rnd() * 2) | 0); r(ctx, x, y + 1 + ((rnd() * 2) | 0), bw, 5, bc[(rnd() * 6) | 0]); x += bw + 1; } }
    outline(ctx, w, h);
  }, { x: 1, y: 26, w: 24, h: 8 });
  add('water_cooler', 12, 28, (ctx, w, h) => { shadow(ctx, 6, 26, 5, 1); r(ctx, 2, 12, 8, 14, '#e3e6ee'); r(ctx, 2, 12, 2, 14, '#ffffff'); r(ctx, 3, 2, 6, 10, '#8fc4ec'); r(ctx, 4, 3, 1, 7, '#cfe8ff'); r(ctx, 4, 16, 2, 2, '#4f7fd8'); r(ctx, 7, 16, 2, 2, '#d8574f'); outline(ctx, w, h); }, { x: 2, y: 20, w: 8, h: 6 });
  add('meeting_table', 50, 26, (ctx, w, h) => { shadow(ctx, 25, 23, 24, 2); r(ctx, 1, 3, 48, 14, '#9a6a44'); r(ctx, 1, 3, 48, 1, '#bf8b5d'); r(ctx, 1, 17, 48, 4, '#6e4a30'); r(ctx, 4, 21, 3, 4, '#5a3c26'); r(ctx, 43, 21, 3, 4, '#5a3c26'); r(ctx, 10, 7, 6, 4, '#f4f1e8'); r(ctx, 30, 8, 8, 5, '#f4f1e8'); outline(ctx, w, h); }, { x: 1, y: 6, w: 48, h: 16 });
  add('sofa', 38, 20, (ctx, w, h) => { shadow(ctx, 19, 18, 18, 2); r(ctx, 1, 2, 36, 8, '#5a7d9a'); r(ctx, 1, 10, 36, 6, '#4a6a85'); r(ctx, 1, 6, 5, 10, '#3e5a73'); r(ctx, 32, 6, 5, 10, '#3e5a73'); r(ctx, 7, 9, 11, 1, '#6d93b2'); r(ctx, 20, 9, 11, 1, '#6d93b2'); outline(ctx, w, h); }, { x: 1, y: 8, w: 36, h: 9 });
  add('sign_plate', 48, 12, (ctx, w, h) => { r(ctx, 0, 0, w, h, '#2b2c3e'); r(ctx, 1, 1, w - 2, h - 2, '#3d3f5a'); r(ctx, 1, 1, w - 2, 1, '#57597a'); }, null, [0.5, 0.5]);
  add('door_mat', 20, 6, (ctx, w, h) => { r(ctx, 0, 0, w, h, '#6b4a32'); r(ctx, 1, 1, w - 2, h - 2, '#8a6243'); for (let x = 2; x < w - 2; x += 2) r(ctx, x, 1, 1, h - 2, '#6b4a32'); }, null, [0.5, 0]);
  add('coffee_cart', 34, 30, (ctx, w, h) => {
    shadow(ctx, 17, 27, 15, 2); r(ctx, 2, 12, 30, 12, '#7a5236'); r(ctx, 2, 12, 30, 2, '#a87148'); r(ctx, 0, 2, 34, 6, '#e8e6ef'); for (let x = 0; x < 34; x += 6) r(ctx, x, 2, 3, 6, '#c8443f'); r(ctx, 3, 8, 1, 4, '#3b3d4c'); r(ctx, 30, 8, 1, 4, '#3b3d4c');
    r(ctx, 8, 9, 4, 3, '#f4f1e8'); r(ctx, 14, 10, 3, 2, '#f4f1e8'); ell(ctx, 6, 26, 3, 3, P.ink); ell(ctx, 28, 26, 3, 3, P.ink); outline(ctx, w, h);
  }, { x: 2, y: 16, w: 30, h: 10 });
  add('kiosk', 34, 38, (ctx, w, h) => {
    shadow(ctx, 17, 35, 15, 2); r(ctx, 3, 14, 28, 20, '#2f6f8f'); r(ctx, 3, 14, 28, 2, '#5aa6c8'); r(ctx, 1, 4, 32, 10, '#f2c14e'); r(ctx, 1, 4, 32, 2, '#f7da8a');
    r(ctx, 6, 18, 22, 7, '#f4f1e8'); r(ctx, 8, 20, 4, 3, '#c8443f'); r(ctx, 14, 20, 4, 3, '#3f6fc8'); r(ctx, 20, 20, 5, 3, '#6cc489'); outline(ctx, w, h);
  }, { x: 3, y: 26, w: 28, h: 9 });
  // world extras (not in the contract; world-only placeholders)
  add('street_sign', 14, 30, (ctx, w, h) => { r(ctx, 6, 8, 2, 21, '#3b3d4c'); r(ctx, 0, 1, 14, 7, '#2f7a4f'); r(ctx, 1, 2, 12, 1, '#5cb07e'); outline(ctx, w, h); }, { x: 5, y: 26, w: 4, h: 4 });
  add('planter', 18, 14, (ctx, w, h) => { r(ctx, 1, 5, 16, 8, '#9a8c7a'); r(ctx, 1, 5, 16, 1, '#c2b5a0'); ell(ctx, 9, 4, 7, 4, '#4f9446'); px(ctx, 6, 2, '#ee8fa0'); px(ctx, 11, 3, '#f2d15c'); outline(ctx, w, h); }, { x: 1, y: 6, w: 16, h: 7 });
  // walkable city: tram stop shelters (along an east-west and a north-south promenade), cafe tables, bike racks,
  // and a bench that runs north-south
  const TRAM_GREEN = '#2f6f5a', TRAM_GREEN_L = '#4f9a7e', STEEL = '#3b3d4c';
  const roundel = (ctx, x, y) => { ell(ctx, x, y, 3, 3, '#f4f1e8'); ell(ctx, x, y, 2, 2, TRAM_GREEN); r(ctx, x - 1, y - 1, 3, 1, '#f4f1e8'); r(ctx, x, y - 1, 1, 3, '#f4f1e8'); };
  add('tram_stop', 44, 36, (ctx, w, h) => {
    shadow(ctx, 22, 33, 20, 2);
    r(ctx, 4, 8, 2, 26, STEEL); r(ctx, 38, 8, 2, 26, STEEL); // posts
    ctx.globalAlpha = 0.45; r(ctx, 6, 10, 32, 11, P.glass); ctx.globalAlpha = 1; r(ctx, 6, 10, 32, 1, '#dff1fb'); // glass screen
    r(ctx, 8, 22, 26, 3, P.woodL); r(ctx, 8, 25, 26, 1, P.woodD); r(ctx, 10, 26, 1, 5, STEEL); r(ctx, 31, 26, 1, 5, STEEL); // bench
    r(ctx, 1, 3, 42, 6, TRAM_GREEN); r(ctx, 1, 3, 42, 1, TRAM_GREEN_L); r(ctx, 1, 8, 42, 1, shade(TRAM_GREEN, -0.3)); // roof
    r(ctx, 36, 12, 4, 6, '#f2c14e'); r(ctx, 37, 14, 2, 1, P.ink); r(ctx, 37, 16, 2, 1, P.ink); // timetable
    roundel(ctx, 5, 4);
    outline(ctx, w, h);
  }, { x: 3, y: 27, w: 38, h: 6 }, null, [0.5, 0.9444]);
  add('tram_stop_v', 20, 54, (ctx, w, h) => {
    shadow(ctx, 10, 50, 8, 3);
    r(ctx, 4, 40, 2, 11, STEEL); r(ctx, 14, 40, 2, 11, STEEL); // front posts (the back ones hide under the roof)
    r(ctx, 7, 42, 6, 3, P.woodL); r(ctx, 7, 45, 6, 1, P.woodD); // bench end
    r(ctx, 2, 4, 16, 36, TRAM_GREEN); r(ctx, 2, 4, 16, 1, TRAM_GREEN_L); // roof frame, seen from above
    for (const y of [6, 18, 30]) { r(ctx, 4, y, 12, 9, '#a9d3dc'); r(ctx, 4, y, 12, 1, '#d8eff3'); px(ctx, 6, y + 3, '#eef9fb'); px(ctx, 7, y + 2, '#eef9fb'); } // glass panes
    r(ctx, 2, 40, 16, 2, shade(TRAM_GREEN, -0.3)); // roof's front edge
    roundel(ctx, 10, 3);
    outline(ctx, w, h);
  }, { x: 6, y: 22, w: 8, h: 26 }, null, [0.5, 0.963]);
  add('cafe_table', 24, 16, (ctx, w, h) => {
    shadow(ctx, 12, 14, 10, 2);
    const chair = (x) => { r(ctx, x, 4, 4, 5, '#7a5236'); r(ctx, x, 9, 4, 2, '#a87148'); r(ctx, x, 11, 1, 3, STEEL); r(ctx, x + 3, 11, 1, 3, STEEL); };
    chair(1); chair(19);
    r(ctx, 11, 8, 2, 6, STEEL); r(ctx, 9, 13, 6, 1, STEEL); // table leg and foot
    ell(ctx, 12, 6, 6, 2, '#f4f1e8'); r(ctx, 7, 7, 10, 1, '#c9c4b4'); // table top
    r(ctx, 10, 4, 2, 2, '#c8443f'); px(ctx, 14, 5, '#8a5a3a'); // a cup and a pastry
    outline(ctx, w, h);
  }, { x: 3, y: 9, w: 18, h: 5 }, null, [0.5, 0.9375]);
  add('bike_rack', 22, 16, (ctx, w, h) => {
    shadow(ctx, 11, 14, 10, 1);
    const bike = (x, c) => { ctx.strokeStyle = P.ink; ctx.lineWidth = 1; for (const cx of [x + 2.5, x + 9.5]) { ctx.beginPath(); ctx.arc(cx, 11.5, 2.5, 0, Math.PI * 2); ctx.stroke(); } r(ctx, x + 3, 8, 6, 1, c); r(ctx, x + 5, 6, 1, 3, c); r(ctx, x + 4, 5, 3, 1, P.ink); r(ctx, x + 9, 6, 1, 5, c); r(ctx, x + 8, 5, 2, 1, P.ink); };
    r(ctx, 2, 9, 18, 1, '#8a8798'); r(ctx, 2, 9, 1, 5, '#8a8798'); r(ctx, 19, 9, 1, 5, '#8a8798'); // the rack
    bike(1, '#c8443f'); bike(9, '#3f6fc8');
    outline(ctx, w, h);
  }, { x: 2, y: 10, w: 18, h: 4 }, null, [0.5, 0.9375]);
  add('bench_v', 12, 32, (ctx, w, h) => {
    shadow(ctx, 6, 30, 5, 2);
    r(ctx, 2, 4, 6, 24, P.woodL); for (let y = 7; y < 28; y += 4) r(ctx, 2, y, 6, 1, P.woodD); // seat slats, seen from above
    r(ctx, 8, 2, 2, 27, P.wood); r(ctx, 8, 2, 2, 1, P.woodL); // backrest
    r(ctx, 3, 28, 1, 3, STEEL); r(ctx, 7, 28, 1, 3, STEEL);
    outline(ctx, w, h);
  }, { x: 2, y: 4, w: 8, h: 26 }, null, [0.5, 0.9688]);
  return pack(items, 256);
}

// ---------------------------------------------------------------- buildings
const STYLES = {
  bank: { w: 8, h: 7, a: { wall: '#ddd3bd', trim: '#f3ecdc', roof: '#5f6f8a', door: '#5a3a26', acc: '#b89a5a' }, b: { wall: '#e2c7b4', trim: '#f6e6d8', roof: '#4f7a62', door: '#4a3020', acc: '#c9a25a' } },
  clinic: { w: 7, h: 7, a: { wall: '#eef3f2', trim: '#ffffff', roof: '#b9c3c6', door: '#3d8f8a', acc: '#3fa7a0' }, b: { wall: '#f1efe6', trim: '#ffffff', roof: '#c5bfb2', door: '#5a7fb0', acc: '#6a96d0' } },
  insurer: { w: 7, h: 8, a: { wall: '#a2543f', trim: '#d8cbb8', roof: '#3c3b48', door: '#2f3b4e', acc: '#7fb0c8' }, b: { wall: '#8a6a4f', trim: '#e0d6c2', roof: '#3f4a3c', door: '#3a2f28', acc: '#9fc7a8' } },
  lawfirm: { w: 6, h: 7, a: { wall: '#7a4a36', trim: '#c7b08c', roof: '#3a2c28', door: '#2b1d16', acc: '#d8b56a' }, b: { wall: '#5f5a6e', trim: '#cfc6b4', roof: '#2e2a36', door: '#3a1f22', acc: '#c99a6a' } },
  hq: { w: 8, h: 7, a: { wall: '#2e3a52', trim: '#e9e4d6', roof: '#1f2638', door: '#f2c14e', acc: '#f08a4b' } },
  cafe: { w: 6, h: 5, a: { wall: '#e9d8b4', trim: '#fff6e0', roof: '#7a4a36', door: '#6b3f2a', acc: '#c8443f' }, b: { wall: '#c9e0d6', trim: '#ffffff', roof: '#3f5f6a', door: '#3f5f6a', acc: '#3f8f7a' } },
  apartments: { w: 7, h: 8, a: { wall: '#d99c7e', trim: '#f2e2d2', roof: '#6b4f4a', door: '#4a3a3a', acc: '#6fa2b8' }, b: { wall: '#9fb8d0', trim: '#eef3f8', roof: '#4f5a6e', door: '#3a4250', acc: '#d8b56a' } },
};
function drawBuilding(style, c, W, H, lit) {
  // returns draw(ctx) for the base and for the lit overlay
  const roofH = Math.round(H * 0.3);
  const facadeTop = roofH;
  const windows = [];
  const win = (x, y, w, h) => windows.push([x, y, w, h]);
  const base = (ctx) => {
    // ground shadow
    ctx.globalAlpha = 0.25; r(ctx, 2, H - 3, W - 2, 3, '#141020'); ctx.globalAlpha = 1;
    // roof
    r(ctx, 1, 2, W - 2, roofH - 2, c.roof); r(ctx, 1, 2, W - 2, 2, shade(c.roof, 0.25)); r(ctx, 1, roofH - 3, W - 2, 3, shade(c.roof, -0.3));
    // facade
    r(ctx, 1, facadeTop, W - 2, H - facadeTop - 2, c.wall);
    r(ctx, 1, facadeTop, W - 2, 2, c.trim); r(ctx, 1, H - 6, W - 2, 4, shade(c.wall, -0.25));
    const doorW = 14, doorH = 20, dx = (W / 2 - doorW / 2) | 0, dy = H - 2 - doorH;
    if (style === 'bank') {
      // pediment + columns + steps
      for (let i = 0; i < 6; i++) r(ctx, 8 + i * 4, facadeTop - 6 + i, W - 16 - i * 8, 1, shade(c.roof, 0.1));
      r(ctx, 1, facadeTop, W - 2, 4, c.trim); r(ctx, 1, facadeTop + 4, W - 2, 1, shade(c.trim, -0.2));
      for (let i = 0; i < 4; i++) { const x = 12 + i * ((W - 30) / 3); r(ctx, x | 0, facadeTop + 6, 6, H - facadeTop - 14, c.trim); r(ctx, (x | 0) + 4, facadeTop + 6, 2, H - facadeTop - 14, shade(c.trim, -0.18)); }
      r(ctx, 4, H - 8, W - 8, 3, shade(c.trim, -0.1)); r(ctx, 2, H - 5, W - 4, 3, shade(c.trim, -0.25));
      win(4, facadeTop + 10, 6, 10); win(W - 10, facadeTop + 10, 6, 10);
    } else if (style === 'clinic') {
      r(ctx, 1, facadeTop + 3, W - 2, 3, c.acc);
      for (let i = 0; i < 4; i++) win(6 + i * ((W - 12) / 4) | 0, facadeTop + 10, 18, 12);
      for (let i = 0; i < 4; i++) if (i !== 1 && i !== 2) win(6 + i * ((W - 12) / 4) | 0, facadeTop + 30, 18, 14);
      // emblem: leaf in a ring (original)
      const ex = W / 2, ey = roofH / 2 + 2; ell(ctx, ex | 0, ey | 0, 6, 6, '#ffffff'); ell(ctx, ex | 0, ey | 0, 4, 4, c.acc); r(ctx, (ex | 0) - 1, (ey | 0) - 3, 2, 6, '#ffffff'); r(ctx, (ex | 0) + 1, (ey | 0) - 1, 2, 2, '#ffffff');
    } else if (style === 'insurer') {
      for (let y = facadeTop + 3; y < H - 6; y += 4) for (let x = 1 + ((y / 4) % 2) * 4; x < W - 1; x += 8) r(ctx, x | 0, y, 1, 3, shade(c.wall, -0.18));
      for (let y = facadeTop + 3; y < H - 6; y += 4) r(ctx, 1, y + 3, W - 2, 1, shade(c.wall, 0.15));
      for (let row = 0; row < 3; row++) win(5, facadeTop + 6 + row * 16, W - 10, 9);
      r(ctx, W / 2 - 22, facadeTop + 52, 44, 1, c.trim);
    } else if (style === 'lawfirm') {
      r(ctx, 1, facadeTop, W - 2, 4, shade(c.wall, -0.35)); r(ctx, 1, facadeTop + 4, W - 2, 1, c.trim);
      for (let i = 0; i < 3; i++) { const x = 8 + i * ((W - 24) / 2) | 0; win(x, facadeTop + 10, 10, 16); }
      win(8, facadeTop + 34, 10, 14); win(W - 18, facadeTop + 34, 10, 14);
      r(ctx, dx - 4, H - 6, doorW + 8, 2, c.trim); r(ctx, dx - 6, H - 4, doorW + 12, 2, shade(c.trim, -0.2));
    } else if (style === 'hq') {
      r(ctx, 1, facadeTop + 3, W - 2, 2, c.acc);
      for (let i = 0; i < 6; i++) win(4 + i * ((W - 8) / 6) | 0, facadeTop + 9, 16, 14);
      win(6, facadeTop + 30, 30, 18); win(W - 36, facadeTop + 30, 30, 18);
      r(ctx, W / 2 - 13, 6, 26, 10, c.acc); r(ctx, W / 2 - 12, 7, 24, 8, '#2e3a52');
    } else if (style === 'cafe') {
      win(6, facadeTop + 18, 26, 16); win(W - 30, facadeTop + 18, 24, 16);
      for (let x = 2; x < W - 2; x += 6) { r(ctx, x, facadeTop + 6, 3, 8, c.acc); r(ctx, x + 3, facadeTop + 6, 3, 8, '#fff6e0'); }
      r(ctx, 2, facadeTop + 14, W - 4, 2, shade(c.acc, -0.3));
    } else if (style === 'apartments') {
      for (let row = 0; row < 3; row++) for (let i = 0; i < 4; i++) if (!(row === 2 && (i === 1 || i === 2))) win(7 + i * ((W - 14) / 4) | 0, facadeTop + 6 + row * 18, 14, 11);
      for (let row = 0; row < 2; row++) r(ctx, 4, facadeTop + 19 + row * 18, W - 8, 2, c.trim);
    }
    for (const [x, y, w, h] of windows) {
      if (!w) continue;
      r(ctx, x - 1, y - 1, w + 2, h + 2, c.trim); r(ctx, x, y, w, h, P.glassD); r(ctx, x, y, w, (h / 2) | 0, P.glass);
      px(ctx, x + 1, y + 1, '#dff1fb'); px(ctx, x + 2, y + 1, '#dff1fb'); if (w > 10) r(ctx, x + ((w / 2) | 0), y, 1, h, c.trim);
    }
    // door
    r(ctx, dx - 2, dy - 3, doorW + 4, doorH + 3, c.trim); r(ctx, dx, dy, doorW, doorH, c.door); r(ctx, dx + 6, dy, 2, doorH, shade(c.door, -0.3));
    r(ctx, dx + 1, dy + 2, 5, 7, shade(c.door, 0.35)); r(ctx, dx + 8, dy + 2, 5, 7, shade(c.door, 0.35)); px(ctx, dx + 5, dy + 11, '#f2c14e'); px(ctx, dx + 8, dy + 11, '#f2c14e');
    // sign band
    r(ctx, dx - 10, dy - 12, doorW + 20, 8, shade(c.wall, -0.45));
    outline(ctx, W, H);
  };
  const litDraw = (ctx) => {
    for (const [x, y, w, h] of windows) { if (!w) continue; r(ctx, x, y, w, h, P.lit); r(ctx, x, y + h - 2, w, 2, P.litD); if (w > 10) r(ctx, x + ((w / 2) | 0), y, 1, h, P.litD); }
  };
  return { base, litDraw, door: { x: W / 2, y: H - 2 }, footprint: { x: 1, y: Math.round(H * 0.32), w: W - 2, h: H - 2 - Math.round(H * 0.32) }, sign: { x: W / 2, y: H - 2 - 20 - 8 } };
}
export function placeholderBuildings() {
  const items = [];
  for (const [style, def] of Object.entries(STYLES)) {
    for (const v of ['a', 'b']) {
      const c = def[v]; if (!c) continue;
      const W = def.w * 16, H = def.h * 16;
      const b = drawBuilding(style, c, W, H);
      const name = style === 'hq' ? 'hq' : `${style}_${v}`;
      items.push({ name, w: W, h: H, draw: b.base, door: b.door, footprint: b.footprint, windows_lit: name + '_lit', sign: b.sign });
      items.push({ name: name + '_lit', w: W, h: H, draw: b.litDraw });
    }
  }
  return pack(items, 1024);
}

// ---------------------------------------------------------------- ui (emotes + icons)
export function placeholderUI() {
  const items = [];
  const add = (name, w, h, draw) => items.push({ name, w, h, draw });
  const bubble = (draw, col = '#ffffff') => (ctx) => {
    r(ctx, 1, 0, 14, 12, P.ink); r(ctx, 0, 1, 16, 10, P.ink); r(ctx, 1, 1, 14, 10, col); r(ctx, 6, 12, 4, 1, P.ink); r(ctx, 7, 11, 3, 2, col); r(ctx, 7, 13, 2, 1, P.ink);
    draw(ctx);
  };
  add('emote_new', 16, 14, bubble((ctx) => { r(ctx, 7, 2, 2, 5, '#e0675c'); r(ctx, 7, 8, 2, 2, '#e0675c'); }));
  add('emote_vague', 16, 14, bubble((ctx) => { r(ctx, 6, 2, 4, 1, '#4f6fd8'); r(ctx, 9, 3, 1, 2, '#4f6fd8'); r(ctx, 7, 5, 2, 1, '#4f6fd8'); r(ctx, 7, 6, 1, 1, '#4f6fd8'); r(ctx, 7, 8, 2, 2, '#4f6fd8'); }));
  add('emote_think', 16, 14, bubble((ctx) => { r(ctx, 3, 6, 2, 2, '#55556a'); r(ctx, 7, 6, 2, 2, '#55556a'); r(ctx, 11, 6, 2, 2, '#55556a'); }));
  add('emote_happy', 16, 14, bubble((ctx) => { r(ctx, 5, 3, 2, 2, '#e0675c'); r(ctx, 9, 3, 2, 2, '#e0675c'); r(ctx, 4, 4, 8, 2, '#e0675c'); r(ctx, 5, 6, 6, 1, '#e0675c'); r(ctx, 6, 7, 4, 1, '#e0675c'); r(ctx, 7, 8, 2, 1, '#e0675c'); }));
  add('emote_angry', 16, 14, bubble((ctx) => { r(ctx, 4, 3, 3, 1, '#d24a43'); r(ctx, 9, 3, 3, 1, '#d24a43'); r(ctx, 5, 4, 2, 1, '#d24a43'); r(ctx, 9, 4, 2, 1, '#d24a43'); r(ctx, 5, 8, 6, 1, '#d24a43'); r(ctx, 4, 9, 1, 1, '#d24a43'); r(ctx, 11, 9, 1, 1, '#d24a43'); }));
  add('stamp_ok', 32, 20, (ctx) => { r(ctx, 0, 0, 32, 20, '#3f9a5f'); r(ctx, 2, 2, 28, 16, '#f4f1e8'); r(ctx, 3, 3, 26, 14, '#3f9a5f'); r(ctx, 9, 10, 3, 3, '#f4f1e8'); r(ctx, 12, 12, 3, 2, '#f4f1e8'); r(ctx, 15, 6, 3, 7, '#f4f1e8'); r(ctx, 18, 5, 3, 3, '#f4f1e8'); });
  add('stamp_no', 32, 20, (ctx) => { r(ctx, 0, 0, 32, 20, '#c8443f'); r(ctx, 2, 2, 28, 16, '#f4f1e8'); r(ctx, 3, 3, 26, 14, '#c8443f'); for (let i = 0; i < 8; i++) { r(ctx, 12 + i, 6 + i, 2, 1, '#f4f1e8'); r(ctx, 19 - i, 6 + i, 2, 1, '#f4f1e8'); } });
  add('envelope', 16, 12, (ctx) => { r(ctx, 0, 0, 16, 12, P.ink); r(ctx, 1, 1, 14, 10, '#f4ead2'); for (let i = 0; i < 6; i++) { px(ctx, 1 + i, 1 + i, '#b9a983'); px(ctx, 14 - i, 1 + i, '#b9a983'); } r(ctx, 7, 6, 2, 2, '#c8443f'); });
  const icon = (draw) => (ctx) => { draw(ctx); };
  add('icon_notes', 12, 12, icon((ctx) => { r(ctx, 2, 1, 8, 10, '#f4f1e8'); r(ctx, 2, 1, 1, 10, '#c8443f'); for (let y = 3; y < 10; y += 2) r(ctx, 4, y, 5, 1, '#8a8aa0'); }));
  add('icon_menu', 12, 12, icon((ctx) => { for (let y = 2; y < 11; y += 3) r(ctx, 2, y, 8, 2, '#f4f1e8'); }));
  add('icon_brief', 12, 12, icon((ctx) => { r(ctx, 1, 4, 10, 7, '#a87148'); r(ctx, 4, 2, 4, 2, '#a87148'); r(ctx, 1, 6, 10, 1, '#6b4a32'); }));
  add('icon_clock', 12, 12, icon((ctx) => { ell(ctx, 6, 6, 5, 5, '#f4f1e8'); r(ctx, 6, 3, 1, 4, P.ink); r(ctx, 6, 6, 3, 1, P.ink); }));
  add('icon_star', 12, 12, icon((ctx) => { r(ctx, 5, 1, 2, 3, '#f2c14e'); r(ctx, 1, 4, 10, 2, '#f2c14e'); r(ctx, 3, 6, 6, 2, '#f2c14e'); r(ctx, 2, 8, 3, 3, '#f2c14e'); r(ctx, 7, 8, 3, 3, '#f2c14e'); }));
  add('icon_lock', 12, 12, icon((ctx) => { r(ctx, 3, 1, 6, 1, '#cfcdd6'); r(ctx, 3, 1, 1, 5, '#cfcdd6'); r(ctx, 8, 1, 1, 5, '#cfcdd6'); r(ctx, 2, 5, 8, 6, '#f2c14e'); r(ctx, 5, 7, 2, 2, P.ink); }));
  add('icon_check', 12, 12, icon((ctx) => { for (let i = 0; i < 3; i++) r(ctx, 2 + i, 6 + i, 2, 2, '#6cc489'); for (let i = 0; i < 6; i++) r(ctx, 4 + i, 8 - i, 2, 2, '#6cc489'); }));
  add('icon_sound', 12, 12, icon((ctx) => { r(ctx, 1, 4, 3, 4, '#f4f1e8'); r(ctx, 4, 2, 2, 8, '#f4f1e8'); r(ctx, 7, 3, 1, 6, '#f4f1e8'); r(ctx, 9, 1, 1, 10, '#f4f1e8'); }));
  add('icon_mute', 12, 12, icon((ctx) => { r(ctx, 1, 4, 3, 4, '#f4f1e8'); r(ctx, 4, 2, 2, 8, '#f4f1e8'); for (let i = 0; i < 4; i++) { px(ctx, 7 + i, 4 + i, '#e0675c'); px(ctx, 10 - i, 4 + i, '#e0675c'); } }));
  return pack(items, 128);
}

// ---------------------------------------------------------------- people (fallback for game/src/art/people.js)
const SKINS = ['#f3d2b5', '#e8b896', '#d29a73', '#b07a52', '#8a5a3a', '#5f3d28'];
const HAIRS = ['#2a1f1a', '#4a3020', '#7a4a2a', '#b07a3a', '#d8b26a', '#9a9aa8', '#e8e2d8', '#8a3a2a', '#3a2a4a'];
const TOPS = ['#c8443f', '#3f6fc8', '#3f9a7a', '#e8a33f', '#8a5ab0', '#5a8a3f', '#d8708a', '#4f5a7a', '#e8e6ef', '#2f8fa8'];
const BOTTOMS = ['#2f3448', '#4a3a2a', '#3a4a6a', '#5a5a64', '#2a2a30', '#6a5a4a'];
const EXEC = /chief|ceo|cfo|coo|cto|partner|president|vp|general counsel|director|executive/i;
export function lookFor(personId = 'x', role = '', opts = {}) {
  let h = 2166136261; for (const ch of String(personId) + '|' + (opts.salt || '')) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  const rnd = mulberry32(h >>> 0);
  const pick = (a) => a[(rnd() * a.length) | 0];
  const suit = EXEC.test(role || '');
  return {
    id: personId, role, skin: pick(SKINS), hair: pick(HAIRS), hairStyle: (rnd() * 5) | 0,
    top: suit ? pick(['#2f3448', '#3a3a44', '#4a3a3a', '#2f4a5a']) : pick(TOPS), bottom: suit ? '#24262f' : pick(BOTTOMS),
    shoes: pick(['#2a1f1a', '#3a3a44', '#6a4a3a', '#e8e6ef']), suit, tie: suit ? pick(['#c8443f', '#3f6fc8', '#e8a33f', '#6cc489']) : null,
    glasses: rnd() < 0.25, accessory: rnd() < 0.2 ? 'badge' : null, placeholder: true,
  };
}
export const PLAYER_SPEC = { id: 'player', role: 'Forward Deployed Engineer', skin: '#e0ac86', hair: '#2a1f1a', hairStyle: 1, top: '#2f8fa8', bottom: '#2f3448', shoes: '#e8e6ef', suit: false, tie: null, glasses: false, accessory: 'backpack', jacket: '#f2c14e', placeholder: true };

function drawPerson(ctx, s, dir, pose) {
  // dir 0 down 1 left 2 right 3 up; pose 0,1 idle; 2..5 walk
  const walk = pose >= 2 ? pose - 2 : -1;
  const bob = walk === 1 || walk === 3 ? -1 : 0;
  const breathe = pose === 1 ? 1 : 0;
  const by = bob; // body y offset
  const skin = s.skin, hair = s.hair, top = s.top, bot = s.bottom, shoe = s.shoes;
  const topD = shade(top, -0.25), botD = shade(bot, -0.25), skinD = shade(skin, -0.18), hairL = shade(hair, 0.25);
  // shadow
  ctx.globalAlpha = 0.3; ctx.fillStyle = '#141020'; ctx.fillRect(4, 30, 8, 2); ctx.fillRect(3, 30, 10, 1); ctx.globalAlpha = 1;
  // legs
  if (dir === 0 || dir === 3) {
    const lUp = walk === 0 ? 1 : 0, rUp = walk === 2 ? 1 : 0;
    r(ctx, 5, 25 + by, 3, 4 - lUp, bot); r(ctx, 8, 25 + by, 3, 4 - rUp, botD);
    r(ctx, 5, 29 + by - lUp, 3, 2, shoe); r(ctx, 8, 29 + by - rUp, 3, 2, shoe);
  } else {
    const spread = walk === 0 ? 2 : walk === 2 ? -2 : 0;
    const f = dir === 1 ? -1 : 1;
    r(ctx, 6 + spread * f * 0.5, 25 + by, 3, 4, botD); r(ctx, 7 - spread * f * 0.5, 25 + by, 3, 4, bot);
    r(ctx, 6 + spread * f * 0.5 + (f < 0 ? -1 : 0), 29 + by, 4, 2, shoe); r(ctx, 7 - spread * f * 0.5 + (f < 0 ? -1 : 0), 29 + by, 4, 2, shade(shoe, 0.1));
  }
  // torso
  const ty = 18 + by + breathe * 0;
  r(ctx, 4, ty, 8, 8, top); r(ctx, 4, ty + 7, 8, 1, topD);
  if (s.jacket) { r(ctx, 4, ty, 2, 8, s.jacket); r(ctx, 10, ty, 2, 8, s.jacket); }
  if (s.suit && dir !== 3) { r(ctx, 7, ty, 2, 2, '#f4f1e8'); if (s.tie) r(ctx, 7, ty + 1, 2, 5, s.tie); }
  if (s.accessory === 'badge' && dir === 0) r(ctx, 9, ty + 2, 2, 2, '#f4f1e8');
  if (s.accessory === 'backpack') { if (dir === 3) r(ctx, 4, ty + 1, 8, 6, '#7a4a2a'); else if (dir === 1) r(ctx, 10, ty + 1, 3, 6, '#7a4a2a'); else if (dir === 2) r(ctx, 3, ty + 1, 3, 6, '#7a4a2a'); else { r(ctx, 4, ty, 1, 5, '#7a4a2a'); r(ctx, 11, ty, 1, 5, '#7a4a2a'); } }
  // arms
  const swing = walk === 0 ? 1 : walk === 2 ? -1 : 0;
  if (dir === 0 || dir === 3) {
    r(ctx, 2, ty + 1 + swing, 2, 6, top); r(ctx, 12, ty + 1 - swing, 2, 6, top);
    r(ctx, 2, ty + 7 + swing, 2, 1, skin); r(ctx, 12, ty + 7 - swing, 2, 1, skin);
  } else {
    const ax = dir === 1 ? 7 + swing : 7 - swing;
    r(ctx, ax, ty + 1, 2, 6, topD); r(ctx, ax, ty + 7, 2, 1, skin);
  }
  // head
  const hy = 8 + by + breathe;
  r(ctx, 3, hy + 1, 10, 9, skin); r(ctx, 4, hy, 8, 11, skin); r(ctx, 4, hy + 10, 8, 1, skinD);
  // hair
  const hs = s.hairStyle;
  if (dir === 3) {
    r(ctx, 3, hy, 10, 9, hair); r(ctx, 4, hy - 1, 8, 1, hair); r(ctx, 5, hy, 3, 1, hairL);
    if (hs === 2 || hs === 4) r(ctx, 4, hy + 9, 8, 4, hair);
  } else {
    r(ctx, 3, hy - 1, 10, 3, hair); r(ctx, 4, hy - 2, 8, 1, hair); r(ctx, 5, hy - 1, 3, 1, hairL);
    if (dir === 0) {
      r(ctx, 3, hy + 2, 1, 4, hair); r(ctx, 12, hy + 2, 1, 4, hair);
      if (hs === 1) r(ctx, 4, hy + 2, 4, 1, hair);
      if (hs === 2 || hs === 4) { r(ctx, 2, hy + 1, 2, 9, hair); r(ctx, 12, hy + 1, 2, 9, hair); }
      if (hs === 3) { r(ctx, 3, hy - 3, 10, 2, hair); }
      // face
      r(ctx, 5, hy + 5, 2, 2, '#1d1a24'); r(ctx, 9, hy + 5, 2, 2, '#1d1a24'); px(ctx, 5, hy + 5, '#f4f1e8'); px(ctx, 9, hy + 5, '#f4f1e8');
      r(ctx, 7, hy + 8, 2, 1, skinD);
      if (s.glasses) { r(ctx, 4, hy + 4, 4, 1, '#3b3d4c'); r(ctx, 8, hy + 4, 4, 1, '#3b3d4c'); }
    } else {
      const f = dir === 1;
      if (f) { r(ctx, 9, hy + 1, 4, 6, hair); if (hs === 2 || hs === 4) r(ctx, 10, hy + 1, 3, 10, hair); r(ctx, 5, hy + 5, 2, 2, '#1d1a24'); px(ctx, 3, hy + 7, skinD); if (s.glasses) r(ctx, 3, hy + 4, 5, 1, '#3b3d4c'); }
      else { r(ctx, 3, hy + 1, 4, 6, hair); if (hs === 2 || hs === 4) r(ctx, 3, hy + 1, 3, 10, hair); r(ctx, 9, hy + 5, 2, 2, '#1d1a24'); px(ctx, 12, hy + 7, skinD); if (s.glasses) r(ctx, 8, hy + 4, 5, 1, '#3b3d4c'); }
      if (hs === 3) r(ctx, 3, hy - 3, 10, 2, hair);
    }
  }
}
export function drawSpritesheet(spec) {
  const [c, ctx] = makeCanvas(96, 128);
  const [f, fctx] = makeCanvas(16, 32);
  for (let d = 0; d < 4; d++) for (let p = 0; p < 6; p++) {
    fctx.clearRect(0, 0, 16, 32);
    drawPerson(fctx, spec, d, p);
    // outline only the opaque body (skip the translucent shadow)
    const img = fctx.getImageData(0, 0, 16, 32); const dd = img.data; const out = new Uint8ClampedArray(dd);
    for (let y = 0; y < 32; y++) for (let x = 0; x < 16; x++) {
      const i = (y * 16 + x) * 4; if (dd[i + 3] === 255) continue;
      const n = (xx, yy) => xx >= 0 && yy >= 0 && xx < 16 && yy < 32 && dd[(yy * 16 + xx) * 4 + 3] === 255;
      if (n(x - 1, y) || n(x + 1, y) || n(x, y - 1) || n(x, y + 1)) { out[i] = 29; out[i + 1] = 26; out[i + 2] = 36; out[i + 3] = 255; }
    }
    fctx.putImageData(new ImageData(out, 16, 32), 0, 0);
    ctx.drawImage(f, p * 16, d * 32);
  }
  return c;
}
export function drawPortrait(spec, mood = 'neutral') {
  const sheet = drawSpritesheet(spec);
  const [c, ctx] = makeCanvas(48, 48);
  r(ctx, 0, 0, 48, 48, '#2e3050');
  ctx.drawImage(sheet, 0, 4, 16, 16, 0, 0, 48, 48);
  return c;
}
const _purl = new Map();
export function portraitURL(spec, mood = 'neutral') {
  const k = JSON.stringify(spec) + mood;
  if (!_purl.has(k)) _purl.set(k, drawPortrait(spec, mood).toDataURL());
  return _purl.get(k);
}
export const placeholderPeople = { lookFor, drawSpritesheet, drawPortrait, portraitURL, PLAYER_SPEC, placeholder: true };
export { hash2 };
