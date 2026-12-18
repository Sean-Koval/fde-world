// Browser-side preview compositions for the art review (run by tools/art/preview/run.mjs).
import { lookFor, drawSpritesheet, drawPortrait, PLAYER_SPEC, MOODS, DIRS, COLS } from '/game/src/art/people.js';

const load = (src) => new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = bad; i.src = src; });
const json = (u) => fetch(u).then((r) => r.json());

// tiny 3x5 caps font, only for the preview's sign text
const F = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111',
  F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010',
  K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010',
  P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
  U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010',
  Z: '111001010100111', ' ': '000000000000000', '&': '010101010101011',
};
function text(ctx, str, cx, cy, color) {
  str = str.toUpperCase();
  const w = str.length * 4 - 1;
  let x = Math.round(cx - w / 2);
  const y = Math.round(cy - 2.5);
  ctx.fillStyle = color;
  for (const ch of str) {
    const g = F[ch] || F[' '];
    for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (g[j * 3 + i] === '1') ctx.fillRect(x + i, y + j, 1, 1);
    x += 4;
  }
}

async function cast() {
  const idx = await json('/game/src/data/index.json');
  const people = [];
  for (const s of idx.scenarios) for (const c of s.cast) people.push({ id: s.id + ':' + c.id, role: c.role, name: c.name, company: s.company });
  return people;
}

export async function peopleSheet(n = 24) {
  const ppl = (await cast()).slice(0, n - 1);
  const specs = [PLAYER_SPEC, ...ppl.map((p) => lookFor(p.id, p.role, { company: p.company }))];
  const cols = 6;
  const cw = COLS.length * 16 + 8;
  const ch = 128 + 14;
  const c = document.createElement('canvas');
  c.width = cols * cw + 8;
  c.height = Math.ceil(specs.length / cols) * ch + 8;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#6aa84f';
  ctx.fillRect(0, 0, c.width, c.height);
  specs.forEach((s, i) => {
    const x = 8 + (i % cols) * cw;
    const y = 8 + Math.floor(i / cols) * ch;
    ctx.fillStyle = '#5e9a46';
    ctx.fillRect(x - 2, y - 2, cw - 4, 132);
    ctx.drawImage(drawSpritesheet(s), x, y);
    text(ctx, (s.outfit + ' ' + s.hair).slice(0, 24), x + 48, y + 133, '#1b1726');
  });
  return { canvas: c, specs };
}

export async function portraitSheet(n = 24) {
  const ppl = (await cast()).slice(0, n - 1);
  const specs = [PLAYER_SPEC, ...ppl.map((p) => lookFor(p.id, p.role, { company: p.company }))];
  const per = 4;
  const cw = 5 * 50 + 10;
  const c = document.createElement('canvas');
  c.width = per * cw;
  c.height = Math.ceil(specs.length / per) * 52 + 4;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ddd0b8';
  ctx.fillRect(0, 0, c.width, c.height);
  specs.forEach((s, i) => {
    const x0 = (i % per) * cw + 4;
    const y = Math.floor(i / per) * 52 + 2;
    MOODS.forEach((m, k) => {
      ctx.fillStyle = k % 2 ? '#c2ae98' : '#c4c7d3';
      ctx.fillRect(x0 + k * 50, y, 48, 48);
      ctx.drawImage(drawPortrait(s, m), x0 + k * 50, y);
    });
  });
  return { canvas: c };
}

// a walk-cycle strip: player and two NPCs, all directions (one row per direction)
export async function walkStrip() {
  const ppl = (await cast()).slice(0, 2);
  const specs = [PLAYER_SPEC, ...ppl.map((p) => lookFor(p.id, p.role, { company: p.company }))];
  const c = document.createElement('canvas');
  c.width = specs.length * (COLS.length * 18 + 6);
  c.height = 4 * 34 + 2;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#9da2b6';
  ctx.fillRect(0, 0, c.width, c.height);
  specs.forEach((s, si) => {
    const sheet = drawSpritesheet(s);
    DIRS.forEach((d, di) => COLS.forEach((col, ci) => {
      ctx.drawImage(sheet, ci * 16, di * 32, 16, 32, si * (COLS.length * 18 + 6) + 2 + ci * 18, 1 + di * 34, 16, 32);
    }));
  });
  return { canvas: c };
}

export async function scene(night = false) {
  const base = '/game/src/assets/';
  const [tj, pj, bj, timg, pimg, bimg] = await Promise.all([
    json(base + 'tiles.json'), json(base + 'props.json'), json(base + 'buildings.json'),
    load(base + 'tiles.png'), load(base + 'props.png'), load(base + 'buildings.png')]);
  const TW = 44;
  const TH = 22;
  const c = document.createElement('canvas');
  c.width = TW * 16;
  c.height = TH * 16;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const hash = (x, y) => (((x * 73856093) ^ (y * 19349663)) >>> 0) % 997;
  const tile = (name, x, y) => {
    let id = tj.tiles[name];
    if (Array.isArray(id)) id = id[hash(x, y) % id.length];
    ctx.drawImage(timg, (id % tj.columns) * 16, Math.floor(id / tj.columns) * 16, 16, 16, x * 16, y * 16, 16, 16);
  };
  // ground
  for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
    let n = hash(x, y) % 9 === 0 ? 'grass_flowers' : 'grass';
    if (y < 9 && hash(x + 3, y) % 5 === 0) n = 'grass_dark';
    if (y === 11) n = 'sidewalk_edge_n';
    if (y === 12) n = 'sidewalk_edge_s';
    if (y === 13) n = 'road_curb_n';
    if (y === 14) n = 'road_line_h';
    if (y === 15) n = 'road';
    if (y === 16) n = 'sidewalk_edge_n';
    if (y === 17) n = 'sidewalk_edge_s';
    if (y >= 18 && x >= 14 && x <= 25) n = (x === 14 || x === 25 || y === 18) ? 'plaza_trim' : 'plaza';
    if (y >= 18 && (x === 5 || x === 6)) n = 'path';
    if (y >= 13 && y <= 15 && (x === 20 || x === 21)) n = 'crosswalk_h';
    tile(n, x, y);
  }
  for (let x = 30; x < 42; x++) tile('hedge', x, 18);
  for (let x = 0; x < 4; x++) tile('fence_h', x, 19);
  for (let x = 36; x < 42; x++) for (let y = 19; y < 22; y++) tile('water', x, y);
  const items = [];
  const prop = (name, x, y) => items.push({ kind: 'p', name, x, y });
  const bld = (name, x) => items.push({ kind: 'b', name, x, y: 176 });
  const bnames = ['lawfirm_a', 'bank_a', 'clinic_a', 'cafe_b', 'insurer_b', 'apartments_a'];
  const labels = { lawfirm_a: 'Corran & Vale', bank_a: 'Larchmont CU', clinic_a: 'Brightwater', cafe_b: 'Cafe', insurer_b: 'Meridian Mutual', apartments_a: '' };
  let bx = 0;
  for (const n of bnames) { bld(n, bx); bx += bj.frames[n].w + 4; }
  // trees behind buildings
  for (let x = 6; x < TW * 16; x += 37) prop(hash(x, 1) % 2 ? 'tree_round' : 'tree_pine', x, 22 + (hash(x, 2) % 8));
  // street furniture
  for (let x = 40; x < TW * 16; x += 112) prop(night ? 'lamp_lit' : 'lamp', x, 205);
  for (let x = 96; x < TW * 16; x += 112) prop(night ? 'lamp_lit' : 'lamp', x, 285);
  prop('bus_stop', 560, 203);
  prop('hydrant', 150, 200);
  prop('mailbox', 244, 200);
  prop('bin', 470, 202);
  prop('car_red_h', 90, 236);
  prop('car_blue_h', 410, 236);
  prop('car_white_h', 640, 252);
  prop('fountain', 312, 336);
  prop('bench', 262, 316);
  prop('bench', 362, 316);
  prop('tree_round', 30, 335);
  prop('tree_round', 168, 330);
  prop('tree_pine', 136, 350);
  prop('bush', 212, 340);
  prop('flower_bed', 440, 340);
  prop('coffee_cart', 470, 330);
  prop('kiosk', 520, 336);
  prop('tree_round', 610, 320);
  prop('bush', 690, 330);
  // people walking
  const ppl = (await cast()).slice(0, 7);
  const specs = [PLAYER_SPEC, ...ppl.map((p) => lookFor(p.id, p.role, { company: p.company }))];
  const spots = [[330, 230, 'up', 3], [60, 200, 'right', 2], [180, 198, 'left', 4], [270, 280, 'down', 2],
    [400, 284, 'left', 5], [520, 200, 'down', 0], [600, 282, 'right', 3], [345, 290, 'down', 1]];
  specs.forEach((s, i) => items.push({ kind: 'h', spec: s, x: spots[i][0], y: spots[i][1], dir: spots[i][2], col: spots[i][3] }));
  items.sort((a, b) => a.y - b.y);
  const lit = [];
  for (const it of items) {
    if (it.kind === 'p') {
      const f = pj.frames[it.name];
      const dx = Math.round(it.x - f.anchor[0] * f.w);
      const dy = Math.round(it.y - f.anchor[1] * f.h);
      ctx.drawImage(pimg, f.x, f.y, f.w, f.h, dx, dy, f.w, f.h);
    } else if (it.kind === 'b') {
      const f = bj.frames[it.name];
      const dy = it.y - f.h;
      ctx.drawImage(bimg, f.x, f.y, f.w, f.h, it.x, dy, f.w, f.h);
      if (f.sign && labels[it.name]) {
        const s = f.sign;
        text(ctx, labels[it.name], it.x + s.x + s.w / 2, dy + s.y + s.h / 2, ['white', 'c4'].includes('x') ? '#1b1726' : '#fbe9a6');
      }
      lit.push({ f: bj.frames[f.windows_lit], x: it.x, y: dy });
    } else {
      const sheet = drawSpritesheet(it.spec);
      ctx.drawImage(sheet, it.col * 16, DIRS.indexOf(it.dir) * 32, 16, 32, it.x - 8, it.y - 31, 16, 32);
    }
  }
  if (night) {
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = '#5a5f9a';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.globalCompositeOperation = 'source-over';
    for (const l of lit) ctx.drawImage(bimg, l.f.x, l.f.y, l.f.w, l.f.h, l.x, l.y, l.f.w, l.f.h);
    for (const it of items) if (it.kind === 'p' && it.name === 'lamp_lit') {
      const f = pj.frames[it.name];
      ctx.drawImage(pimg, f.x, f.y, f.w, f.h, Math.round(it.x - f.anchor[0] * f.w), Math.round(it.y - f.anchor[1] * f.h), f.w, f.h);
    }
  }
  return { canvas: c };
}

window.ART = { peopleSheet, portraitSheet, scene, walkStrip };

// Every badge reward worn by the player: one row per item, the 4 directions x 6 frames side by side.
export async function wardrobeSheet() {
  const { dressSheet, wornSpec } = await import('/game/src/art/cosmetics.js');
  const ITEMS = [['hat', 'beanie'], ['hat', 'headphones'], ['hat', 'cap'], ['hat', 'hardhat'], ['hat', 'crown'], ['face', 'shades'],
    ['back', 'backpack'], ['back', 'cape'], ['ride', 'skateboard'], ['ride', 'hoverboard'], ['avatar', 'chicken'], ['avatar', 'robot'], ['avatar', 'wizard']];
  const looks = [{ label: 'base' }, ...ITEMS.map(([slot, id]) => ({ label: id, worn: { [slot]: id } })),
    { label: 'combo', worn: { hat: 'crown', back: 'cape', ride: 'hoverboard', face: 'shades' } }];
  const n = COLS.length, RH = 45, DW = n * 17 + 4;
  const c = document.createElement('canvas');
  c.width = 4 * DW + 60;
  c.height = looks.length * RH + 2;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#6aa84f';
  ctx.fillRect(0, 0, c.width, c.height);
  looks.forEach((lk, li) => {
    const w = lk.worn || {};
    const sheet = dressSheet(drawSpritesheet(wornSpec(PLAYER_SPEC, w)), w);
    const fh = sheet.height / 4;
    text(ctx, lk.label.slice(0, 14), 28, li * RH + 22, '#1b1726');
    DIRS.forEach((d, di) => COLS.forEach((col, ci) => {
      ctx.drawImage(sheet, ci * 16, di * fh, 16, fh, 58 + di * DW + ci * 17, 1 + li * RH + (42 - fh), 16, fh);
    }));
  });
  return { canvas: c };
}
window.ART.wardrobeSheet = wardrobeSheet;
