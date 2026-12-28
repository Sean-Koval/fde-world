// Umbrellas over people in the rain, and the small marks that pop up over a head (a start, a tune for a friend).
import { artCanvas, addArt } from './density.js';
import { world } from './state.js';

// cloth, its lit side, its shaded side
const CLOTH = [['#b9473f', '#db6d5b', '#8c3038'], ['#3f6f9e', '#6b9cc7', '#2c4e78'], ['#d39a35', '#efc15f', '#a47022'], ['#3f7f62', '#69a985', '#2c5b49'], ['#6d5596', '#957dbd', '#4d3a72'], ['#38405a', '#5b6684', '#262b40']];
const INK = '#1d1a24';

function texture(scene, i) {
  const key = 'brolly_' + i;
  if (scene.textures.exists(key)) return key;
  const [mid, lit, dark] = CLOTH[i], [c, x] = artCanvas(26, 13), W = 52, H = 26, cx = 26;
  const put = (col, px, py, w = 1, h = 1) => { x.fillStyle = col; x.fillRect(px, py, w, h); };
  // a dome in five panels, row by row; the hem dips between the ribs
  for (let y = 0; y < 19; y++) {
    const half = Math.round(24 * Math.sqrt(1 - ((18 - y) / 18.6) ** 2)) + 1;
    for (let px = cx - half; px < cx + half; px++) {
      const u = (px + 0.5 - cx) / half, rib = [-0.62, -0.2, 0.26, 0.68].some(r => Math.abs(u - r) * half < 0.55);
      const edge = px === cx - half || px === cx + half - 1 || y === 0;
      put(edge ? INK : rib ? dark : u < -0.2 ? (y < 13 ? lit : mid) : u > 0.68 ? dark : mid, px, y + 3);
    }
  }
  for (let px = 2; px < W - 2; px++) {
    const u = (px + 0.5 - cx) / 25, k = [-1, -0.62, -0.2, 0.26, 0.68, 1.01], s = k.findIndex((r, j) => u >= r && u < k[j + 1]);
    const t = (u - k[s]) / (k[s + 1] - k[s]), up = Math.round(Math.sin(Math.PI * t) * 2.2); // scallops
    put(s < 2 ? mid : dark, px, 22, 1, 2 - Math.min(2, up)); put(INK, px, 24 - up);
  }
  put(INK, cx - 1, 0, 2, 4); put('#e9dfc7', cx - 1, 1, 1, 2);
  addArt(scene.textures, key, c);
  return key;
}

export class Brollies {
  constructor(scene) { this.scene = scene; this.on = false; }
  update(list, rain) {
    if (!rain && !this.on) return;
    this.on = rain;
    for (const p of list) {
      const s = p.s, show = rain && p.brolly && !p.away && s.active && s.visible && !(p.activity?.phase === 'active' && p.activity.spot.kind === 'fish' && p.activity.arrived.has(p));
      if (!show) { p.canopy?.setVisible(false); p.shaft?.setVisible(false); continue; }
      if (!p.canopy) {
        p.canopy = this.scene.add.image(0, 0, texture(this.scene, p.index % CLOTH.length)).setOrigin(0.5, 1);
        p.shaft = this.scene.add.rectangle(0, 0, 1, 13, 0x2b2733).setOrigin(0.5, 1);
      }
      // the handle is in the near hand; the cloth leans a little the way they walk, and rides the step
      const side = p.dir === 'left' ? -4 : p.dir === 'right' ? 4 : p.dir === 'up' ? 4.5 : -4.5;
      const step = p.path && !world.reducedMotion ? [0, 0.5, 0.5, 0][(+(s.anims.currentFrame?.textureFrame ?? 0)) % 4] : 0;
      const lean = p.path ? (p.dir === 'left' ? -1.5 : p.dir === 'right' ? 1.5 : 0) : 0;
      const x = Math.round((s.x + side * 0.45 + lean) * 2) / 2, y = Math.round((s.y - 27 - step) * 2) / 2, up = p.dir === 'up';
      p.canopy.setPosition(x, y).setDepth(s.depth + 0.4).setAlpha(s.alpha).setVisible(true);
      p.shaft.setPosition(Math.round((s.x + side * 0.6) * 2) / 2, s.y - 15).setDepth(s.depth + (up ? -0.1 : 0.3)).setAlpha(s.alpha).setVisible(true);
    }
  }
  clear() { this.on = false; }
}

const MARKS = {
  '!': ['..##..', '..##..', '..##..', '..##..', '......', '..##..'],
  heart: ['.#..#.', '######', '######', '.####.', '..##..', '......'],
  note: ['..###.', '..#.#.', '..#...', '.##...', '###...', '.#....'],
};
export function emote(scene, sprite, kind) {
  const key = 'mark_' + kind;
  if (!scene.textures.exists(key)) {
    const [c, x] = artCanvas(11, 12), put = (col, a, b, w, h) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
    put(INK, 2, 0, 18, 20); put(INK, 0, 2, 22, 16); put('#fffaf0', 2, 2, 18, 16); put(INK, 9, 20, 5, 2); put('#fffaf0', 10, 18, 3, 2); put(INK, 11, 22, 1, 1);
    MARKS[kind].forEach((row, r) => [...row].forEach((ch, q) => { if (ch === '#') put(kind !== 'note' ? '#c2453c' : '#2c6e66', 5 + q * 2, 4 + r * 2, 2, 2); }));
    addArt(scene.textures, key, c);
  }
  const im = scene.add.image(sprite.x, sprite.y - 33, key).setOrigin(0.5, 1).setDepth(sprite.depth + 40), t0 = scene.time.now;
  const follow = () => {
    const t = scene.time.now - t0;
    if (t > 900 || !sprite.active || !sprite.visible) { im.destroy(); scene.events.off('update', follow); return; }
    const hop = world.reducedMotion ? 0 : t < 160 ? Math.sin(t / 160 * Math.PI) * 3 : 0;
    im.setPosition(sprite.x, Math.round((sprite.y - 33 - hop) * 2) / 2);
  };
  (scene.__marks ||= new Set()).add(follow);
  scene.events.on('update', follow);
  return im;
}
export function clearEmotes(scene) { for (const f of scene.__marks || []) scene.events.off('update', f); scene.__marks = null; }
