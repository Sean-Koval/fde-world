// Resolves the art owner's atlases (game/src/assets/**, game/src/art/people.js) and falls back, name by name, to
// clearly marked placeholders from placeholder-art.js so the world always runs.
import { placeholderTiles, placeholderProps, placeholderBuildings, placeholderUI, placeholderPeople } from './placeholder-art.js';
import { hash2, makeCanvas } from './util.js';
import { PROFILE, playerSpec, lookKey } from '../core/profile.js';
import { worn as wornItems, wornKey } from '../core/cosmetics.js';
import { pinnedLook } from '../core/medals.js';
import { wornSpec } from '../art/cosmetics.js';
import { ensurePerson as ensureFigure, ensurePlayerPerson, fitFeet, PERSON_DIRS as DIRS } from './people.js';
import { initSeasons } from './seasons.js';
import { buildingPics, SHEETS, registerBuildings } from './bld3d.js';
import { picTexture } from './pics.js';
import { sheets } from './mapicons.js';
import { world } from './state.js';
import { tramProps } from './tram.js';
import { setDensity, artCanvas, addArt } from './density.js';

// Vite resolves these at build time; files that do not exist simply are not in the map.
// The sheet of flat buildings (buildings.png) stays out of the page: every building in the game has a 3D model (bld3d.js).
const PNG = import.meta.glob(['../assets/*.png', '!../assets/buildings.png'], { eager: true, query: '?url', import: 'default' });
const JSONS = import.meta.glob(['../assets/*.json', '!../assets/buildings.json'], { eager: true, import: 'default' });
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
        PLAYER_SPEC: mod.PLAYER_SPEC || placeholderPeople.PLAYER_SPEC, placeholder: false,
      };
      A.peopleIsPlaceholder = false;
    }
  } catch (e) {
    console.warn('[world] people.js failed to load, using placeholder people', e);
  }
}

// Atlases that change with the season load under src_* and become canvas textures (art_*) in buildTextures.
const SEASONAL = ['tiles', 'props', 'buildings'];
// Everything the first street is drawn from, all at once. place: 'city' or 'park'.
export function loadArt(scene, place) {
  const T = scene.textures;
  return Promise.all([...KINDS.filter((k) => art[k]).map((k) => picTexture(T, (SEASONAL.includes(k) ? 'src_' : 'art_') + k, art[k].url)), ...buildingPics(place).map(([k, url]) => picTexture(T, k, url))]);
}
// The rest of the buildings: Harbor Park's, the side areas', the homes and shops. Fetched behind the first street; anything
// that shows them waits for this.
let rest = null;
export const allArt = (T) => (rest ||= Promise.all(SHEETS.map(([k, url]) => picTexture(T, k, url))).then(() => { registerBuildings({ textures: T }); }));
sheets.fetch = () => allArt(world.game.textures);
// Every picture file: [[key, url]], for the worker that paints places ahead (world/ahead).
export const artFiles = () => [...KINDS.filter((k) => art[k]).map((k) => [(SEASONAL.includes(k) ? 'src_' : 'art_') + k, art[k].url]), ...SHEETS];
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
  A.usingArt.buildings = registerBuildings(scene) > 0; // the 3D buildings (tools/art/vol); a style without a model keeps its placeholder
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

// People: textures and movements live in world/people.js. Kept exported here for the code that always found them here.
// The player's sprite, built from their profile's look (a new texture key per look, so a change shows at once).
export function ensurePlayer(scene) {
  if (A.people.placeholder || A.people.PLAYER_SPEC.placeholder) return placeholderPerson(scene, 'ppl_player', A.people.PLAYER_SPEC);
  const { key, spec } = playerLook();
  return ensurePlayerPerson(scene, key, spec);
}
// The player's texture key and the look to draw: their profile plus whatever they are wearing (w, or what is worn now).
export function playerLook(w) {
  const spec = playerSpec(A.people.PLAYER_SPEC);
  const key = PROFILE.p ? 'ppl_player_' + lookKey(PROFILE.p.look) : 'ppl_player';
  if (!w) { try { w = wornItems(); } catch (e) { w = {}; } }
  if (!w.medals) { try { w = { ...w, medals: pinnedLook() }; } catch (e) { /* no medals yet */ } }
  const wk = wornKey(w);
  return wk ? { key: key + '__' + wk.replace(/[~!]/g, ''), spec: wornSpec(spec, w) } : { key, spec };
}
export function playerSheet(w) { return A.people.drawSpritesheet(playerLook(w).spec); }
export function ensurePerson(scene, key, spec, opts = null) {
  return A.people.placeholder ? placeholderPerson(scene, key, spec) : ensureFigure(scene, key, spec, opts);
}
// Stand-in figures, only when art/people.js is missing: one sheet of 6x4 frames of 16x32.
function placeholderPerson(scene, key, spec) {
  if (!scene.textures.exists(key)) {
    const tex = scene.textures.addCanvas(key, placeholderPeople.drawSpritesheet(spec || placeholderPeople.lookFor(key)));
    for (let d = 0; d < 4; d++) for (let p = 0; p < 6; p++) tex.add(d * 6 + p, 0, p * 16, d * 32, 16, 32);
  }
  DIRS.forEach((dir, d) => {
    const f = i => ({ key, frame: d * 6 + i }), am = scene.anims;
    if (!am.exists(`${key}_idle_${dir}`)) am.create({ key: `${key}_idle_${dir}`, frames: [0, 1].map(f), frameRate: 2, repeat: -1 });
    if (!am.exists(`${key}_walk_${dir}`)) am.create({ key: `${key}_walk_${dir}`, frames: [2, 3, 4, 5].map(f), frameRate: 9, repeat: -1 });
  });
  return key;
}
export { DIRS, fitFeet };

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
  pix('fx_dot', 2, 2, (ctx) => { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 2, 2); });
  // what drifts, falls and flies: small pictures at the art's own density, one letter to an art pixel
  const fine = (key, rows, pal) => {
    if (T.exists(key)) return; const [c, ctx] = artCanvas(rows[0].length / 2, rows.length / 2);
    rows.forEach((r, y) => [...r].forEach((ch, x) => { if (pal[ch]) { ctx.fillStyle = pal[ch]; ctx.fillRect(x, y, 1, 1); } })); addArt(T, key, c); return T.get(key);
  };
  fine('fx_dust', ['..aa..', '.abba.', 'abbbba', 'abbbca', '.acca.', '..aa..'], { a: 'rgba(214,200,172,0.55)', b: 'rgba(240,232,212,0.8)', c: 'rgba(196,180,152,0.7)' });
  fine('fx_rain', ['....a', '....a', '....a', '...ab', '...b.', '...b.', '...b.', '..ab.', '..b..', '..b..', '..b..', '.ab..', '.b...', '.b...', '.c...', 'ac...', 'c....', 'c....'], { a: 'rgba(200,222,255,0.35)', b: 'rgba(206,226,255,0.75)', c: 'rgba(240,248,255,0.95)' });
  // a drop landing: a crown, then a ring that opens
  fine('fx_splash0', ['..........', '...c..c...', '..c.cc.c..', '....cc....', '..........'], { c: 'rgba(240,248,255,0.95)' });
  fine('fx_splash1', ['..c....c..', '..........', '..bbccbb..', '.b......b.', '..bbbbbb..'], { b: 'rgba(206,226,255,0.6)', c: 'rgba(240,248,255,0.9)' });
  fine('fx_splash2', ['..........', '..bb..bb..', 'b........b', 'b........b', '..bb..bb..'], { b: 'rgba(206,226,255,0.4)' });
  const LEAF = ['..aa..d.', '.abbad..', 'abbdbba.', 'abdbbbba', '.dbbcca.', 'd.accc..', '...aa...', '........'];
  for (const [key, a, b, c, d] of [['fx_leaf', '#d08a34', '#eeb350', '#b9772f', '#8d5a2a'], ['fx_leaf2', '#5a9c48', '#8fcb68', '#4c8a3a', '#2f6b3f'], ['fx_leaf_red', '#b2463f', '#e4755a', '#8a2f38', '#5a2834'], ['fx_leaf_gold', '#e89a3c', '#ffdc78', '#c98526', '#8d5a2a']]) fine(key, LEAF, { a, b, c, d });
  fine('fx_petal', ['.aa.', 'abba', 'abbc', '.cc.'], { a: '#f2aebe', b: '#ffd9e2', c: '#d9779a' });
  { const t = fine('fx_snow', ['.a..a...', '..ab....', 'aabbaa.b', '.abba...', '.a..a...', '........'], { a: 'rgba(230,238,250,0.85)', b: '#ffffff' }); if (t) { t.add('big', 0, 0, 0, 3, 3); t.add('small', 0, 3.5, 1, 0.5, 0.5); } } // two flakes: a crystal and a speck
  fine('fx_sparkle', ['....aa....', '....bb....', '....bb....', '...abba...', 'abbbwwbbba', 'abbbwwbbba', '...abba...', '....bb....', '....bb....', '....aa....'], { a: 'rgba(255,238,160,0.6)', b: '#fff6c4', w: '#ffffff' });
  fine('fx_arrow', ['....kkkkkkkkkk....', '....kwwwwwwwyk....', '....kwyyyyyyok....', '....kwyyyyyyok....', '....kwyyyyyyok....', '....kwyyyyyyok....', '....kwyyyyyyok....', 'kkkkkwyyyyyyokkkkk', 'kwwwwwyyyyyyyyyyok', '.kwyyyyyyyyyyyyok.', '..kwyyyyyyyyyyok..', '...kwyyyyyyyyok...', '....kwyyyyyyok....', '.....kwyyyyok.....', '......kwyyok......', '.......kwok.......', '........kk........', '..................'], { k: '#1d1a24', w: '#ffeaa6', y: '#f5c85a', o: '#cf8a2c' });
  fine('fx_bird', ['b............b', 'bb..........bb', '.bbb......bbb.', '..abbb..bbba..', '...aabbbbaa...', '.....bbbb.....', '......ww......', '..............'], { a: '#4a5068', b: '#2b2f42', w: '#a7adc2' });
  fine('fx_bird2', ['..............', '..............', '.....bbbb.....', '.bbbbbbbbbbbb.', 'bbaaabbbbaaabb', 'b.....ww.....b', '..............', '..............'], { a: '#4a5068', b: '#2b2f42', w: '#a7adc2' });
  pix('fx_confetti', 3, 3, (ctx) => { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 3, 3); });
  pix('fx_trail', 4, 4, (ctx) => { ctx.fillStyle = '#ffffff'; ctx.fillRect(1, 0, 2, 4); ctx.fillRect(0, 1, 4, 2); });
  pix('fx_marker', 12, 7, (ctx) => {
    ctx.fillStyle = '#1d1a24'; ctx.fillRect(2, 0, 8, 7); ctx.fillRect(0, 2, 12, 3);
    ctx.fillStyle = '#f2c14e'; ctx.fillRect(3, 1, 6, 5); ctx.fillRect(1, 3, 10, 1); ctx.fillStyle = '#1d1a24'; ctx.fillRect(4, 2, 4, 3); ctx.fillStyle = '#f2c14e'; ctx.fillRect(5, 3, 2, 1);
  });
  pix('fx_white', 4, 4, (ctx) => { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 4, 4); });
  pix('fx_door', 14, 20, (ctx) => { ctx.fillStyle = '#100c14'; ctx.fillRect(0, 0, 14, 20); ctx.fillStyle = '#2a2230'; ctx.fillRect(1, 1, 12, 18); ctx.fillStyle = '#ffd77a'; ctx.globalAlpha = 0.4; ctx.fillRect(2, 14, 10, 6); });
}
