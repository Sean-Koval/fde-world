// Resolves the art owner's atlases (game/src/assets/**, game/src/art/people.js) and falls back, name by name, to
// clearly marked placeholders from placeholder-art.js so the world always runs.
import { placeholderTiles, placeholderProps, placeholderBuildings, placeholderUI, placeholderPeople } from './placeholder-art.js';
import { hash2, makeCanvas } from './util.js';
import { PROFILE, playerSpec, lookKey } from '../core/profile.js';
import { worn as wornItems, wornKey } from '../core/cosmetics.js';
import { dressSheet, wornSpec } from '../art/cosmetics.js';
import { initSeasons } from './seasons.js';
import { queueBuildings, registerBuildings } from './bld3d.js';
import { tramProps } from './tram.js';
import { setDensity } from './density.js';
import { detailSheet, medalTier } from '../art/tailor.js';
import { earnedIds } from '../core/career.js';

// Vite resolves these at build time; files that do not exist simply are not in the map.
const PNG = import.meta.glob('../assets/*.png', { eager: true, query: '?url', import: 'default' });
const JSONS = import.meta.glob('../assets/*.json', { eager: true, import: 'default' });
const PEOPLE = import.meta.glob('../art/people.js');

const KINDS = ['tiles', 'props', 'buildings', 'ui'];
const art = {};
for (const k of KINDS) {
  const url = PNG[`../assets/${k}.png`];
  const json = JSONS[`../assets/${k}.json`];
  art[k] = url && json ? { url, json } : null;
}

export const A = {
  people: placeholderPeople,
  peopleIsPlaceholder: true,
  tilesets: [],          // [{key, firstgid, columns, count, json}]
  frames: {},            // kind -> name -> {key, frame, meta}
  missing: [],           // names that fell back to placeholders (for docs/debug)
  usingArt: {},
};

export async function loadPeopleModule() {
  const loader = PEOPLE['../art/people.js'];
  if (!loader) return;
  try {
    const mod = await loader();
    if (typeof mod.lookFor === 'function' && typeof mod.drawSpritesheet === 'function') {
      A.people = {
        lookFor: mod.lookFor, drawSpritesheet: mod.drawSpritesheet,
        drawPortrait: mod.drawPortrait || placeholderPeople.drawPortrait,
        portraitURL: mod.portraitURL || placeholderPeople.portraitURL,
        DENSITY: mod.DENSITY || 1,
        PLAYER_SPEC: mod.PLAYER_SPEC || placeholderPeople.PLAYER_SPEC, poses: mod.POSES,
      };
      A.peopleIsPlaceholder = false;
    }
  } catch (e) {
    console.warn('[world] people.js failed to load, using placeholder people', e);
  }
}

// Atlases that change with the season load under src_* and become canvas textures (art_*) in buildTextures.
const SEASONAL = ['tiles', 'props', 'buildings'];
export function queueArt(scene) {
  for (const k of KINDS) if (art[k]) scene.load.image((SEASONAL.includes(k) ? 'src_' : 'art_') + k, art[k].url);
  queueBuildings(scene);
}
function canvasFromImage(T, k) {
  if (!T.exists('src_' + k) || T.exists('art_' + k)) return;
  const img = T.get('src_' + k).getSourceImage();
  const [c, ctx] = makeCanvas(img.width, img.height);
  ctx.drawImage(img, 0, 0);
  setDensity(T.addCanvas('art_' + k, c), art[k].json._meta?.density || 1);
  T.remove('src_' + k);
}

function framesOf(json) {
  const src = json.frames || json.buildings || json.sprites || json;
  const out = {};
  for (const [name, f] of Object.entries(src || {})) {
    if (f && typeof f === 'object' && Number.isFinite(f.x) && Number.isFinite(f.y) && f.w > 0 && f.h > 0) out[name] = f;
  }
  return out;
}

export function buildTextures(scene) {
  const T = scene.textures;
  for (const k of SEASONAL) if (art[k]) canvasFromImage(T, k);
  // ---- tiles: art tileset first (gid 0), placeholder tileset after it; names map to the first that has them.
  const ph = placeholderTiles();
  T.addCanvas('ph_tiles', ph.canvas);
  let gid = 1; // gid 0 is avoided on purpose (Tiled-style "empty")
  if (art.tiles && T.exists('art_tiles')) {
    const img = T.get('art_tiles').getSourceImage();
    const cols = art.tiles.json.columns || Math.floor(img.width / 16);
    const count = cols * Math.floor(img.height / 16);
    A.tilesets.push({ key: 'art_tiles', firstgid: 1, columns: cols, count, json: art.tiles.json.tiles || {} });
    gid = 1 + count;
    A.usingArt.tiles = true;
  }
  A.tilesets.push({ key: 'ph_tiles', firstgid: gid, columns: ph.json.columns, count: ph.canvas.width / 16 * ph.canvas.height / 16, json: ph.json.tiles, placeholder: true });

  // ---- atlases
  const builders = { props: placeholderProps, buildings: placeholderBuildings, ui: placeholderUI };
  for (const kind of ['props', 'buildings', 'ui']) {
    A.frames[kind] = {};
    const p = builders[kind]();
    const phKey = 'ph_' + kind;
    const ptex = T.addCanvas(phKey, p.canvas);
    for (const [name, f] of Object.entries(p.frames)) {
      ptex.add(name, 0, f.x, f.y, f.w, f.h);
      A.frames[kind][name] = { key: phKey, frame: name, meta: f, placeholder: true };
    }
    if (art[kind] && T.exists('art_' + kind)) {
      const tex = T.get('art_' + kind);
      if (kind === 'ui') setDensity(tex, art.ui.json._meta?.density || 1);
      const img = tex.source[0];                       // its size in world units, whatever its density
      const frames = framesOf(art[kind].json);
      let n = 0;
      for (const [name, f] of Object.entries(frames)) {
        if (f.x + f.w > img.width || f.y + f.h > img.height) continue;
        tex.add(name, 0, f.x, f.y, f.w, f.h);
        A.frames[kind][name] = { key: 'art_' + kind, frame: name, meta: f, placeholder: false };
        n++;
      }
      A.usingArt[kind] = n > 0;
    }
  }
  Object.assign(A.frames.props = A.frames.props || {}, tramProps(scene)); // the tram stops' shelters, drawn with the tram
  registerBuildings(scene); // the 3D buildings (tools/art/vol) take the place of any flat drawing of the same name
  // glow + particles + misc textures (world-owned, always generated)
  makeFxTextures(scene);
  initSeasons(T, art.tiles?.json?.tiles, A.frames);
}

export function tileGid(name, x = 0, y = 0) {
  for (const ts of A.tilesets) {
    const v = ts.json[name];
    if (v == null) continue;
    const idx = Array.isArray(v) ? v[hash2(x, y) % v.length] : v;
    if (Number.isFinite(idx) && idx < ts.count) return ts.firstgid + idx;
  }
  if (!A.missing.includes('tile:' + name)) A.missing.push('tile:' + name);
  return A.tilesets[A.tilesets.length - 1].firstgid; // first placeholder tile
}
export function tileGidsFor(name) {
  const out = [];
  for (const ts of A.tilesets) { const v = ts.json[name]; if (v == null) continue; for (const i of [].concat(v)) out.push(ts.firstgid + i); break; }
  return out;
}
export function frame(kind, ...names) {
  for (const n of names) { const f = A.frames[kind]?.[n]; if (f && !f.placeholder) return f; }
  for (const n of names) { const f = A.frames[kind]?.[n]; if (f) return f; }
  return null;
}
// anchor helpers: returns {ox, oy} origin for Phaser from meta.anchor (fractions or pixels)
export function originOf(meta, defX = 0.5, defY = 1) {
  const a = meta?.anchor;
  if (!a) return [defX, defY];
  let [ax, ay] = a;
  if (ax > 1 || ay > 1) { ax = ax / meta.w; ay = ay / meta.h; }
  return [ax, ay];
}

// Person textures: one canvas per look, 6x4 frames of 16x32.
const DIRS = ['down', 'left', 'right', 'up'];
// The player's sprite, built from their profile's look (a new texture key per look, so a change shows at once).
export function ensurePlayer(scene) {
  if (A.people.placeholder || A.people.PLAYER_SPEC.placeholder) return ensurePerson(scene, 'ppl_player', A.people.PLAYER_SPEC);
  const { key, spec, dress } = playerLook();
  const level = medalTier(earnedIds().length);
  return ensurePerson(scene, level ? key + '_medal' + level : key, spec, dress, level);
}
// The player's texture key, body spec and how to dress it with what is worn (badge rewards). Also used by the
// Wardrobe preview: playerSheet(w) draws the dressed 96x128 sheet without Phaser.
export function playerLook(w) {
  let spec = playerSpec(A.people.PLAYER_SPEC);
  const key = PROFILE.p ? 'ppl_player_' + lookKey(PROFILE.p.look) : 'ppl_player';
  if (!w) { try { w = wornItems(); } catch (e) { w = {}; } }
  const wk = wornKey(w);
  if (!wk) return { key, spec, dress: null };
  spec = wornSpec(spec, w);
  return { key: key + '__' + wk, spec, dress: base => dressSheet(base, w) };
}
export function playerSheet(w) {
  const { spec, dress } = playerLook(w);
  const base = A.people.drawSpritesheet(spec);
  return dress ? dress(base) : base;
}
// Idle: breathe in and out, blink now and then, glance aside once in a while ([column, ms] pairs, ~5 s loop).
const IDLE_LOOP = [[0, 650], [1, 550], [0, 650], [1, 550], [2, 130], [0, 520], [1, 550], [0, 650], [1, 550], [3, 900], [0, 450], [1, 550]];
const WALK_FPS = 16;   // 8 frames, two steps: about half a second a stride pair, as before
export function ensurePerson(scene, key, spec, dress = null, level = 0) {
  if (!scene.textures.exists(key)) {
    let canvas;
    try { canvas = A.people.drawSpritesheet(spec); } catch (e) { console.warn('[world] drawSpritesheet failed', e); canvas = placeholderPeople.drawSpritesheet(placeholderPeople.lookFor(key)); }
    if (dress) { try { canvas = dress(canvas); } catch (e) { console.warn('[world] dressing the player failed', e); } }
    // people.js may draw its sheet at 2x (docs/ART_CONTRACT.md): canvas.density, or an exported DENSITY, says so.
    // A 1x sheet is tailored to 2x here (art/tailor.js: rounded corners, eye light, lapels, the medal).
    let D = canvas.density || A.people.DENSITY || 1, sheet = canvas;
    if (D === 1) { sheet = detailSheet(canvas, spec, A.people.poses, level, !!dress && !!wornItems().avatar); D = 2; }
    const tex = setDensity(scene.textures.addCanvas(key, sheet), D), cw = sheet.width / D, ch = sheet.height / D;
    // 12 columns (idle0..3, walk0..7) from people.js, 6 (idle0..1, walk0..3) from the placeholder art.
    // A sheet with a ride has taller frames (extra rows on top), so read the frame height from the canvas.
    const cols = Math.max(1, Math.round(cw / 16)), fh = Math.round(ch / 4);
    for (let d = 0; d < 4; d++) for (let p = 0; p < cols; p++) tex.add(d * cols + p, 0, p * 16, d * fh, 16, fh);
    tex.customData.cols = cols;
  }
  const cols = scene.textures.get(key).customData.cols || 6;
  const anims = scene.anims;
  DIRS.forEach((dir, d) => {
    const f = i => ({ key, frame: d * cols + i });
    if (!anims.exists(`${key}_idle_${dir}`)) {
      if (cols >= 12) anims.create({ key: `${key}_idle_${dir}`, frames: IDLE_LOOP.map(([i, ms]) => ({ ...f(i), duration: ms })), frameRate: 2, repeat: -1 });
      else anims.create({ key: `${key}_idle_${dir}`, frames: [0, 1].map(f), frameRate: 2, repeat: -1 });
    }
    if (!anims.exists(`${key}_walk_${dir}`)) {
      if (cols >= 12) anims.create({ key: `${key}_walk_${dir}`, frames: [4, 5, 6, 7, 8, 9, 10, 11].map(f), frameRate: WALK_FPS, repeat: -1 });
      else anims.create({ key: `${key}_walk_${dir}`, frames: [2, 3, 4, 5].map(f), frameRate: 9, repeat: -1 });
    }
  });
  return key;
}
// The walking body sits on the feet: 10x6 at the bottom of the frame, whatever the frame's height.
export function fitFeet(sprite) {
  if (!sprite.body) return sprite;
  const fh = sprite.frame ? sprite.frame.height : 32;
  sprite.body.setSize(10, 6).setOffset(3, fh - 7);
  return sprite;
}
export { DIRS };

function makeFxTextures(scene) {
  const T = scene.textures;
  const radial = (key, size, stops) => {
    if (T.exists(key)) return;
    const [c, ctx] = makeCanvas(size, size);
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    for (const [o, col] of stops) g.addColorStop(o, col);
    ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
    T.addCanvas(key, c);
  };
  radial('fx_glow', 64, [[0, 'rgba(255,220,140,0.95)'], [0.35, 'rgba(255,190,100,0.45)'], [1, 'rgba(255,170,80,0)']]);
  radial('fx_glow_cool', 64, [[0, 'rgba(170,210,255,0.8)'], [0.4, 'rgba(120,170,255,0.3)'], [1, 'rgba(100,150,255,0)']]);
  radial('fx_vignette', 128, [[0, 'rgba(0,0,0,0)'], [0.65, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.55)']]);
  const pix = (key, w, h, draw) => { if (T.exists(key)) return; const [c, ctx] = makeCanvas(w, h); draw(ctx); T.addCanvas(key, c); };
  pix('fx_dust', 3, 3, (ctx) => { ctx.fillStyle = '#e8e0cc'; ctx.fillRect(1, 0, 1, 3); ctx.fillRect(0, 1, 3, 1); });
  pix('fx_dot', 2, 2, (ctx) => { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 2, 2); });
  pix('fx_rain', 1, 6, (ctx) => { ctx.fillStyle = 'rgba(190,210,255,0.7)'; ctx.fillRect(0, 0, 1, 6); });
  pix('fx_leaf', 3, 2, (ctx) => { ctx.fillStyle = '#e0a03f'; ctx.fillRect(0, 0, 3, 1); ctx.fillStyle = '#b9772f'; ctx.fillRect(1, 1, 2, 1); });
  pix('fx_leaf2', 3, 2, (ctx) => { ctx.fillStyle = '#7cbf62'; ctx.fillRect(0, 0, 3, 1); ctx.fillStyle = '#58994b'; ctx.fillRect(1, 1, 2, 1); });
  pix('fx_leaf_red', 3, 2, (ctx) => { ctx.fillStyle = '#dc6b4e'; ctx.fillRect(0, 0, 3, 1); ctx.fillStyle = '#b2463f'; ctx.fillRect(1, 1, 2, 1); });
  pix('fx_leaf_gold', 3, 2, (ctx) => { ctx.fillStyle = '#f5c85a'; ctx.fillRect(0, 0, 3, 1); ctx.fillStyle = '#e89a3c'; ctx.fillRect(1, 1, 2, 1); });
  pix('fx_petal', 2, 2, (ctx) => { ctx.fillStyle = '#f2aebe'; ctx.fillRect(0, 0, 2, 1); ctx.fillStyle = '#d9779a'; ctx.fillRect(1, 1, 1, 1); });
  if (!T.exists('fx_snow')) { // two flakes: 2x2 and 1x1
    const [c, ctx] = makeCanvas(4, 2);
    ctx.fillStyle = '#fbf7ef'; ctx.fillRect(0, 0, 2, 2); ctx.fillRect(3, 0, 1, 1);
    ctx.fillStyle = '#e6e7ec'; ctx.fillRect(1, 1, 1, 1);
    const t = T.addCanvas('fx_snow', c); t.add('big', 0, 0, 0, 2, 2); t.add('small', 0, 3, 0, 1, 1);
  }
  pix('fx_sparkle', 5, 5, (ctx) => { ctx.fillStyle = '#fff6c4'; ctx.fillRect(2, 0, 1, 5); ctx.fillRect(0, 2, 5, 1); ctx.fillStyle = '#ffffff'; ctx.fillRect(2, 2, 1, 1); });
  pix('fx_confetti', 3, 3, (ctx) => { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 3, 3); });
  pix('fx_trail', 4, 4, (ctx) => { ctx.fillStyle = '#ffffff'; ctx.fillRect(1, 0, 2, 4); ctx.fillRect(0, 1, 4, 2); });
  pix('fx_marker', 12, 7, (ctx) => {
    ctx.fillStyle = '#1d1a24'; ctx.fillRect(2, 0, 8, 7); ctx.fillRect(0, 2, 12, 3);
    ctx.fillStyle = '#f2c14e'; ctx.fillRect(3, 1, 6, 5); ctx.fillRect(1, 3, 10, 1); ctx.fillStyle = '#1d1a24'; ctx.fillRect(4, 2, 4, 3); ctx.fillStyle = '#f2c14e'; ctx.fillRect(5, 3, 2, 1);
  });
  pix('fx_arrow', 9, 10, (ctx) => {
    ctx.fillStyle = '#1d1a24'; ctx.fillRect(2, 0, 5, 5); ctx.fillRect(0, 4, 9, 2); ctx.fillRect(1, 6, 7, 1); ctx.fillRect(2, 7, 5, 1); ctx.fillRect(3, 8, 3, 1); ctx.fillRect(4, 9, 1, 1);
    ctx.fillStyle = '#f2c14e'; ctx.fillRect(3, 1, 3, 4); ctx.fillRect(1, 5, 7, 1); ctx.fillRect(2, 6, 5, 1); ctx.fillRect(3, 7, 3, 1); ctx.fillRect(4, 8, 1, 1);
  });
  pix('fx_bird', 7, 4, (ctx) => { ctx.fillStyle = '#2a2a36'; ctx.fillRect(0, 0, 1, 1); ctx.fillRect(1, 1, 2, 1); ctx.fillRect(3, 2, 1, 1); ctx.fillRect(4, 1, 2, 1); ctx.fillRect(6, 0, 1, 1); });
  pix('fx_bird2', 7, 4, (ctx) => { ctx.fillStyle = '#2a2a36'; ctx.fillRect(0, 2, 3, 1); ctx.fillRect(3, 2, 1, 1); ctx.fillRect(4, 2, 3, 1); ctx.fillRect(3, 1, 1, 1); });
  pix('fx_white', 4, 4, (ctx) => { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 4, 4); });
  pix('fx_door', 14, 20, (ctx) => { ctx.fillStyle = '#100c14'; ctx.fillRect(0, 0, 14, 20); ctx.fillStyle = '#2a2230'; ctx.fillRect(1, 1, 12, 18); ctx.fillStyle = '#ffd77a'; ctx.globalAlpha = 0.4; ctx.fillRect(2, 14, 10, 6); });
}
