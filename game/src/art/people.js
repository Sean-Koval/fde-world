// People: the public face of the character generator in art/people/ (framework-free, no Phaser).
//
//   lookFor(personId, role, opts) -> spec    who they are: a hand-made look for everyone with a name (people/cast.js),
//                                            a steady made-up one for everybody else. Plain JSON, safe to store.
//   drawFrameTo(ctx, spec, dir, anim, frame, x, y)   one 48x80 frame of any movement, any of eight directions
//   drawSpritesheet(spec) -> canvas          the classic sheet: 4 rows (down, left, right, up), idle0-3 and walk0-7
//   drawPortrait(spec, mood) -> canvas       96x96 close-up; mood is any name in EXPRESSIONS or an old mood name
//   portraitURL(spec, mood, opts) -> dataURL cached; opts {eyes: 'open'|'half'|'shut', mouth: 0..3} for live faces
//   PLAYER_SPEC, MOODS, EXPRESSIONS, ANIMS
//
// Art is drawn at two art pixels per world unit: a 48x80 frame covers 24x40 units, feet FOOT pixels above its foot.
// Phaser textures and playing movements in the world: world/people.js. How to use it all: docs/CHARACTERS.md.
import { drawFrame, FW, FH, FOOT, DIR8 } from './people/sheet.js';
import { ANIMS, ANIM_NAMES } from './people/poses.js';
import { drawBust, PSIZE } from './people/portrait.js';
import { EXPRESSIONS, EXPR, MOOD_TO_EXPR } from './people/face.js';
import { CAST } from './people/cast.js';
import { lookFrom, seeded, PLAYER_SPEC, HAIR_STYLES, OUTFITS, ACCESSORIES } from './people/looks.js';

export { PLAYER_SPEC, HAIR_STYLES, OUTFITS, ACCESSORIES, EXPRESSIONS, ANIMS, ANIM_NAMES, DIR8, FOOT, PSIZE };
export const FRAME_W = FW, FRAME_H = FH;
export const DIRS = ['down', 'left', 'right', 'up'];
export const COLS = ['idle0', 'idle1', 'idle2', 'idle3', 'walk0', 'walk1', 'walk2', 'walk3', 'walk4', 'walk5', 'walk6', 'walk7'];
export const IDLE_COLS = [0, 1, 2, 3], WALK_COLS = [4, 5, 6, 7, 8, 9, 10, 11];
export const MOODS = ['neutral', 'talk', 'think', 'happy', 'worried'];

/** Who this is. opts: { company, exec, seed, override }. Named contacts are looked up by company and id first. */
export function lookFor(personId, role = '', opts = {}) {
  const id = String(personId), co = String(opts.company || '');
  const own = CAST[co + '/' + id] || CAST[id];
  const base = own ? lookFrom(own, id, role) : seeded(id, role, opts);
  return Object.assign(base, opts.override || {});
}

function makeCanvas(w, h) {
  if (typeof document !== 'undefined') { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  throw new Error('people.js needs a DOM canvas or OffscreenCanvas');
}
/** Draw frames of one movement and direction side by side on a new canvas. frames defaults to the whole movement. */
export function drawStrip(spec, dir, anim, frames = null) {
  const list = frames || Array.from({ length: (ANIMS[anim] || ANIMS.idle).frames }, (_, i) => i);
  const c = makeCanvas(FW * list.length, FH), ctx = c.getContext('2d'), img = ctx.createImageData(c.width, FH);
  list.forEach((f, i) => drawFrame(img.data, c.width, i * FW, 0, spec || PLAYER_SPEC, dir, anim, f));
  ctx.putImageData(img, 0, 0);
  return c;
}
export function drawFrameTo(ctx, spec, dir, anim, frame, x = 0, y = 0, scale = 1) {
  const c = drawStrip(spec, dir, anim, [frame]);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(c, 0, 0, FW, FH, x, y, FW * scale, FH * scale);
}
export function drawSpritesheet(spec) {
  const c = makeCanvas(FW * COLS.length, FH * 4), ctx = c.getContext('2d'), img = ctx.createImageData(c.width, c.height);
  DIRS.forEach((dir, r) => COLS.forEach((col, i) => drawFrame(img.data, c.width, i * FW, r * FH, spec || PLAYER_SPEC, dir, i < 4 ? 'idle' : 'walk', i < 4 ? i : i - 4)));
  ctx.putImageData(img, 0, 0);
  return c;
}
export function frameIndex(dir, col) { return DIRS.indexOf(dir) * COLS.length + COLS.indexOf(col); }

export const exprName = mood => (EXPR[mood] ? mood : MOOD_TO_EXPR[mood] || 'neutral');
export function drawPortrait(spec, mood = 'neutral', o = {}) {
  const c = makeCanvas(PSIZE, PSIZE), ctx = c.getContext('2d'), img = ctx.createImageData(PSIZE, PSIZE);
  drawBust(img.data, PSIZE, 0, 0, spec || PLAYER_SPEC, exprName(mood), mood === 'talk' && o.mouth == null ? { ...o, mouth: 1 } : o);
  ctx.putImageData(img, 0, 0);
  return c;
}
const urls = new Map(), faces = new Map();
/** A portrait as a data URL. The same person, mood and mouth is drawn once. */
export function portraitURL(spec, mood = 'neutral', o = {}) {
  const sk = JSON.stringify(spec || PLAYER_SPEC), k = `${sk}|${mood}|${o.eyes || ''}|${o.mouth ?? ''}`;
  let u = urls.get(k);
  if (!u) {
    u = drawPortrait(spec, mood, o).toDataURL(); urls.set(k, u); faces.set(u, { spec: spec || PLAYER_SPEC, mood });
    if (urls.size > 900) { const old = urls.keys().next().value; faces.delete(urls.get(old)); urls.delete(old); }
  }
  return u;
}
/** Whose face a portrait URL shows, and in what mood: {spec, mood} or null. Live faces (round/faces.js) use it. */
export const faceOf = url => faces.get(url) || null;
const sheets = new Map();
export function spritesheetFor(spec) { const k = JSON.stringify(spec); if (!sheets.has(k)) { sheets.set(k, drawSpritesheet(spec)); if (sheets.size > 24) sheets.delete(sheets.keys().next().value); } return sheets.get(k); }
