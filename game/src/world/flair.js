// Badge rewards in the world: auras and trails that follow the player, emotes (number keys 1-7, or the
// Wardrobe and the emote button), restyling the sprite when the outfit changes, ride speed, and the toast
// when a new reward unlocks. attachFlair(scene) is called once per scene that has a player.
import Phaser from 'phaser';
import { bus } from '../bus.js';
import { world } from './state.js';
import { keysTaken } from './held.js';
import { ensurePlayer, playerSheet, fitFeet } from './assets.js';
import { actPerson, facingOf, setExpression } from './people.js';
import { freshMedals, noticeLine } from '../core/medals.js';
import { awardMoment, awardShowing } from '../round/award.js';
import { worn, onWardrobe, EMOTES, ITEMS, isUnlocked, itemById, freshUnlocks, unlockToast, equip, unequip, setWorn, _forceAll } from '../core/cosmetics.js';
import { iconRows, ICON_COLORS } from '../art/cosmetics.js';
import { makeCanvas } from './util.js';
import { sfx } from '../audio/audio.js';

const isTyping = (t) => t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable || t.tagName === 'SELECT');
export const RIDE_SPEED = { skateboard: 1.25, scooter: 1.35, hoverboard: 1.45 };
// The emote on each number key, in ladder order.
export const EMOTE_KEYS = EMOTES.map(e => e.id);

// Bubble textures: a white speech bubble with the 9x9 icon inside (15x15 plus a tail).
function ensureEmoteTex(scene, id) {
  const key = 'emote_' + id;
  if (scene.textures.exists(key)) return key;
  const rows = iconRows(id); if (!rows) return null;
  const [c, ctx] = makeCanvas(15, 18);
  ctx.fillStyle = '#1b1726';
  ctx.fillRect(1, 0, 13, 15); ctx.fillRect(0, 1, 15, 13); ctx.fillRect(6, 15, 3, 1); ctx.fillRect(7, 16, 1, 1);
  ctx.fillStyle = '#fbf7ef';
  ctx.fillRect(1, 1, 13, 13); ctx.fillRect(7, 14, 1, 1);
  rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) { const col = ICON_COLORS[row[x]]; if (col) { ctx.fillStyle = col; ctx.fillRect(3 + x, 3 + y, 1, 1); } } });
  scene.textures.addCanvas(key, c);
  return key;
}
function ensureRainbowTex(scene) {
  if (scene.textures.exists('fx_rainbow')) return;
  const [c, ctx] = makeCanvas(2, 6);
  ['#dc6b4e', '#f5c85a', '#a6cf62', '#3fae9c', '#6db1dc', '#8c5aa0'].forEach((col, i) => { ctx.fillStyle = col; ctx.fillRect(0, i, 2, 1); });
  scene.textures.addCanvas('fx_rainbow', c);
}

let unlockTimer = null;
// Checks for new rewards every few seconds (badges are earned in rounds, drills, the Spire and the Yard).
export function startUnlockWatch() {
  if (unlockTimer || typeof window === 'undefined') return;
  const tick = () => {
    try {
      // Under a menu nobody would see it, in a round it would cover the page, and a talk comes first: it waits for the street.
      if (!world.hud || world.paused || keysTaken() || document.body.classList.contains('in-round') || document.querySelector('#speech .sp-bubble .go')) return;
      const md = freshMedals();
      if (md.items.length) { awardMoment(md.items); bus.emit('medal:earned', { ids: md.items.map(i => i.id) }); return; }
      if (awardShowing()) return; // the card says what it opened; its rewards after it
      const r = freshUnlocks();
      const msg = unlockToast(r);
      if (msg) { world.hud.toast(msg, 4200); bus.emit('wardrobe:unlocked', { ids: r.items.map(i => i.id) }); }
    } catch (e) { /* a bad save never breaks the city */ }
  };
  setTimeout(tick, 6000);
  unlockTimer = setInterval(tick, 4000);
}

export function attachFlair(scene, opts = {}) {
  const mode = opts.mode || 'city';
  const F = { aura: null, trail: null, parts: [], lastX: null, lastY: null, dist: 0, emote: null, body: null };
  ensureRainbowTex(scene);
  const player = () => (scene.player && scene.player.active ? scene.player : null);

  const clearParts = () => { F.parts.forEach(o => o && o.destroy && o.destroy()); F.parts = []; };
  const build = () => {
    clearParts();
    const w = worn();
    F.aura = w.aura || null; F.trail = w.trail || null;
    world.ride = RIDE_SPEED[w.ride] || 1;
    const p = player(); if (!p) return;
    const quiet = world.reducedMotion;
    if (F.aura === 'glow' || F.aura === 'golden') {
      const tint = F.aura === 'glow' ? 0x7dff8a : 0xffd45a;
      const back = scene.add.image(p.x, p.y, 'fx_glow').setTint(tint).setAlpha(0.55).setScale(0.62, 0.78);
      const front = scene.add.image(p.x, p.y, 'fx_glow').setTint(tint).setAlpha(0.22).setScale(0.42, 0.6).setBlendMode(Phaser.BlendModes.ADD);
      back.flair = 'back'; front.flair = 'front';
      F.parts.push(back, front);
      if (!quiet) scene.tweens.add({ targets: [back, front], alpha: { from: F.aura === 'glow' ? 0.35 : 0.4, to: F.aura === 'glow' ? 0.7 : 0.75 }, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
    if (!quiet && (F.aura === 'sparkle' || F.aura === 'golden')) {
      const gold = F.aura === 'golden';
      const em = scene.add.particles(0, 0, gold ? 'fx_dot' : 'fx_sparkle', {
        lifespan: gold ? 1300 : 900, frequency: gold ? 110 : 150, quantity: 1,
        x: { min: -9, max: 9 }, y: { min: -26, max: -2 },
        speedY: gold ? { min: -16, max: -8 } : { min: -6, max: 4 }, speedX: { min: -4, max: 4 },
        scale: gold ? { start: 0.9, end: 0.2 } : { start: 0.8, end: 0 }, alpha: { start: 1, end: 0 },
        tint: gold ? [0xffe38a, 0xf5c85a, 0xffffff] : [0xffffff, 0x8fdcc3, 0xb6e1f0, 0xfbe9a6],
      });
      em.startFollow(p); em.flair = 'follow';
      F.parts.push(em);
    }
  };
  const restyle = () => {
    if (typeof scene.restylePlayer === 'function') scene.restylePlayer();
    else {
      const p = player(); if (!p || !scene.pkey || mode === 'office') return;
      const key = ensurePlayer(scene); if (key === scene.pkey) return;
      const walking = p.anims && p.anims.currentAnim && /_walk_/.test(p.anims.currentAnim.key);
      scene.pkey = key; p.setTexture(key, 0); fitFeet(p); p.play(`${key}_${walking ? 'walk' : 'idle'}_${scene.facing || 'down'}`, true);
    }
    build();
  };

  // trail pieces
  const drop = (p, moving) => {
    if (!F.trail || world.reducedMotion || !moving) return;
    if (F.trail === 'footprints') {
      if (F.dist < 9) return; F.dist = 0;
      const side = (F.step = !F.step) ? -2 : 2;
      const s = scene.add.image(p.x + side, p.y - 1, 'fx_dot').setTint(0x8fdcc3).setAlpha(0.9).setScale(1.2, 0.8).setDepth(p.y - 30);
      scene.tweens.add({ targets: s, alpha: 0, duration: 1400, ease: 'Quad.easeIn', onComplete: () => s.destroy() });
    } else if (F.trail === 'rainbow') {
      if (F.dist < 2) return; F.dist = 0;
      // A ribbon with a slow wave in it, thinning as it fades, and now and then a star off the tail.
      const wave = Math.round(Math.sin(scene.time.now / 160) * 1.5);
      const s = scene.add.image(p.x, p.y - 10 + wave, 'fx_rainbow').setAlpha(0.95).setDepth(p.depth - 1);
      scene.tweens.add({ targets: s, alpha: 0, scaleY: 0.5, y: s.y + 2, duration: 760, ease: 'Quad.easeIn', onComplete: () => s.destroy() });
      if ((F.rb = (F.rb || 0) + 1) % 9 === 0) {
        const st = scene.add.image(p.x + Phaser.Math.Between(-3, 3), p.y - 10 + Phaser.Math.Between(-4, 4), 'fx_sparkle')
          .setTint([0xffffff, 0xfbe9a6, 0xb6e1f0][F.rb % 3]).setDepth(p.depth - 0.9).setScale(0.9);
        scene.tweens.add({ targets: st, alpha: 0, scale: 0.2, y: st.y - 5, duration: 600, onComplete: () => st.destroy() });
      }
    }
  };

  // Legendary pieces you wear (crown, hoverboard, wizard) catch the light now and then, so they stand out in a crowd.
  const GLINT_AT = { crown: [0, -31], hoverboard: [6, -1], wizard: [-6, -30] };
  const glint = (p, time) => {
    if (world.reducedMotion || !scene.textures.exists('fx_sparkle')) return;
    const w = worn(), ids = [w.hat, w.ride, w.avatar].filter(id => GLINT_AT[id]);
    if (!ids.length || time < (F.nextGlint || 0)) return;
    F.nextGlint = time + 2600 + Math.random() * 1400;
    const id = ids[Math.floor(Math.random() * ids.length)];
    const [ox, oy] = GLINT_AT[id], flip = p.flipX ? -1 : 1;
    const g = scene.add.image(p.x + ox * flip, p.y + oy - (id === 'hoverboard' ? 0 : ({ skateboard: 3, scooter: 3, hoverboard: 6 }[w.ride] || 0)), 'fx_sparkle').setTint(0xfff3c4).setDepth(p.depth + 0.7).setScale(0.2).setAlpha(1);
    scene.tweens.add({ targets: g, scale: 1.1, angle: 45, duration: 220, yoyo: true, ease: 'Sine.easeOut', onComplete: () => g.destroy() });
  };

  const onUpdate = (time, delta) => {
    const p = player(); if (!p) return;
    glint(p, time);
    const dx = F.lastX == null ? 0 : p.x - F.lastX, dy = F.lastY == null ? 0 : p.y - F.lastY;
    const step = Math.hypot(dx, dy);
    F.lastX = p.x; F.lastY = p.y; F.dist += step;
    const moving = step > 0.2 && step < 20;
    drop(p, moving);
    for (const o of F.parts) {
      if (o.flair === 'back') { o.setPosition(p.x, p.y - 14); o.setDepth(p.depth - 0.5); }
      else if (o.flair === 'front') { o.setPosition(p.x, p.y - 14); o.setDepth(p.depth + 0.5); }
      else if (o.flair === 'follow') o.setDepth(p.depth + 0.6);
    }
    if (F.emote && F.emote.active) F.emote.setPosition(p.x, p.y - 34 - (F.emoteRise || 0));
    if (F.body && moving) endBody();
    if (F.body && F.body.clone && F.body.clone.active) F.body.clone.setDepth(p.depth + 0.4);
  };

  // emotes
  const endBody = () => {
    const b = F.body; F.body = null; if (!b) return;
    b.tweens.forEach(t => t && t.stop && t.stop());
    if (b.clone && b.clone.active) b.clone.destroy();
    const p = player(); if (p) p.setAlpha(1);
  };
  const emote = (id) => {
    const p = player(); if (!p) return false;
    if (!isUnlocked(id)) { const it = itemById(id); if (it && world.hud) world.hud.toast(`${it.label} is locked. Check the Wardrobe to see how to earn it.`, 2600); return false; }
    const key = ensureEmoteTex(scene, id); if (!key) return false;
    if (F.emote && F.emote.active) F.emote.destroy();
    const b = scene.add.image(p.x, p.y - 34, key).setOrigin(0.5, 1).setDepth(99999);
    F.emote = b; F.emoteRise = 0;
    if (world.reducedMotion) scene.time.delayedCall(1400, () => b.active && b.destroy());
    else {
      b.setScale(0.2);
      scene.tweens.add({ targets: b, scale: 1, duration: 180, ease: 'Back.easeOut' });
      scene.tweens.addCounter({ from: 0, to: 4, delay: 300, duration: 1400, onUpdate: (t) => { F.emoteRise = t.getValue(); } });
      scene.tweens.add({ targets: b, alpha: 0, delay: 1400, duration: 400, onComplete: () => b.active && b.destroy() });
    }
    if (id === 'confetti' && !world.reducedMotion) {
      const em = scene.add.particles(p.x, p.y - 30, 'fx_confetti', { lifespan: 1100, speed: { min: 40, max: 110 }, angle: { min: 200, max: 340 }, gravityY: 180, scale: { start: 0.9, end: 0.6 }, rotate: { min: 0, max: 360 }, tint: [0xdc6b4e, 0xf5c85a, 0x6aa84f, 0x6db1dc, 0xd9779a, 0x8c5aa0], emitting: false });
      em.setDepth(p.depth + 2); em.explode(28);
      scene.time.delayedCall(1400, () => em.destroy());
    }
    if ((id === 'dance' || id === 'backflip') && !world.reducedMotion) bodyEmote(p, id);
    else if (BODY[id]) { const d = facingOf(p); actPerson(p, BODY[id][0], { times: BODY[id][1], dir: d.startsWith('up') ? 'down' : d }); }
    sfx(id === 'backflip' || id === 'confetti' ? 'levelup' : 'pop', { vol: 0.12 });
    world.lastEmote = id;
    return true;
  };
  // what the body does under the icon
  const BODY = { wave: ['wave', 6], thumbs: ['nod', 2], heart: ['cheer', 1], idea: ['point', 1], confetti: ['cheer', 3] };
  const bodyEmote = (p, id) => {
    endBody();
    const clone = scene.add.sprite(p.x, p.y, p.texture.key, p.frame.name).setScale(p.scaleX).setOrigin(0.5, 1).setDepth(p.depth + 0.4);
    p.setAlpha(0);
    const b = { clone, tweens: [] };
    F.body = b;
    if (id === 'dance') {
      const dirs = ['down', 'down', 'downleft', 'down', 'downright', 'down', 'left', 'up', 'right', 'down', 'down', 'down'];
      let i = 0;
      const ev = scene.time.addEvent({ delay: 170, repeat: dirs.length - 1, callback: () => {
        if (!clone.active) return;
        const k = `${scene.pkey}_dance_${dirs[i % dirs.length]}`, at = clone.anims.currentFrame ? clone.anims.currentFrame.index - 1 : 0;
        if (scene.anims.exists(k)) clone.play({ key: k, startFrame: at });
        i++;
        if (i >= dirs.length) scene.time.delayedCall(170, endBody);
      } });
      b.tweens.push({ stop: () => ev.remove(false) });
      // music notes
      const note = ensureEmoteTex(scene, 'dance');
      for (let n = 0; n < 3; n++) scene.time.delayedCall(n * 380, () => {
        if (!clone.active || !note) return;
        const s = scene.add.image(p.x + (n % 2 ? 9 : -9), p.y - 26, 'fx_sparkle').setTint(0x6db1dc).setDepth(p.depth + 3);
        scene.tweens.add({ targets: s, y: s.y - 14, alpha: 0, duration: 800, onComplete: () => s.destroy() });
      });
    } else {
      clone.setOrigin(0.5, 0.5); clone.y = p.y - 16;
      const t1 = scene.tweens.add({ targets: clone, y: p.y - 34, duration: 260, ease: 'Quad.easeOut', yoyo: true });
      const t2 = scene.tweens.add({ targets: clone, angle: -360, duration: 520, ease: 'Sine.easeInOut', onComplete: () => {
        const p2 = player();
        if (p2) for (let n = 0; n < 6; n++) {
          const s = scene.add.image(p2.x, p2.y - 4, 'fx_sparkle').setTint(0xf5c85a).setDepth(p2.depth + 3);
          const a = (n / 6) * Math.PI * 2;
          scene.tweens.add({ targets: s, x: s.x + Math.cos(a) * 12, y: s.y + Math.sin(a) * 5, alpha: 0, duration: 500, onComplete: () => s.destroy() });
        }
        endBody();
      } });
      b.tweens.push(t1, t2);
    }
  };

  const onKey = (e) => {
    if (opts.keys === false || world.mode !== mode || isTyping(e.target) || !scene.sys.isActive() || world.paused) return;
    if (document.body.classList.contains('rd-sheet-open')) return;
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    const n = parseInt(e.key, 10);
    if (!(n >= 1 && n <= EMOTE_KEYS.length)) return;
    emote(EMOTE_KEYS[n - 1]);
  };

  build();
  scene.events.on('postupdate', onUpdate);
  window.addEventListener('keydown', onKey);
  const off = [
    onWardrobe(() => restyle()),
    bus.on('medal:earned', () => { // you earned it: a short cheer, if you're standing still
      const p = player(), v = p && p.body && p.body.velocity; if (!p || !scene.sys.isActive() || world.mode !== mode || F.body || (v && Math.hypot(v.x, v.y) > 1)) return;
      const d = facingOf(p); actPerson(p, 'cheer', { times: 2, dir: d.startsWith('up') ? 'down' : d });
    }),
    bus.on('emote', (d) => { if (scene.sys.isActive() && world.mode === mode && d && d.id) emote(d.id); }),
  ];
  scene.events.once('shutdown', () => {
    scene.events.off('postupdate', onUpdate);
    window.removeEventListener('keydown', onKey);
    off.forEach(f => f && f());
    endBody(); clearParts();
    if (F.emote && F.emote.active) F.emote.destroy();
  });
  if (mode === 'city') startUnlockWatch();
  return { emote, rebuild: build, restyle, state: F };
}

// For tests and the browser console.
if (typeof window !== 'undefined') window.__cosmetics = { items: () => ITEMS.filter(i => i.slot !== 'emote').map(i => ({ id: i.id, slot: i.slot })), noticeLine, freshMedals, award: awardMoment, emote: id => bus.emit('emote', { id }), express: setExpression, act: actPerson, equip, unequip, setWorn, worn, _forceAll, playerSheet, freshUnlocks };
