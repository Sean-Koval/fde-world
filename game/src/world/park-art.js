// Harbor Park's art, drawn in code in the city's pixel style (front elevations, a strip of roof seen from above, a
// dark outline): ten company buildings whose look fits the business, their lit-window overlays, a few props (box
// trucks, a wind turbine, pallets) and the harbour's life (boats, gulls, glints on the water).
// Everything goes into one canvas texture, 'park_art', whose frames are registered with the world's atlases
// (assets.js A.frames), so the city scene draws them like any other building or prop. In winter the roofs carry
// snow: applyParkSeason redraws the canvas in place.
import Phaser from 'phaser';
import { A } from './assets.js';
import { makeCanvas } from './util.js';
import { PARK_BUILDING_META, PARK_PROP_META } from './parkmap.js';
import { world } from './state.js';

const INK = '#1d1a24';
const GLASS = '#3f6f9e', GLASS_D = '#2c4f78', GLASS_L = '#9fd0ea', LIT = '#ffd77a', LIT_D = '#e8a64a';
const shade = (hex, k) => { // k > 0 lighter, < 0 darker
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const f = (v) => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))));
  return '#' + [f(r), f(g), f(b)].map(v => v.toString(16).padStart(2, '0')).join('');
};
function outline(ctx, w, h) {
  const img = ctx.getImageData(0, 0, w, h), d = img.data, out = new Uint8ClampedArray(d);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4; if (d[i + 3] > 0) continue;
    const n = (a, b) => a >= 0 && b >= 0 && a < w && b < h && d[(b * w + a) * 4 + 3] > 128;
    if (n(x - 1, y) || n(x + 1, y) || n(x, y - 1) || n(x, y + 1)) { out[i] = 0x1d; out[i + 1] = 0x1a; out[i + 2] = 0x24; out[i + 3] = 255; }
  }
  ctx.putImageData(new ImageData(out, w, h), 0, 0);
}

// A small kit for drawing one building. Windows are remembered so the lit overlay can light the same panes.
function kit(ctx, snow) {
  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  const lit = [];
  const k = {
    R, lit,
    // a flat roof seen from above: gravel with a parapet
    roof(x, y, w, h, col = '#5a5868') {
      if (snow) { R(x, y, w, h, '#eef1f6'); for (let i = 0; i < w; i += 5) R(x + i + 2, y + 2 + (i % 3), 2, 1, '#d4dbe6'); R(x, y + h - 2, w, 2, '#c9d1dd'); return; }
      R(x, y, w, h, col); R(x, y, w, 1, shade(col, 0.3)); R(x, y + h - 2, w, 2, shade(col, -0.35));
      for (let i = 0; i < w * h / 14; i++) { const px = x + ((i * 37) % w), py = y + 1 + ((i * 11) % Math.max(1, h - 3)); R(px, py, 1, 1, shade(col, (i % 2) ? 0.18 : -0.18)); }
    },
    // a pitched roof seen from the front: rows of tiles between two eaves
    gable(x, y, w, h, col) {
      for (let i = 0; i < h; i++) {
        const half = Math.round((w / 2) * (i + 1) / h), cx = x + w / 2;
        R(cx - half, y + i, half * 2, 1, snow ? (i % 3 === 0 ? '#d4dbe6' : '#eef1f6') : (i % 3 === 0 ? shade(col, -0.25) : col));
      }
    },
    brick(x, y, w, h, base, mortar) {
      R(x, y, w, h, base);
      for (let yy = y + 3; yy < y + h; yy += 4) R(x, yy, w, 1, mortar);
      for (let yy = y; yy < y + h; yy += 4) for (let xx = x + ((yy - y) / 4 % 2 ? 2 : 6); xx < x + w; xx += 8) R(xx, yy, 1, Math.min(3, y + h - yy), mortar);
      for (let i = 0; i < w * h / 40; i++) R(x + ((i * 53) % w), y + ((i * 29) % h), 2, 1, shade(base, (i % 2) ? 0.12 : -0.12));
    },
    boards(x, y, w, h, base, line) { R(x, y, w, h, base); for (let yy = y + 2; yy < y + h; yy += 3) R(x, yy, w, 1, line); },
    ribs(x, y, w, h, base) { R(x, y, w, h, base); for (let xx = x + 1; xx < x + w; xx += 3) { R(xx, y, 1, h, shade(base, 0.2)); R(xx + 1, y, 1, h, shade(base, -0.18)); } },
    panels(x, y, w, h, base) { R(x, y, w, h, base); for (let xx = x + 15; xx < x + w; xx += 16) R(xx, y, 1, h, shade(base, -0.2)); for (let yy = y + 11; yy < y + h; yy += 12) R(x, yy, w, 1, shade(base, -0.14)); R(x, y, w, 1, shade(base, 0.25)); },
    // glass with a frame, a highlight and optional mullions
    win(x, y, w, h, frame = '#e9e4d6', mull = 0, light = true) {
      R(x - 1, y - 1, w + 2, h + 2, frame); R(x, y, w, h, GLASS_D); R(x, y, w, Math.ceil(h / 2), GLASS);
      for (let i = 0; i < Math.min(w, h) - 1; i += 1) if (i % 5 < 2) R(x + 1 + i, y + h - 2 - i, 1, 1, GLASS_L);
      if (mull) for (let xx = x + Math.round(w / (mull + 1)); xx < x + w - 1; xx += Math.round(w / (mull + 1))) R(xx, y, 1, h, frame);
      if (light) lit.push([x, y, w, h, mull, frame]);
    },
    door(x, y, w, h, col, glass = true) {
      R(x - 1, y - 2, w + 2, h + 2, INK); R(x, y - 1, w, h + 1, col); R(x, y - 1, w, 1, shade(col, 0.3));
      if (glass) { R(x + 2, y + 2, Math.floor(w / 2) - 3, h - 6, GLASS); R(x + Math.ceil(w / 2) + 1, y + 2, Math.floor(w / 2) - 3, h - 6, GLASS); R(x + 2, y + 2, 1, 3, GLASS_L); }
      R(x + Math.floor(w / 2), y - 1, 1, h + 1, shade(col, -0.35));
    },
    shadow(w, h) { ctx.globalAlpha = 0.25; R(2, h - 3, w - 2, 3, '#141020'); ctx.globalAlpha = 1; },
    plate(p) { R(p.x - 1, p.y - 1, p.w + 2, p.h + 2, INK); R(p.x, p.y, p.w, p.h, p.face); },
  };
  return k;
}

// ------------------------------------------------------------------ the buildings
// Each draws into a canvas the size of its meta and returns { sign } (the blank plate the scene paints the name on).
const BUILD = {
  // Cairnline Outfitters: a timber gear store with a striped canopy, a kayak on the roof rack
  park_gear(k, w, h) {
    const { R } = k;
    k.roof(1, 2, w - 2, 12, '#4f5160');
    if (!false) { R(30, 4, 52, 2, '#3b3d4c'); R(32, 5, 48, 4, '#e8743a'); R(32, 5, 48, 1, '#ffb27a'); R(36, 6, 6, 2, INK); } // kayak on the rack
    k.boards(1, 14, w - 2, h - 16, '#a8683e', '#8a5232');
    R(1, 14, w - 2, 2, '#c98a5a');
    k.win(8, 22, 16, 12, '#e9dcb8', 1); k.win(w - 24, 22, 16, 12, '#e9dcb8', 1);
    const sign = { x: 28, y: 36, w: 56, h: 8, face: '#22382c', text: '#f4e8c8' };
    k.plate(sign);
    // canopy: forest green and cream stripes with a scalloped edge
    for (let x = 3; x < w - 3; x += 6) { R(x, 50, 3, 9, '#2f6f4a'); R(x + 3, 50, 3, 9, '#efe3c4'); }
    R(3, 49, w - 6, 1, '#1f4a32'); for (let x = 3; x < w - 3; x += 3) R(x, 59, 2, 1, (x / 3) % 2 ? '#2f6f4a' : '#efe3c4');
    // storefront: two display windows, a tent and a pack inside
    k.win(6, 64, 32, 30, '#3b3d4c', 0); k.win(w - 38, 64, 32, 30, '#3b3d4c', 0);
    R(12, 82, 14, 1, '#e8743a'); for (let i = 0; i < 7; i++) R(12 + i, 82 - i, 14 - 2 * i, 1, i % 2 ? '#e8743a' : '#f29a5a'); // tent
    R(w - 26, 76, 8, 12, '#3f7a4f'); R(w - 25, 74, 6, 3, '#2f5d3c'); R(w - 24, 80, 4, 2, '#f2c14e'); // pack
    R(1, h - 8, w - 2, 6, '#6b4a34');
    k.door(46, h - 28, 20, 28, '#7a4a2a');
    return { sign };
  },
  // Bramblecart: a bright catalogue shop with a glass front and a wall of parcel lockers
  park_catalog(k, w, h) {
    const { R } = k;
    k.roof(1, 2, w - 2, 12, '#5f5d70');
    R(70, 4, 14, 6, '#8d8ba0'); R(72, 5, 10, 1, '#b9b7c8'); // a vent
    k.panels(1, 14, w - 2, h - 16, '#eeeaf2');
    R(1, 14, w - 2, 4, '#7a3f8f'); R(1, 18, w - 2, 1, '#5c2c6e');
    const sign = { x: 22, y: 24, w: 68, h: 8, face: '#7a3f8f', text: '#fbf3ff' };
    k.plate(sign);
    for (const [bx, by] of [[12, 27], [96, 27]]) { R(bx, by, 4, 4, '#7a3f8f'); R(bx + 1, by - 1, 2, 1, '#3f7a4f'); R(bx + 1, by + 1, 1, 1, '#c98ad8'); } // berries
    // glass front
    k.win(6, 40, 60, 48, '#9c9aae', 3);
    // parcel lockers
    R(72, 40, 34, 52, '#c9c6d4');
    for (let yy = 42; yy < 90; yy += 8) for (let xx = 74; xx < 104; xx += 10) { R(xx, yy, 9, 7, (xx + yy) % 3 ? '#f08a4b' : '#9c9aae'); R(xx + 7, yy + 3, 1, 1, INK); }
    R(80, 66, 18, 8, '#3b3d4c'); R(82, 68, 6, 4, '#8fd0ff'); // the screen
    R(1, h - 6, w - 2, 4, '#b9b6c6');
    k.door(45, h - 28, 22, 28, '#9c9aae');
    return { sign };
  },
  // Redtail Freight Lines: a corrugated warehouse with two loading doors on a raised dock, the office door at the side
  park_freight(k, w, h) {
    const { R } = k;
    k.roof(1, 2, w - 2, 12, '#6a6874');
    for (let x = 8; x < w - 8; x += 18) R(x, 5, 10, 4, '#8d8ba0');   // skylights
    k.ribs(1, 14, w - 2, h - 16, '#b9b8c2');
    R(1, 20, w - 2, 5, '#c0463a'); R(1, 25, w - 2, 1, '#8a2f28');
    const sign = { x: 14, y: 30, w: 56, h: 8, face: '#c0463a', text: '#fff3e8' };
    k.plate(sign);
    // two roll-up doors
    for (const x of [6, 38]) {
      R(x - 2, 44, 30, 40, '#3b3d4c'); R(x, 46, 26, 38, '#d9d6de');
      for (let yy = 48; yy < 84; yy += 3) R(x, yy, 26, 1, '#a9a7b4');
      R(x + 11, 80, 4, 2, '#3b3d4c');
      R(x - 1, 84, 2, 6, INK); R(x + 25, 84, 2, 6, INK);             // dock bumpers
      R(x + 4, 42, 18, 2, '#f2c14e');                                  // dock light
    }
    R(1, 84, 72, 10, '#8d8a80'); R(1, 84, 72, 1, '#b4b0a4'); R(1, 92, 72, 2, '#6c6a62'); // the raised dock
    for (let x = 4; x < 72; x += 7) R(x, 88, 4, 1, '#f2c14e');
    // the office end
    k.win(78, 46, 22, 12, '#3b3d4c', 1);
    R(74, h - 4, 22, 2, '#8d8a80');
    k.door(76, h - 24, 16, 24, '#c0463a', false);
    R(78, h - 20, 12, 6, GLASS);
    return { sign };
  },
  // Ostrander Customs Brokerage: a two-storey stone office with a round seal over the door and a bonded bay beside it
  park_customs(k, w, h) {
    const { R } = k;
    k.roof(1, 2, w - 2, 12, '#4c4b5a');
    R(92, 0, 2, 14, '#3b3d4c'); R(94, 1, 10, 6, '#2b4a7a'); R(94, 3, 10, 1, '#f4f1e8'); // a flag
    k.brick(1, 14, w - 2, h - 16, '#c9b48c', '#b09a72');
    R(1, 14, w - 2, 3, '#e9e0c8'); R(1, 52, w - 2, 2, '#e9e0c8');
    for (const x of [8, 30, 64, 86]) k.win(x, 22, 16, 22, '#e9e0c8', 1);
    // the seal over the door
    R(49, 24, 14, 14, '#2b4a7a'); R(50, 23, 12, 16, '#2b4a7a'); R(51, 26, 10, 10, '#e9dcb8'); R(54, 28, 4, 6, '#2b4a7a'); R(53, 30, 6, 2, '#2b4a7a');
    const sign = { x: 26, y: 58, w: 60, h: 8, face: '#2b4a7a', text: '#f4f1e8' };
    k.plate(sign);
    k.win(8, 72, 16, 18, '#e9e0c8', 1);
    // the bonded bay: a smaller roll-up door, a yellow stripe
    R(78, 68, 30, h - 70, '#3b3d4c'); R(80, 70, 26, h - 72, '#c9c6d4'); for (let yy = 72; yy < h - 2; yy += 3) R(80, yy, 26, 1, '#a9a7b4');
    for (let x = 78; x < 108; x += 4) R(x, 66, 2, 2, '#f2c14e');
    R(36, h - 6, 40, 4, '#e9e0c8'); R(40, h - 4, 32, 2, '#b9ae94');
    k.door(46, h - 26, 20, 26, '#2b4a7a');
    return { sign };
  },
  // Tamarack Valley Electric Cooperative: a fenced substation yard (transformers, insulators, a steel gantry) and a
  // brick control house with the door
  park_substation(k, w, h) {
    const { R } = k;
    // gantry
    const steel = '#8d8ba0';
    for (const x of [6, 30, 54]) { R(x, 10, 3, 56, steel); for (let yy = 12; yy < 64; yy += 6) R(x - 1, yy, 5, 1, '#6a6874'); }
    R(4, 12, 54, 3, steel); R(4, 22, 54, 2, steel);
    for (const x of [10, 22, 36, 48]) { R(x, 15, 2, 7, '#e9e0c8'); R(x - 1, 16, 4, 1, '#b9ae94'); R(x - 1, 19, 4, 1, '#b9ae94'); } // insulators
    ctx2wires(R, 4, 58);
    // gravel yard and transformers
    R(1, 60, 64, h - 62, '#9a978c'); for (let i = 0; i < 80; i++) R(2 + (i * 23) % 62, 61 + (i * 7) % (h - 64), 1, 1, i % 2 ? '#b4b0a4' : '#7c7970');
    for (const x of [6, 34]) {
      R(x, 56, 24, 26, '#6f7d6a'); R(x, 56, 24, 2, '#8fa08a'); for (let xx = x + 2; xx < x + 22; xx += 3) R(xx, 60, 1, 20, '#55624f');
      R(x + 4, 48, 3, 8, '#e9e0c8'); R(x + 11, 48, 3, 8, '#e9e0c8'); R(x + 18, 48, 3, 8, '#e9e0c8');
      R(x + 6, 74, 12, 6, '#f2c14e'); R(x + 11, 75, 2, 4, INK); // warning plate
    }
    // the fence: chain link with posts
    for (let x = 1; x < 66; x += 2) for (let yy = 84; yy < h - 4; yy += 2) R(x + ((yy / 2) % 2), yy, 1, 1, '#c9c6d4');
    for (const x of [1, 22, 43, 64]) R(x, 82, 2, h - 86, '#6a6874');
    R(1, 82, 65, 1, '#6a6874'); R(1, 83, 65, 1, '#e9e4d6');
    // control house
    k.roof(66, 34, 45, 10, '#4f4e5c');
    k.brick(66, 44, 45, h - 46, '#a2543f', '#8a4433');
    R(66, 44, 45, 2, '#d8cbb8');
    const sign = { x: 70, y: 50, w: 38, h: 8, face: '#24443a', text: '#f4f1e8' };
    k.plate(sign);
    R(70, 62, 6, 9, '#f2c14e'); R(72, 63, 2, 3, INK); R(71, 66, 3, 3, INK);   // a lightning plate
    k.win(98, 64, 9, 14, '#d8cbb8');
    k.door(71, h - 26, 18, 26, '#3a4e3f', false);
    R(74, h - 22, 12, 6, GLASS);
    return { sign };
  },
  // Kestrel Ridge Power: a field operations depot with solar panels on the roof and a line-truck garage
  park_solar(k, w, h) {
    const { R } = k;
    k.roof(1, 2, w - 2, 16, '#4f5160');
    for (let x = 4; x < w - 6; x += 13) { R(x, 4, 12, 11, '#24376a'); R(x, 4, 12, 1, '#5d7fc4'); for (let yy = 7; yy < 15; yy += 3) R(x, yy, 12, 1, '#3a5698'); R(x + 6, 4, 1, 11, '#3a5698'); }
    k.panels(1, 18, w - 2, h - 20, '#8fa08a');
    R(1, 18, w - 2, 4, '#f2c14e'); R(1, 22, w - 2, 1, '#c99a2e');
    const sign = { x: 26, y: 28, w: 60, h: 8, face: '#24376a', text: '#fbf3d0' };
    k.plate(sign);
    // a kestrel over the door
    R(52, 40, 8, 2, '#8a5232'); R(48, 41, 4, 1, '#8a5232'); R(60, 41, 4, 1, '#8a5232'); R(55, 42, 2, 3, '#8a5232');
    // garages left and right, the office door between
    for (const x of [6, 74]) { R(x - 2, 48, 34, h - 50, '#3b3d4c'); R(x, 50, 30, h - 52, '#d9d6de'); for (let yy = 52; yy < h - 2; yy += 3) R(x, yy, 30, 1, '#a9a7b4'); R(x + 2, 54, 26, 6, GLASS); }
    k.win(44, 48, 24, 10, '#e9e4d6', 1);
    k.door(46, h - 26, 20, 26, '#24376a');
    return { sign };
  },
  // Copperleaf Broadband: copper-clad offices with two dishes on the roof
  park_dish(k, w, h) {
    const { R } = k;
    k.roof(1, 18, w - 2, 12, '#4f5160');
    const dish = (x, y, s) => { // a dish on a short mast, facing up and left
      R(x + s - 1, y + s, 2, 8, '#8d8ba0'); R(x + s - 4, y + s + 7, 8, 2, '#6a6874');
      for (let i = 0; i < s; i++) { const hw = Math.round(Math.sqrt(s * s - (i - s / 2) ** 2 * 4) / 2) + 1; R(x + s - hw, y + i + 1, hw * 2, 1, i < s / 2 ? '#f4f1e8' : '#c9c6d4'); }
      R(x + s, y + s / 2, 1, 3, INK);
    };
    dish(12, 2, 10); dish(76, 6, 8);
    k.panels(1, 30, w - 2, h - 32, '#c47a4a');
    R(1, 30, w - 2, 2, '#e8a070');
    for (let yy = 40; yy < 70; yy += 16) k.win(6, yy, w - 12, 9, '#7a4a2a', 6);
    // the leaf
    R(18, 74, 8, 6, '#3f8f50'); R(20, 72, 6, 2, '#3f8f50'); R(26, 72, 2, 2, '#5fb06a'); R(21, 77, 1, 4, '#2f6b3c');
    const sign = { x: 32, y: 74, w: 64, h: 8, face: '#6b3a20', text: '#fde2c8' };
    k.plate(sign);
    R(1, h - 6, w - 2, 4, '#8a5232');
    k.win(8, 88, 24, 16, '#7a4a2a', 1); k.win(w - 32, 88, 24, 16, '#7a4a2a', 1);
    k.door(46, h - 26, 20, 26, '#7a4a2a');
    return { sign };
  },
  // Altamira Mobile: glass offices under a lattice mast with panel antennas and a red light at the top
  park_mast(k, w, h) {
    const { R } = k;
    // the mast
    const cx = 62;
    for (let y = 4; y < 78; y++) {
      const half = Math.round(2 + (y - 4) * 0.09);
      R(cx - half, y, 1, 1, '#9c99a8'); R(cx + half, y, 1, 1, '#9c99a8');
      if (y % 6 === 0) { R(cx - half, y, half * 2 + 1, 1, '#b9b7c8'); }
      if (y % 6 === 3) for (let i = -half; i <= half; i++) if (Math.abs(i) % 2 === 0) R(cx + i, y, 1, 1, '#7c7a88');
    }
    R(cx - 1, 0, 3, 4, '#c0463a'); R(cx, 0, 1, 1, '#ff8a7a');
    for (const [dx, y] of [[-6, 14], [5, 14], [-7, 26], [6, 26]]) { R(cx + dx, y, 3, 9, '#efedf4'); R(cx + dx, y, 3, 1, '#ffffff'); }
    R(cx - 12, 38, 24, 2, '#8d8ba0'); // platform
    k.roof(1, 74, w - 2, 12, '#5a5868');
    R(cx - 8, 76, 16, 8, '#8d8ba0'); R(cx - 6, 77, 12, 2, '#b9b7c8'); // equipment cabin
    k.panels(1, 86, w - 2, h - 88, '#d9dde6');
    R(1, 86, w - 2, 3, '#2a8fd8');
    for (let yy = 94; yy < 140; yy += 15) k.win(5, yy, w - 10, 10, '#9c9aae', 5);
    const sign = { x: 14, y: 144, w: 68, h: 8, face: '#1e3a6a', text: '#e8f4ff' };
    k.plate(sign);
    R(1, h - 6, w - 2, 4, '#9c9aae');
    k.door(38, h - 26, 20, 26, '#1e3a6a');
    return { sign };
  },
  // Wynmoor Community College: a brick hall with white trim and a clock tower
  park_college(k, w, h) {
    const { R } = k;
    // clock tower
    const tx = 52, tw = 24;
    k.gable(tx - 2, 0, tw + 4, 12, '#3f5f6a');
    R(tx, 12, tw, 30, '#e9e4d6'); R(tx, 12, 2, 30, '#ffffff'); R(tx + tw - 2, 12, 2, 30, '#c9c3b4');
    R(tx + 5, 16, 14, 14, '#3b3d4c'); R(tx + 6, 17, 12, 12, '#fbf7ef'); R(tx + 11, 19, 2, 5, INK); R(tx + 12, 23, 4, 2, INK); // clock
    R(tx + 8, 33, 8, 7, GLASS_D);
    k.roof(1, 26, w - 2, 12, '#57566a');
    k.brick(1, 38, w - 2, h - 40, '#9e4a36', '#7f3a2b');
    R(1, 38, w - 2, 3, '#e9e4d6'); R(1, 72, w - 2, 2, '#e9e4d6');
    for (const x of [6, 22, 38, 76, 92, 108]) k.win(x, 46, 12, 20, '#e9e4d6', 1);
    // a portico: columns and a pediment
    k.gable(40, 76, 48, 8, '#e9e4d6');
    R(40, 84, 48, 4, '#e9e4d6');
    for (const x of [42, 54, 70, 82]) { R(x, 88, 4, h - 96, '#f4f1e8'); R(x + 3, 88, 1, h - 96, '#c9c3b4'); }
    const sign = { x: 24, y: 64, w: 80, h: 7, face: '#24304a', text: '#f4f1e8' };
    for (const x of [6, 108]) k.win(x, 84, 12, 22, '#e9e4d6', 1);
    k.win(22, 84, 12, 22, '#e9e4d6', 1); k.win(92, 84, 12, 22, '#e9e4d6', 1);
    k.plate(sign);
    R(36, h - 6, 56, 4, '#e9e4d6'); R(32, h - 3, 64, 2, '#c9c3b4');
    k.door(52, h - 30, 24, 28, '#24304a');
    return { sign };
  },
  // Brookhollow Unified School District: a red schoolhouse with a bell cupola
  park_school(k, w, h) {
    const { R } = k;
    // the cupola and its bell
    const cx = 56;
    k.gable(cx - 12, 0, 24, 8, '#2f5d62');
    R(cx - 9, 8, 18, 14, '#f4f1e8'); R(cx - 6, 10, 12, 10, '#3b3d4c');
    R(cx - 3, 12, 6, 6, '#f2c14e'); R(cx - 4, 17, 8, 2, '#d9a03a'); R(cx, 19, 1, 1, '#a87a22'); // the bell
    R(cx - 11, 22, 22, 4, '#e9e4d6');
    k.gable(1, 8, w - 2, 20, '#5a3a32');
    k.brick(1, 28, w - 2, h - 30, '#b24a3a', '#8f3a2e');
    R(1, 28, w - 2, 2, '#f4f1e8');
    for (const x of [8, 26, 74, 92]) { k.win(x, 36, 12, 18, '#f4f1e8', 1); k.win(x, 68, 12, 18, '#f4f1e8', 1); }
    // a round window and a stone plaque
    R(50, 36, 12, 12, '#f4f1e8'); R(51, 37, 10, 10, GLASS); R(55, 37, 2, 10, '#f4f1e8'); R(51, 41, 10, 2, '#f4f1e8');
    const sign = { x: 24, y: 56, w: 64, h: 7, face: '#f4ecd8', text: '#3a1f1a' };
    k.plate(sign);
    R(42, 92, 28, 3, '#f4f1e8');
    R(38, h - 6, 36, 4, '#d8cbb8'); R(34, h - 3, 44, 2, '#b9ae94');
    k.door(46, h - 28, 20, 26, '#2f5d62');
    return { sign };
  },
};
function ctx2wires(R, x0, x1) { for (let x = x0; x < x1; x++) { const sag = Math.round(Math.sin((x - x0) / (x1 - x0) * Math.PI) * 3); R(x, 24 + sag, 1, 1, '#3b3d4c'); R(x, 30 + sag, 1, 1, '#3b3d4c'); } }

// ------------------------------------------------------------------ props
const PROPS = {
  // a box truck backed into the bay: we see its rear doors, the cab beyond
  truck_v(ctx, w, h) {
    const R = (x, y, ww, hh, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, ww, hh); };
    ctx.globalAlpha = 0.25; R(2, h - 3, w - 3, 3, '#141020'); ctx.globalAlpha = 1;
    R(4, 1, w - 8, 10, '#c0463a'); R(6, 2, w - 12, 4, GLASS); R(6, 2, 3, 1, GLASS_L);   // the cab, seen over the box
    R(1, 10, w - 2, h - 14, '#efedf4'); R(1, 10, w - 2, 2, '#ffffff');                  // the box roof
    R(1, 18, w - 2, 3, '#c0463a');
    R(2, h - 18, w - 4, 12, '#d9d6de'); for (let x = 4; x < w - 4; x += 3) R(x, h - 17, 1, 10, '#b9b6c6'); // rear roll door
    R(1, h - 6, w - 2, 3, '#3b3d4c'); R(2, h - 6, 3, 2, '#d8434a'); R(w - 5, h - 6, 3, 2, '#d8434a');
    R(3, h - 3, 5, 2, INK); R(w - 8, h - 3, 5, 2, INK);
    outline(ctx, w, h);
  },
  // the same truck from the side, cab to the right
  truck_h(ctx, w, h) {
    const R = (x, y, ww, hh, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, ww, hh); };
    ctx.globalAlpha = 0.25; R(3, h - 3, w - 4, 3, '#141020'); ctx.globalAlpha = 1;
    R(1, 2, 34, 22, '#efedf4'); R(1, 2, 34, 2, '#ffffff'); R(1, 14, 34, 3, '#c0463a');
    R(4, 7, 26, 5, '#d9d6de'); R(5, 8, 3, 3, '#c0463a'); R(9, 9, 18, 1, '#c0463a');      // the livery
    R(35, 8, 15, 16, '#c0463a'); R(35, 8, 15, 2, '#e06e5a'); R(42, 10, 7, 6, GLASS); R(43, 10, 2, 2, GLASS_L);
    R(48, 19, 2, 2, '#fff2c4');
    R(1, 23, 49, 2, '#3b3d4c');
    for (const x of [6, 22, 40]) { R(x, 22, 7, 7, INK); R(x + 2, 24, 3, 3, '#8d8ba0'); }
    outline(ctx, w, h);
  },
  // the tower of a wind turbine; the blades turn on their own sprite (turbineBlades)
  turbine(ctx, w, h) {
    const R = (x, y, ww, hh, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, ww, hh); };
    ctx.globalAlpha = 0.25; R(8, h - 4, 26, 4, '#141020'); ctx.globalAlpha = 1;
    const cx = w / 2;
    for (let y = 14; y < h - 4; y++) { const half = 2 + Math.round((y - 14) * 0.035); R(cx - half, y, half * 2, 1, '#f4f1e8'); R(cx + half - 1, y, 1, 1, '#c9c6d4'); }
    R(cx - 7, 8, 16, 8, '#efedf4'); R(cx - 7, 8, 16, 2, '#ffffff'); R(cx + 7, 10, 3, 4, '#c9c6d4'); // nacelle
    R(cx - 8, h - 6, 16, 4, '#9c99a8'); R(cx - 8, h - 6, 16, 1, '#c9c6d4');
    R(cx - 2, h - 20, 4, 8, '#8d8ba0');                                                  // the door
    outline(ctx, w, h);
  },
  pallets(ctx, w, h) {
    const R = (x, y, ww, hh, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, ww, hh); };
    R(1, 11, w - 2, 4, '#a5814a'); for (let x = 2; x < w - 2; x += 5) R(x, 12, 3, 3, '#6e542c');
    R(3, 2, 10, 9, '#c9a66b'); R(3, 2, 10, 1, '#e0c48a'); R(7, 2, 2, 9, '#a5814a');
    R(13, 5, 7, 6, '#b88f52'); R(13, 5, 7, 1, '#d8b070');
    outline(ctx, w, h);
  },
  bollard(ctx, w, h) {
    const R = (x, y, ww, hh, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, ww, hh); };
    R(1, 1, 6, 8, '#3b3d4c'); R(2, 2, 4, 2, '#5a5c6b'); R(0, 3, 8, 2, '#2a2a36');
    outline(ctx, w, h);
  },
  rail_post(ctx, w, h) {
    const R = (x, y, ww, hh, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, ww, hh); };
    R(0, 3, w, 1, '#8a5232'); R(1, 2, 2, 7, '#6e4a30'); R(w - 3, 2, 2, 7, '#6e4a30');
  },
};
// Turbine blades: three, round a hub, on a square sprite the scene spins.
function drawBlades(ctx, s) {
  const c = s / 2;
  for (let k = 0; k < 3; k++) {
    const a = -Math.PI / 2 + k * (Math.PI * 2 / 3);
    for (let r = 2; r < c - 1; r++) {
      const half = r < 6 ? 1.6 : Math.max(0.6, 1.8 - (r - 6) * 0.06);
      const x = c + Math.cos(a) * r, y = c + Math.sin(a) * r, nx = -Math.sin(a), ny = Math.cos(a);
      for (let t = -half; t <= half; t += 0.5) { ctx.fillStyle = t > 0.4 ? '#c9c6d4' : '#fbfaff'; ctx.fillRect(Math.round(x + nx * t), Math.round(y + ny * t), 1, 1); }
    }
  }
  ctx.fillStyle = '#e9e7f0'; ctx.fillRect(c - 2, c - 2, 4, 4); ctx.fillStyle = '#9c99a8'; ctx.fillRect(c - 1, c - 1, 2, 2);
}

// ------------------------------------------------------------------ the atlas
const PAD = 2;
let atlas = null; // { canvas, frames: name -> {x,y,w,h,...} }
function drawAtlas(snow) {
  const items = [];
  for (const [name, m] of Object.entries(PARK_BUILDING_META)) {
    const draw = BUILD[name]; if (!draw) continue;
    const [c, ctx] = makeCanvas(m.w, m.h), k = kit(ctx, snow);
    k.shadow(m.w, m.h);
    const { sign } = draw(k, m.w, m.h);
    outline(ctx, m.w, m.h);
    const [lc, lctx] = makeCanvas(m.w, m.h);
    for (const [x, y, w, h, mull, frame] of k.lit) {
      lctx.fillStyle = LIT; lctx.fillRect(x, y, w, h); lctx.fillStyle = LIT_D; lctx.fillRect(x, y + h - 2, w, 2);
      if (mull) { lctx.fillStyle = frame; for (let xx = x + Math.round(w / (mull + 1)); xx < x + w - 1; xx += Math.round(w / (mull + 1))) lctx.fillRect(xx, y, 1, h); }
    }
    const [dx, dy, dw, dh] = m.door, [fx, fy, fw, fh] = m.fp;
    items.push({ name, canvas: c, meta: { w: m.w, h: m.h, door: { x: dx, y: dy, w: dw, h: dh }, footprint: { x: fx, y: fy, w: fw, h: fh }, sign, windows_lit: name + '_lit' } });
    items.push({ name: name + '_lit', canvas: lc, meta: { w: m.w, h: m.h, overlay_for: name } });
  }
  for (const [name, m] of Object.entries(PARK_PROP_META)) {
    const draw = PROPS[name]; if (!draw) continue;
    const [c, ctx] = makeCanvas(m.w, m.h); draw(ctx, m.w, m.h);
    items.push({ name, canvas: c, meta: { w: m.w, h: m.h, anchor: m.a, collide: { x: m.c[0], y: m.c[1], w: m.c[2], h: m.c[3] } } });
  }
  { const s = 64; const [c, ctx] = makeCanvas(s, s); drawBlades(ctx, s); items.push({ name: 'turbine_blades', canvas: c, meta: { w: s, h: s } }); }
  // shelf packing
  const width = 1024; let x = 0, y = 0, row = 0;
  for (const it of items) {
    if (x + it.meta.w > width) { x = 0; y += row + PAD; row = 0; }
    it.x = x; it.y = y; x += it.meta.w + PAD; row = Math.max(row, it.meta.h);
  }
  const [canvas, ctx] = makeCanvas(width, y + row);
  const frames = {};
  for (const it of items) { ctx.drawImage(it.canvas, it.x, it.y); frames[it.name] = { x: it.x, y: it.y, ...it.meta }; }
  return { canvas, frames };
}

// Make the park's texture and register its frames with the world's atlases (once per game).
export function ensureParkArt(scene, season = 'summer') {
  const T = scene.textures, snow = season === 'winter';
  if (atlas && T.exists('park_art')) { applyParkSeason(scene, season); return; }
  atlas = drawAtlas(snow); atlas.snow = snow;
  const tex = T.addCanvas('park_art', atlas.canvas);
  for (const [name, f] of Object.entries(atlas.frames)) {
    tex.add(name, 0, f.x, f.y, f.w, f.h);
    const kind = PARK_BUILDING_META[name] || f.overlay_for ? 'buildings' : 'props';
    A.frames[kind] = A.frames[kind] || {};
    A.frames[kind][name] = { key: 'park_art', frame: name, meta: f, placeholder: false };
  }
}
// Snow on the roofs in winter: redraw the canvas in place (same layout), so every image updates.
export function applyParkSeason(scene, season) {
  const snow = season === 'winter';
  if (!atlas || atlas.snow === snow || !scene.textures.exists('park_art')) return;
  const next = drawAtlas(snow);
  const tex = scene.textures.get('park_art');
  const ctx = tex.getSourceImage().getContext('2d');
  ctx.clearRect(0, 0, next.canvas.width, next.canvas.height); ctx.drawImage(next.canvas, 0, 0);
  tex.refresh?.();
  atlas.snow = snow;
}

// ------------------------------------------------------------------ the harbour's life
// Boats moored at the marina and one sailing slowly across, gulls wheeling over the water, glints on it, and a
// railing along the boardwalk's edge. Returns an object the scene updates each frame.
export class Harbour {
  constructor(scene, park, { nightDepth = 9000 } = {}) {
    this.scene = scene; this.park = park;
    const T = 16, W = park.W, H = park.H;
    const tex = (key, w, h, draw) => { if (!scene.textures.exists(key)) { const [c, ctx] = makeCanvas(w, h); draw(ctx); scene.textures.addCanvas(key, c); } return key; };
    const R = (ctx) => (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
    const sail = tex('park_sailboat', 30, 34, (ctx) => {
      const r = R(ctx);
      for (let i = 0; i < 22; i++) r(15 - Math.round(i * 0.45), 2 + i, Math.round(i * 0.45), 1, '#fbfaff'); // mainsail
      for (let i = 0; i < 16; i++) r(16, 8 + i, Math.round(i * 0.55), 1, '#f2c14e');                       // jib
      r(15, 1, 1, 26, '#6e4a30');
      for (let y = 26; y < 33; y++) { const k = (y - 26) / 7; r(Math.round(2 + k * 4), y, Math.round(26 - k * 8), 1, y < 28 ? '#f4f1e8' : '#2b4a7a'); }
      outline(ctx, 30, 34);
    });
    const motor = tex('park_motorboat', 26, 14, (ctx) => {
      const r = R(ctx);
      for (let y = 6; y < 13; y++) { const k = (y - 6) / 6; r(Math.round(1 + k * 3), y, Math.round(24 - k * 7), 1, y < 8 ? '#f4f1e8' : '#c0463a'); }
      r(9, 2, 9, 5, '#efedf4'); r(10, 3, 4, 2, GLASS); r(15, 3, 2, 2, GLASS_L);
      outline(ctx, 26, 14);
    });
    tex('park_gull', 9, 5, (ctx) => { const r = R(ctx); r(0, 1, 3, 1, '#fbfaff'); r(3, 2, 3, 1, '#fbfaff'); r(6, 1, 3, 1, '#fbfaff'); r(1, 0, 1, 1, '#9c99a8'); r(7, 0, 1, 1, '#9c99a8'); r(4, 2, 1, 1, '#f2c14e'); });
    tex('park_gull2', 9, 5, (ctx) => { const r = R(ctx); r(0, 3, 3, 1, '#fbfaff'); r(3, 2, 3, 1, '#fbfaff'); r(6, 3, 3, 1, '#fbfaff'); r(4, 2, 1, 1, '#f2c14e'); });
    const m = park.marina, pierY0 = (H - 3) * T;
    this.boats = [
      scene.add.image((m.x0 - 1) * T + 2, pierY0 - 8, sail).setOrigin(0.5, 1).setDepth(pierY0 - 8),
      scene.add.image((m.x1 + 2) * T + 2, pierY0 - 34, motor).setOrigin(0.5, 1).setDepth(pierY0 - 34).setFlipX(true),
      scene.add.image(18 * T, 47 * T + 10, sail).setOrigin(0.5, 1).setDepth(47 * T + 10),
    ];
    this.cruiser = this.boats[2]; this.cruiseT = 0;
    if (!world.reducedMotion) this.boats.forEach((b, i) => scene.tweens.add({ targets: b, y: '+=2', duration: 1500 + i * 230, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' }));
    // the railing along the water's edge and posts on the pier (flat art, just above the ground)
    const g = scene.add.graphics().setDepth(-9.4);
    for (let x = 0; x < W - 2; x++) {
      const y = park.ground.findIndex((row, yy) => yy > 30 && row[x].startsWith('water'));
      if (y < 0 || (x >= m.x0 && x <= m.x1)) continue;
      g.fillStyle(0x6e4a30, 1).fillRect(x * T, y * T - 3, T, 2);
      g.fillStyle(0x8a5232, 1).fillRect(x * T, y * T - 3, T, 1);
      g.fillStyle(0x5a3a26, 1).fillRect(x * T + 2, y * T - 6, 2, 5);
      if (park.ground[y - 1]?.[x + 1]?.startsWith('water')) g.fillStyle(0x5a3a26, 1).fillRect(x * T + 14, y * T - 6, 2, 5);
    }
    for (let y = Math.round(pierY0 / T) - 4; y <= H - 3; y += 2) { g.fillStyle(0x3b3d4c, 1).fillRect(m.x0 * T, y * T + 6, 3, 4).fillRect((m.x1 + 1) * T - 3, y * T + 6, 3, 4); }
    this.glints = scene.add.graphics().setDepth(-7);
    this.spots = [];
    for (let i = 0; i < 22; i++) { const x = 2 + (i * 7) % (W - 4), y = 43 + (i * 5) % 6; if (park.ground[y]?.[x]?.startsWith('water')) this.spots.push([x, y]); }
    this.gulls = [0, 1, 2].map(() => scene.add.image(-50, -50, 'park_gull').setDepth(nightDepth - 1).setVisible(false));
    this.gullT = 2000; this.t = 0; this.tick = 0;
    this.draw();
  }
  draw() {
    const g = this.glints, T = 16; g.clear(); g.fillStyle(0xd8f0ff, 0.55);
    this.spots.forEach(([x, y], i) => { const s = Math.sin(this.t / 700 + i * 1.7); if (s > 0.2) g.fillRect(x * T + 3 + Math.round(s * 3), y * T + 6, 5, 1); });
  }
  update(dt) {
    if (world.reducedMotion) return;
    this.t += dt * 1000;
    if ((this.tick += dt) > 0.15) { this.tick = 0; this.draw(); }
    // one boat sails slowly east and comes round again from the west
    const b = this.cruiser, W = this.park.W * 16;
    b.x += dt * 9; if (b.x > W + 30) b.x = -30;
    // gulls: a few wheel across over the water now and then
    this.gullT -= dt * 1000;
    const cam = this.scene.cameras.main, v = cam.worldView;
    if (this.gullT <= 0 && !this.gullsOut) {
      this.gullT = 9000 + Math.random() * 9000; this.gullsOut = true;
      const fromLeft = Math.random() < 0.5, y0 = v.y + 20 + Math.random() * v.height * 0.5;
      this.gulls.forEach((gl, i) => {
        gl.setVisible(true).setPosition(fromLeft ? v.x - 20 - i * 14 : v.right + 20 + i * 14, y0 + i * 9).setFlipX(!fromLeft);
        this.scene.tweens.add({ targets: gl, x: fromLeft ? v.right + 60 : v.x - 60, y: gl.y + Phaser.Math.Between(-40, 30), duration: 7000 + i * 400, ease: 'Sine.easeInOut',
          onComplete: () => { gl.setVisible(false); if (i === 2) this.gullsOut = false; } });
      });
    }
    if (this.gullsOut) { const fl = Math.floor(this.t / 220) % 2 ? 'park_gull' : 'park_gull2'; this.gulls.forEach(gl => gl.setTexture(fl)); }
  }
  parts() { return [...this.boats, this.glints, ...this.gulls]; }
}

// The turbine's blades: a sprite on the nacelle that turns slowly (still with reduced motion).
export function addTurbineBlades(scene, prop, nightDepth = 9000) {
  const m = PARK_PROP_META.turbine, top = prop.y - m.a[1] * m.h;
  const b = scene.add.image(prop.x, top + 12, 'park_art', 'turbine_blades').setDepth(prop.y + 1);
  if (!world.reducedMotion) scene.tweens.add({ targets: b, angle: 360, duration: 7000, repeat: -1 });
  const light = scene.add.image(prop.x, top + 9, 'fx_glow').setBlendMode(Phaser.BlendModes.ADD).setTint(0xff6a5a).setScale(0.2).setDepth(nightDepth + 1).setAlpha(0);
  return { blades: b, light };
}
