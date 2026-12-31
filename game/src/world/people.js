// People in the Phaser world: textures, movements and expressions for the figures art/people.js draws.
//
//   ensurePerson(scene, key, spec) -> key      make someone; the texture `key` can be used at once
//   sprite.play(`${key}_walk_left`)            still works for any movement in ANIM_NAMES and any of 8 directions
//   playPerson(sprite, 'talk', 'left')         the same, for a sprite made with a person's key
//   actPerson(sprite, 'wave', { times, then }) play a movement once (or a few times), then go back to standing
//   setExpression(sprite, 'worried')           change the face they wear in the world (null: their own again)
//   stepPerson(sprite, vx, vy, { run })        walk, run, turn and stand from a velocity (the player uses this)
//   canAct(sprite), facePerson(sprite, x, y)
//
// Drawing one person in every movement and direction would be 24 x 8 pictures nobody sees, so each movement and
// direction is its own small strip, drawn the first time it is played and warmed up in spare moments before that.
// Art is 48x80 pixels shown over 24x40 world units, but every frame still says it is 16x32 with the feet at the
// bottom middle, so origins, bodies and anything else that measures a person are the same as they always were.
// Docs: docs/CHARACTERS.md.
import { ANIMS, ANIM_NAMES, DIR8, FRAME_W as FW, FRAME_H as FH } from '../art/people.js';
import { drawFrame } from '../art/people/sheet.js';
import { addArt, refreshArt } from './density.js';

const LOG_W = 16, LOG_H = 32, SCALE = 2;
const OFF_X = -(FW / SCALE - LOG_W) / 2, OFF_Y = LOG_H - FH / SCALE + 1;
export const WALK_FPS = 15, RUN_FPS = 19;       // at the player's own walking and running pace
const WALK_PACE = 74, RUN_PACE = 128;           // world units a second those rates belong to

const who = new Map();          // person key -> { key, spec, tm, look }
const strips = new Map();       // texture key -> { person, anim, dir, next, n, canvas, ctx, img, tex }
const queue = [];               // strips to finish in spare moments
let hooked = null, ticking = false, blank = false, met = 0;
// In the worker that gets places ready (world/ahead) nobody is looked at: people are named there, not drawn.
export const namesOnly = () => { blank = true; };

const baseKey = k => k.split('!')[0];
const texKey = (key, anim, dir) => (anim === 'idle' && dir === 'down' ? key : `${key}~${anim}~${dir}`);
const ANIM_RE = new RegExp(`^(.+)_(${ANIM_NAMES.join('|')})_(${DIR8.join('|')})$`);

function strip(p, anim, dir) {
  const tk = texKey(p.key, anim, dir);
  let s = strips.get(tk);
  if (s) return s;
  const n = ANIMS[anim].frames;
  const canvas = document.createElement('canvas'); canvas.width = FW * n; canvas.height = FH; canvas.density = SCALE;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  s = { tk, p, anim, dir, n, next: 0, canvas, ctx, img: ctx.createImageData(FW, FH), tex: null };
  strips.set(tk, s);
  return s;
}
function drawNext(s) {
  if (blank) { s.next++; return; }
  s.img.data.fill(0);
  try { drawFrame(s.img.data, FW, 0, 0, s.p.spec, s.dir, s.anim, s.next); } catch (e) { console.warn('[people] could not draw', s.tk, e); }
  s.ctx.putImageData(s.img, s.next * FW, 0);
  s.next++;
}
function finish(s) {
  if (s.tex) return s.tex;
  while (s.next < s.n) drawNext(s);
  const tm = s.p.tm;
  if (tm.exists(s.tk)) tm.remove(s.tk);
  const tex = addArt(tm, s.tk, s.canvas);
  // Each frame is 24x40 units of picture that says it is 16x32, with the feet where they always were.
  for (let i = 0; i < s.n; i++) tex.add(i, 0, i * (FW / SCALE), 0, FW / SCALE, FH / SCALE).setTrim(LOG_W, LOG_H, OFF_X, OFF_Y, FW / SCALE, FH / SCALE);
  s.tex = tex; s.img = null;
  return tex;
}
// A strip that is wanted this instant: its first picture stands in for the others until a spare moment draws them, so a
// street full of people is up at once and everyone starts to breathe a moment later.
function first(s) {
  if (s.tex) return s.tex;
  if (blank) return finish(s);
  drawNext(s); const n = s.next, img = s.img;
  for (let i = n; i < s.n; i++) s.ctx.drawImage(s.canvas, 0, 0, FW, FH, i * FW, 0, FW, FH);
  s.next = s.n; finish(s); s.next = n;
  if (n < s.n) { s.img = img; s.rough = true; queue.unshift(s); if (!ticking) { ticking = true; tick(); } }
  return s.tex;
}

// Phaser asks the animation manager for `${key}_walk_left` when a sprite plays it. If that is a movement of
// someone we know and it is not there yet, make it on the spot.
function hook(game) {
  if (hooked === game) return;
  hooked = game;
  const am = game.anims, get = am.get.bind(am), exists = am.exists.bind(am);
  let making = false;   // the manager looks a key up again while it creates it
  const make = (k) => {
    if (making || typeof k !== 'string' || exists(k)) return;
    const m = ANIM_RE.exec(k), p = m && who.get(m[1]);
    if (!p) return;
    making = true; try { makeAnim(am, p, m[2], m[3], k); } finally { making = false; }
  };
  am.get = (k) => { make(k); return get(k); };
  am.exists = (k) => { if (exists(k) || making) return exists(k); const m = typeof k === 'string' && ANIM_RE.exec(k); return !!(m && who.has(m[1])); };
}
function makeAnim(am, p, anim, dir, k) {
  const a = ANIMS[anim], s = strip(p, anim, dir);
  // Someone in the street can start with one picture and get the rest a moment later: a crowd reaching for umbrellas
  // in the same frame used to cost up to 40 ms.
  if (p.soft) first(s); else finish(s);
  const f = (i, ms) => (ms ? { key: s.tk, frame: i, duration: ms } : { key: s.tk, frame: i });
  const frames = a.ms ? a.ms.map(([i, ms]) => f(i, ms)) : Array.from({ length: a.frames }, (_, i) => f(i));
  const rate = anim === 'walk' || anim === 'brollywalk' ? WALK_FPS : anim === 'run' ? RUN_FPS : a.fps || 8;
  am.create({ key: k, frames, frameRate: rate, repeat: a.loop === false ? 0 : -1 });
}

// Spare moments: a few milliseconds a frame until every strip that was asked for is drawn.
function warm(p, anims, dirs, front = false) {
  if (blank) return;
  for (const an of anims) for (const d of dirs) { const s = strip(p, an, d); if (!s.tex && !queue.includes(s)) { if (front) queue.unshift(s); else queue.push(s); } }
  if (!ticking && queue.length) { ticking = true; tick(); }
}
const later = typeof requestIdleCallback === 'function' ? fn => requestIdleCallback(fn, { timeout: 120 }) : fn => setTimeout(fn, 16);
function tick() {
  later((dl) => {
    const t0 = performance.now(), room = Math.max(2, Math.min(7, dl && dl.timeRemaining ? dl.timeRemaining() - 1 : 3));
    while (queue.length && performance.now() - t0 < room) {
      const s = queue[0];
      if ((s.tex && !s.rough) || !who.has(s.p.key)) { queue.shift(); continue; }
      if (s.next < s.n) { if (s.rough) s.ctx.clearRect(s.next * FW, 0, FW, FH); drawNext(s); continue; }
      queue.shift();
      try { if (s.rough) { s.rough = false; s.img = null; refreshArt(s.tex); } else finish(s); } catch (e) { /* the game has gone */ }
    }
    if (queue.length) tick(); else ticking = false;
  });
}

const CARD = ['down', 'left', 'right', 'up'];
/** Someone in the background who only ever does one thing: nothing is drawn for them but that movement (and `rest`, when
 *  there is time). Returns the texture once it is ready to show, null until then: ask again next frame. */
export function bystander(scene, key, spec, anim, dir, rest = null) {
  hook(scene.sys.game); let p = who.get(key); const tk = texKey(key, anim, dir);
  if (p && strips.get(tk)?.tex && !scene.textures.exists(tk)) { forget(key); p = null; }
  if (!p) { p = { key, spec: spec(), tm: scene.textures, at: ++met }; who.set(key, p); warm(p, [anim], [dir], true); if (rest) warm(p, [rest], [dir]); }
  return strips.get(tk)?.tex ? tk : null;
}
export const isDrawn = (key, anim, dir) => !!strips.get(texKey(key, anim, dir))?.tex;
/** Make a person. opts.warm: which movements to get ready in spare moments ('walk' and 'idle' in 4 directions by
 *  default). */
export function ensurePerson(scene, key, spec, opts = null) {
  const game = scene.sys.game; hook(game);
  let p = who.get(key);
  if (p && !scene.textures.exists(key)) { forget(key); p = null; }
  if (!p) {
    p = { key, spec, tm: scene.textures };
    who.set(key, p);
    first(strip(p, 'idle', 'down'));
  }
  p.at = ++met;
  const o = opts && typeof opts === 'object' ? opts : {};
  if (o.soft) p.soft = true;
  warm(p, o.warm || ['walk', 'idle'], o.dirs || CARD);
  return key;
}
// The player changes clothes, so their old looks are dropped once a few newer ones exist.
const looks = [];
export function ensurePlayerPerson(scene, key, spec) {
  ensurePerson(scene, key, spec, { warm: ['walk', 'idle', 'run'], dirs: DIR8 });
  const i = looks.indexOf(key); if (i >= 0) looks.splice(i, 1);
  looks.push(key);
  while (looks.length > 5) {
    const old = looks.shift();
    const used = scene.game.scene.scenes.some(sc => sc.children && sc.children.list.some(o => o.texture && o.texture.key.split(/[~!]/)[0] === old));
    if (!used) for (const k of [...who.keys()]) if (baseKey(k) === old) forget(k);
  }
  return key;
}
/** Drop everything drawn for a person. Only for keys nothing on screen uses. */
export function forget(key) {
  const p = who.get(key); if (!p) return;
  who.delete(key);
  for (const [tk, s] of strips) if (s.p === p) { strips.delete(tk); if (s.tex && p.tm.exists(tk)) p.tm.remove(tk); }
  const am = hooked && hooked.anims;
  if (am) for (const a of ANIM_NAMES) for (const d of DIR8) { const k = `${key}_${a}_${d}`; if (am.anims.has(k)) am.remove(k); }
}
/** Let go of people met inside companies, but for the `keep` met last and anyone still on a stage. Answers how many went. */
export function forgetMet(game, prefix = 'ppl_o_', keep = 30) {
  const shown = new Set(game.scene.scenes.flatMap(sc => (sc.children ? sc.children.list : [])).map(o => o.texture && baseKey(o.texture.key.split('~')[0])));
  const old = [...who.values()].filter(p => p.key.startsWith(prefix) && !p.key.includes('!')).sort((a, b) => (b.at || 0) - (a.at || 0)).slice(keep).filter(p => !shown.has(p.key));
  for (const p of old) for (const k of [...who.keys()]) if (baseKey(k) === p.key) forget(k);
  return old.length;
}
export const personOf = key => who.get(key) || null;

// Which person a sprite shows, whatever strip it is on. A face put on with setExpression keeps the same person.
export function keyOf(sprite) {
  if (!sprite || !sprite.anims || !sprite.scene) return null;   // they have left: every call below does nothing
  const t = sprite.texture && sprite.texture.key; if (!t) return null;
  const k = t.split('~')[0], p = sprite.personKey;
  if (p && baseKey(p) === baseKey(k) && who.has(p)) return p;   // (a new texture means new clothes: go by that)
  return who.has(k) ? k : null;
}
export const canAct = sprite => !!keyOf(sprite);

const nowPlaying = sprite => { const m = sprite.anims && sprite.anims.currentAnim && ANIM_RE.exec(sprite.anims.currentAnim.key); return m ? { key: m[1], anim: m[2], dir: m[3] } : null; };
/** The direction a sprite is facing now. */
export const facingOf = sprite => (nowPlaying(sprite) || {}).dir || sprite.personDir || 'down';

/** Play a movement (looping if it loops). dir defaults to the way they already face. Returns the sprite. */
export function playPerson(sprite, anim = 'idle', dir = null, { restart = false, speed = 1 } = {}) {
  const k = keyOf(sprite); if (!k || !ANIMS[anim]) return sprite;
  const d = DIR8.includes(dir) ? dir : facingOf(sprite), id = `${k}_${anim}_${d}`;
  sprite.personDir = d;
  if (restart || !sprite.anims.currentAnim || sprite.anims.currentAnim.key !== id || !sprite.anims.isPlaying) sprite.play(id, false);
  sprite.anims.timeScale = speed;
  return sprite;
}
/**
 * Play a movement for a while and then stand (or do `next`). Loops are played `times` rounds.
 * Resolves true when it ran to its end, false when something else interrupted it.
 */
export function actPerson(sprite, anim, { dir = null, times = 1, next = 'idle', then = null, speed = 1 } = {}) {
  const k = keyOf(sprite); if (!k || !ANIMS[anim]) return Promise.resolve(false);
  const d = DIR8.includes(dir) ? dir : facingOf(sprite);
  sprite.personDir = d;
  const a = ANIMS[anim], one = a.ms ? a.ms.reduce((t, [, ms]) => t + ms, 0) : (a.frames / (a.fps || 8)) * 1000;
  const id = `${k}_${anim}_${d}`, token = sprite.personAct = (sprite.personAct || 0) + 1;
  sprite.play({ key: id, repeat: Math.max(0, times - 1) }); sprite.anims.timeScale = speed;
  return new Promise((done) => {
    setTimeout(() => {
      const mine = sprite.active && sprite.personAct === token && sprite.anims && sprite.anims.currentAnim && sprite.anims.currentAnim.key === id;
      if (mine) { if (next) playPerson(sprite, next, d); then?.(sprite); }
      done(!!mine);
    }, (one * times) / speed + 20);
  });
}
/** Wear another face in the world: any name in EXPRESSIONS, or null for their own. Keeps the movement going. */
export function setExpression(sprite, expr = null) {
  const k = keyOf(sprite); if (!k) return sprite;
  const base = baseKey(k), p = who.get(base), nk = expr ? `${base}!${expr}` : base;
  if (nk === k || !p) return sprite;
  if (!who.has(nk)) { const q = { key: nk, spec: { ...p.spec, rest: expr }, tm: p.tm }; who.set(nk, q); finish(strip(q, 'idle', 'down')); }
  const cur = nowPlaying(sprite), at = sprite.anims.currentFrame ? sprite.anims.currentFrame.index - 1 : 0, ts = sprite.anims.timeScale;
  sprite.personKey = nk;
  if (cur) { sprite.play({ key: `${nk}_${cur.anim}_${cur.dir}`, startFrame: at }); sprite.anims.timeScale = ts; } else sprite.setTexture(nk, 0);
  return sprite;
}

/* ---------- directions and walking ---------- */
const RING = ['right', 'downright', 'down', 'downleft', 'left', 'upleft', 'up', 'upright'];
const ANG = Object.fromEntries(RING.map((d, i) => [d, i * 45]));
const turn = (a, b) => ((b - a + 540) % 360) - 180;
/** The direction (of 8) nearest a movement. cur makes it a little sticky, so nobody flickers between two. */
export function dir8(dx, dy, cur = null) {
  const a = (Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360;
  if (cur && Math.abs(turn(ANG[cur] ?? 0, a)) < 31) return cur;
  return RING[Math.round(a / 45) % 8];
}
/** The nearest of the four plain directions, for code that only knows those. */
export function dir4(d, cur = 'down') {
  if (CARD.includes(d)) return d;
  const [v, h] = d.startsWith('up') ? ['up', d.slice(2)] : ['down', d.slice(4)];
  return cur === v || cur === h ? cur : h;
}
/** Turn someone standing towards a point in the world. */
export function facePerson(sprite, x, y, anim = 'idle') { return playPerson(sprite, anim, dir8(x - sprite.x, y - sprite.y)); }

const FIDGET = ['think', 'phone', 'idle', 'cross'];
/**
 * Move someone's feet to match a velocity (world units a second). Call it every frame. They turn through the
 * directions in between, keep the same foot forward when they turn, break into a run above a jog, and after a
 * long stand find something to do with their hands. Returns the direction shown (of 8).
 */
export function stepPerson(sprite, vx, vy, { run = false, dt = 1 / 60, face = null, still = false, fidget = true } = {}) {
  const k = keyOf(sprite); if (!k) return 'down';
  const spd = Math.hypot(vx, vy), g = sprite.gait || (sprite.gait = { dir: facingOf(sprite), t: 0, idle: 0, next: 14, off: 0 });
  const now = nowPlaying(sprite);
  if (now && now.key === k && !g.turning) g.dir = now.dir;
  const moving = spd > 10, want = moving ? dir8(vx, vy, g.dir) : (face || g.dir);
  g.t -= dt;
  if (want !== g.dir && g.t <= 0) {
    const d = turn(ANG[g.dir], ANG[want]);
    if (still || Math.abs(d) <= 45) g.dir = want;
    else { g.dir = RING[(Math.round(ANG[g.dir] / 45) + Math.sign(d) + 8) % 8]; g.t = 0.035; }
  }
  g.turning = want !== g.dir;
  sprite.personDir = g.dir;
  let anim = 'idle', ts = 1;
  if (moving) {
    g.idle = 0; g.next = 14; g.fid = null;
    const jog = run && spd > 95;
    anim = jog ? 'run' : 'walk';
    ts = Math.max(0.55, spd / (jog ? RUN_PACE : WALK_PACE));
  } else {
    // someone gave them something to do (a wave, a dance): leave them to it
    if (now && now.key === k && !['walk', 'run', 'idle', 'ride', 'rideidle'].includes(now.anim) && !g.fid && sprite.anims.isPlaying) return g.dir;
    g.idle += dt;
    if (fidget && !still && g.idle > g.next) {
      g.fid = g.fid ? null : FIDGET[(Math.random() * FIDGET.length) | 0];
      g.next = g.idle + (g.fid ? 6 : 10 + Math.random() * 10);
    }
    if (g.fid) anim = g.fid;
  }
  const id = `${k}_${anim}_${g.dir}`;
  if (!now || `${now.key}_${now.anim}_${now.dir}` !== id) {
    const gaits = now && (now.anim === 'walk' || now.anim === 'run') && (anim === 'walk' || anim === 'run');
    const at = gaits && sprite.anims.currentFrame ? sprite.anims.currentFrame.index - 1 : 0;
    sprite.play(at ? { key: id, startFrame: at } : id, true);
  }
  sprite.anims.timeScale = ts;
  return g.dir;
}

// The walking body sits on the feet: 10x6 at the bottom of the figure.
export function fitFeet(sprite) {
  if (sprite.body) sprite.body.setSize(10, 6).setOffset(3, LOG_H - 7);
  return sprite;
}
export const PERSON_DIRS = CARD;
