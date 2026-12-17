// Boot: loads the art owner's atlases (if present), registers frames, builds placeholders for anything missing.
import Phaser from 'phaser';
import { A, queueArt, buildTextures, frame } from '../world/assets.js';
import { world } from '../world/state.js';
import { bus } from '../bus.js';

export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }
  preload() {
    this.load.on('loaderror', (f) => console.warn('[world] asset failed to load', f?.key));
    queueArt(this);
  }
  create() {
    buildTextures(this);
    // HUD icons: crop from the ui atlas (art or placeholder) into data URLs
    const icons = {};
    for (const n of ['icon_notes', 'icon_menu', 'icon_sound', 'icon_mute', 'icon_star', 'icon_lock', 'icon_check', 'icon_clock']) {
      const f = frame('ui', n); if (!f) continue;
      const fr = this.textures.getFrame(f.key, f.frame); const src = fr.source.image;
      const c = document.createElement('canvas'); c.width = fr.cutWidth; c.height = fr.cutHeight;
      const ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = false;
      ctx.drawImage(src, fr.cutX, fr.cutY, fr.cutWidth, fr.cutHeight, 0, 0, fr.cutWidth, fr.cutHeight);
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
