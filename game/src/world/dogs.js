// Dogs on a lead. A dog walks where its person walked a moment ago (so it never cuts through a hedge), sniffs about while
// they stand, sits down if it takes long, and looks at you when you come near. Pictures: art/dog.js.
import { artCanvas, addArt } from './density.js';
import { paintDog, DOGS, DOG_FRAMES, DOG_W, DOG_H } from '../art/dog.js';
import { world } from './state.js';
import { frontDepth } from './solid.js';
import { emote } from './brolly.js';

const VIEWS = ['side', 'down', 'up'], LEAD = 15;

function sheet(scene, dog) {
  const key = 'dog_' + dog; if (scene.textures.exists(key)) return key;
  const [c, x] = artCanvas(DOG_W * DOG_FRAMES.length / 2, DOG_H * VIEWS.length / 2), img = x.createImageData(c.width, c.height);
  VIEWS.forEach((v, r) => DOG_FRAMES.forEach((f, i) => paintDog(img.data, c.width, i * DOG_W, r * DOG_H, dog, v, f)));
  x.putImageData(img, 0, 0);
  const tex = addArt(scene.textures, key, c);
  VIEWS.forEach((v, r) => DOG_FRAMES.forEach((f, i) => tex.add(`${v}_${f}`, 0, i * DOG_W / 2, r * DOG_H / 2, DOG_W / 2, DOG_H / 2)));
  return key;
}

export class Dogs {
  constructor(scene, list) {
    this.scene = scene;
    this.dogs = list.filter(p => DOGS[p.r.dog]).map(p => {
      const s = scene.add.image(p.s.x - 10, p.s.y, sheet(scene, p.r.dog), 'side_stand0').setOrigin(0.5, 1 - 1 / DOG_H);
      const d = p.pet = { p, s, name: p.r.dog, trail: [], x: p.s.x - 10, y: p.s.y, view: 'side', flip: false, still: 0, t: Math.random() * 9, near: false, v: 0 };
      d.lead = scene.add.graphics();
      return d;
    });
  }
  update(dt, player) { for (const d of this.dogs) this.step(d, dt, player); }
  step(d, dt, player) {
    const { p, s } = d, o = p.s;
    const shown = !p.away && o.visible;
    s.setVisible(shown); d.lead.setVisible(shown).clear();
    if (!shown) { d.trail.length = 0; d.x = o.x; d.y = o.y + 1; return; }
    d.t += dt;
    // the way its person came, a point every couple of units
    const T = d.trail, last = T.at(-1);
    if (!last || Math.hypot(last[0] - o.x, last[1] - o.y) > 2) { if (last && Math.hypot(last[0] - o.x, last[1] - o.y) > 40) { T.length = 0; d.x = o.x; d.y = o.y + 1; } T.push([o.x, o.y]); if (T.length > 14) T.shift(); }
    let gap = Math.hypot(d.x - o.x, d.y - o.y), moving = false;
    if (gap > LEAD && T.length) {
      while (T.length > 1 && Math.hypot(T[0][0] - d.x, T[0][1] - d.y) < 3) T.shift();
      const [tx, ty] = T[0], dx = tx - d.x, dy = ty - d.y, l = Math.hypot(dx, dy) || 1, sp = Math.min(l, Math.max(26, (gap - LEAD + 6) * 6) * dt);
      if (l > 0.4) {
        d.x += dx / l * sp; d.y += dy / l * sp; moving = true; d.went = (d.went || 0) + sp;
        if (Math.abs(dx) > Math.abs(dy) * 0.8) { d.view = 'side'; d.flip = dx < 0; } else d.view = dy < 0 ? 'up' : 'down';
      }
    }
    d.still = moving ? 0 : d.still + dt;
    const dist = Math.hypot(player.x - d.x, player.y - d.y), calm = world.reducedMotion;
    let f = 'stand0';
    if (moving) f = 'walk' + (Math.floor(d.went / 4) % 4);
    else if (d.still > 0.25) {
      const wag = calm ? 0 : Math.floor(d.t * (dist < 44 ? 9 : 3.4)) % 2;
      if (dist < 44) { // somebody new
        d.view = Math.abs(player.x - d.x) > Math.abs(player.y - d.y) * 0.9 ? 'side' : player.y > d.y ? 'down' : 'up'; d.flip = player.x < d.x;
        f = (d.still > 1.6 ? 'sit' : 'stand') + wag;
        if (dist < 26 && !d.near) { d.near = true; emote(this.scene, { get x() { return d.x; }, get y() { return d.y + 16; }, get active() { return s.active; }, get visible() { return s.visible; }, depth: s.depth }, 'heart'); }
      } else { d.near = d.near && dist < 90; f = d.still < 5 && Math.floor(d.t * 0.45) % 3 === 1 && d.view === 'side' ? 'sniff' : (d.still > 4 ? 'sit' : 'stand') + wag; }
    }
    s.setFrame(`${d.view}_${f}`).setFlipX(d.view === 'side' && d.flip).setPosition(Math.round(d.x * 2) / 2, Math.round(d.y * 2) / 2).setDepth(frontDepth(this.scene.fronts, d.x, d.y));
    // the lead, from hand to collar, hanging a little less the further it is let out
    const side = p.dir === 'left' ? -3 : p.dir === 'right' ? 3 : 4, hx = o.x + side, hy = o.y - 13, k = d.view === 'side' ? (d.flip ? -4 : 4) : 0, cx = d.x + k, cy = d.y - 6;
    gap = Math.hypot(hx - cx, hy - cy); const sag = Math.max(0, 5 - gap * 0.16);
    d.lead.setDepth(Math.max(s.depth, o.depth) + 0.05).lineStyle(0.5, 0x4a2a1c, 1);
    let px = hx, py = hy;
    for (let i = 1; i <= 5; i++) { const u = i / 5, qx = hx + (cx - hx) * u, qy = hy + (cy - hy) * u + Math.sin(u * Math.PI) * sag; d.lead.lineBetween(px, py, qx, qy); px = qx; py = qy; }
  }
}
