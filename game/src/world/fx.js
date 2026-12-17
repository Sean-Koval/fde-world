// Visual effects shared by the city and office scenes: stamp, shake, confetti, reveal sparkle, level-up, emotes.
import { world } from './state.js';
import { frame } from './assets.js';
import { makeCanvas } from './util.js';
import { drawText, textWidth } from './pixelfont.js';

const CONFETTI = [0xf2c14e, 0xe0675c, 0x6cc489, 0x6fb7e8, 0xb49ae8, 0xf4f1e8];
export const FX_DEPTH = 100000;

export function textTexture(scene, key, text, { color = '#f4f1e8', shadow = '#1d1a24', scale = 1, pad = 1 } = {}) {
  if (scene.textures.exists(key)) return key;
  const w = textWidth(text, scale) + pad * 2 + scale, h = 5 * scale + pad * 2 + scale;
  const [c, ctx] = makeCanvas(w, h);
  if (shadow) { drawText(ctx, text, pad + scale, pad + scale, shadow, scale); drawText(ctx, text, pad - (scale > 1 ? 0 : 0), pad + scale, shadow, scale); }
  drawText(ctx, text, pad, pad, color, scale);
  scene.textures.addCanvas(key, c);
  return key;
}

export function shake(scene, ms = 180, k = 0.006) {
  if (world.reducedMotion) return;
  scene.cameras.main.shake(ms, k);
}

export function confetti(scene, x, y, n = 70) {
  if (world.reducedMotion) return;
  const e = scene.add.particles(x, y, 'fx_confetti', {
    speed: { min: 60, max: 200 }, angle: { min: 200, max: 340 }, gravityY: 260, lifespan: { min: 1100, max: 1900 },
    scale: { start: 1, end: 0.6 }, rotate: { start: 0, end: 360 }, tint: CONFETTI, emitting: false,
  });
  e.setDepth(FX_DEPTH);
  e.explode(n);
  scene.time.delayedCall(2200, () => e.destroy());
}

export function sparkle(scene, x, y, n = 14) {
  if (world.reducedMotion) {
    const g = scene.add.image(x, y, 'fx_sparkle').setDepth(FX_DEPTH);
    scene.time.delayedCall(500, () => g.destroy());
    return;
  }
  const e = scene.add.particles(x, y, 'fx_sparkle', {
    speed: { min: 10, max: 45 }, lifespan: { min: 500, max: 1000 }, scale: { start: 1, end: 0 }, alpha: { start: 1, end: 0 },
    emitting: false, tint: [0xffffff, 0xfff2b0, 0xbfe6ff],
  });
  e.setDepth(FX_DEPTH);
  e.explode(n);
  scene.time.delayedCall(1200, () => e.destroy());
}

export function stamp(scene, ok = true) {
  const cam = scene.cameras.main;
  const f = frame('ui', ok ? 'stamp_ok' : 'stamp_no');
  if (!f) return;
  const x = cam.worldView.centerX, y = cam.worldView.centerY;
  const img = scene.add.image(x, y, f.key, f.frame).setDepth(FX_DEPTH + 1).setScale(world.reducedMotion ? 2 : 5).setAlpha(0);
  scene.tweens.add({ targets: img, scale: 2, alpha: 1, duration: world.reducedMotion ? 1 : 160, ease: 'Quad.easeIn',
    onComplete: () => { shake(scene, 140, 0.008); scene.tweens.add({ targets: img, alpha: 0, delay: 700, duration: 300, onComplete: () => img.destroy() }); } });
}

export function levelUp(scene) {
  const cam = scene.cameras.main;
  const key = textTexture(scene, 'fx_txt_levelup', 'LEVEL UP!', { color: '#f2c14e', scale: 2 });
  const x = cam.worldView.centerX, y = cam.worldView.centerY;
  const t = scene.add.image(x, y + 10, key).setDepth(FX_DEPTH + 2).setAlpha(0);
  const rays = scene.add.image(x, y, 'fx_glow').setDepth(FX_DEPTH + 1).setBlendMode('ADD').setScale(0.2).setAlpha(0.9);
  scene.tweens.add({ targets: t, y: y - 8, alpha: 1, duration: 300, ease: 'Back.easeOut' });
  scene.tweens.add({ targets: rays, scale: 3, alpha: 0, duration: 900, ease: 'Quad.easeOut', onComplete: () => rays.destroy() });
  scene.tweens.add({ targets: t, alpha: 0, delay: 1500, duration: 400, onComplete: () => t.destroy() });
  confetti(scene, x, y - 20, 50);
  sparkle(scene, x, y, 20);
}

const EMOTE = { new_fact: 'emote_new', vague: 'emote_vague', think: 'emote_think', lean_in: 'emote_happy', pitched: 'emote_angry', redirect: 'emote_vague', happy: 'emote_happy' };
export function emote(scene, target, state, ms = 1800) {
  const name = EMOTE[state];
  if (!name) return null;
  const f = frame('ui', name); if (!f) return null;
  if (target._emote) { target._emote.destroy(); target._emote = null; }
  const img = scene.add.image(target.x, target.y - 36, f.key, f.frame).setOrigin(0.5, 1).setDepth(FX_DEPTH - 1);
  target._emote = img;
  if (!world.reducedMotion) { img.setScale(0.2); scene.tweens.add({ targets: img, scale: 1, duration: 180, ease: 'Back.easeOut' }); }
  scene.time.delayedCall(ms, () => {
    if (target._emote !== img) return;
    scene.tweens.add({ targets: img, alpha: 0, duration: 200, onComplete: () => { img.destroy(); if (target._emote === img) target._emote = null; } });
  });
  return img;
}
