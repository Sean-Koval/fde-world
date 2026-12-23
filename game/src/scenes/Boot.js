// Boot: loads the art owner's atlases (if present), registers frames, builds placeholders for anything missing.
import Phaser from 'phaser';
import { A, loadArt, buildTextures, frame } from '../world/assets.js';
import { loadGround } from '../world/ground/layer.js';
import { store } from '../world/util.js';
import { world } from '../world/state.js';
import { framePixels } from '../world/density.js';
import { bus } from '../bus.js';

export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }
  async create() {
    const place = store.get('fdeg2.world.pos', null)?.place === 'park' ? 'park' : 'city'; // as City.create reads it
    performance.mark?.('fde:boot');
    await Promise.all([loadArt(this, place), loadGround(this.textures, place)]);
    performance.mark?.('fde:art');
    buildTextures(this);
    // HUD icons: crop from the ui atlas (art or placeholder) into data URLs
    const icons = {};
    for (const n of ['icon_notes', 'icon_menu', 'icon_sound', 'icon_mute', 'icon_star', 'icon_lock', 'icon_check', 'icon_clock']) {
      const f = frame('ui', n); if (!f) continue;
      const p = framePixels(this.textures.getFrame(f.key, f.frame));
      const c = document.createElement('canvas'); c.width = p.w; c.height = p.h;
      const ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = false;
      ctx.drawImage(p.img, p.x, p.y, p.w, p.h, 0, 0, p.w, p.h);
      icons[n] = c.toDataURL();
    }
    world.hud?.setIcons(icons);
    const ph = [];
    for (const k of ['tiles', 'props', 'buildings', 'ui']) if (!A.usingArt[k]) ph.push(k);
    if (A.peopleIsPlaceholder) ph.push('people');
    world.placeholders = ph;
    world.hud?.setPlaceholderTag(ph.length ? `placeholder art: ${ph.join(', ')}` : '');
    bus.emit('world:assets', { placeholders: ph });
    this.scene.start('City');
  }
}
