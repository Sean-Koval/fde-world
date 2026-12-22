// Keep each person's own animated head, clothing and idle cycle. Seated poses
// replace the straight legs and standing shadow below the hem with bent knees.
import { world } from './state.js';

export function showActivity(scene, p) {
  const plan = p.activity, { kind, prop } = plan.spot;
  const index = plan.people.indexOf(p), a = plan.spot.places[index];
  const { s } = p;
  if (!p.activityArt) {
    p.activityArt = scene.add.graphics();
    p.artTick = -1;
    if (prop) s.setCrop(0, 0, s.frame.width, Math.round(s.frame.height * 0.76));
  }
  const t = world.reducedMotion ? 1400 : plan.elapsed;
  const tick = Math.floor(t / 90);
  if (tick === p.artTick) return;
  p.artTick = tick;
  const g = p.activityArt;
  g.clear().setDepth(s.depth + 0.2);
  const rect = (color, x, y, w, h) => g.fillStyle(color).fillRect(Math.round(x), Math.round(y), w, h);
  const ink = 0x211d2c, white = 0xfff8e7;
  if (kind === 'chat') {
    const turn = Math.floor(t / 1900) % 2;
    if (index !== turn) return;
    const x = s.x + (index ? -3 : 3), y = s.y - 40;
    rect(ink, x - 7, y, 15, 8); rect(ink, x - 5, y - 1, 11, 10);
    rect(white, x - 6, y + 1, 13, 6); rect(white, x - 4, y, 9, 8);
    rect(ink, x - 3, y + 8, 3, 2); rect(white, x - 2, y + 7, 2, 2);
    for (let j = 0; j < 3; j++) rect(0x365754, x - 4 + 4 * j, y + 3 - (tick % 4 === j ? 1 : 0), 2, 2);
    return;
  }
  if (kind === 'fish') {
    const x = s.x - 4, y = s.y - 12, bob = Math.round(Math.sin(t / 460) * 1.4);
    const tug = Math.max(0, Math.sin(t / 940) - .8) * 25;
    const tip = y - 18 - tug, water = y + 18 + bob;
    g.lineStyle(2, ink).lineBetween(x + 2, y + 2, x - 22, tip);
    g.lineStyle(1, 0xc88848).lineBetween(x, y, x - 22, tip);
    g.lineStyle(1, 0xd8f0ff, .8).lineBetween(x - 22, tip, x - 29, water);
    rect(ink, x - 3, y, 4, 4); rect(0xa2afb6, x - 2, y + 1, 2, 2);
    rect(0x93cad9, x - 35, water + 2, 12, 1); rect(white, x - 31, water, 4, 2);
    rect(0xdd5d45, x - 31, water - 2, 4, 2);
    return;
  }
  const side = a.dir === 'left' || a.dir === 'right';
  const meal = kind === 'meal';
  const y = Math.round(prop.y + (meal ? -4 : side ? -7 : a.dir === 'up' ? -1 : 3));
  const x = Math.round(prop.x);
  // Step back into the seat and lean forward to stand before the booking ends.
  const settle = world.reducedMotion ? 1 : Math.min(1, plan.elapsed / 320, (plan.duration - plan.elapsed) / 320);
  s.setPosition(Math.round(a.x + (x - a.x) * settle), Math.round(a.y + (y - a.y) * settle));
  s.setDepth(prop.y + (a.dir === 'up' || meal ? -0.5 : 0.5));
  g.setDepth(s.depth + 0.1);
  if (side) {
    const sign = a.dir === 'left' ? -1 : 1;
    rect(ink, s.x + (sign < 0 ? -8 : -2), s.y - 9, 10, 4);
    rect(0x414961, s.x + (sign < 0 ? -7 : -1), s.y - 9, 8, 2);
    rect(ink, s.x + sign * 6 - 2, s.y - 7, 4, 5);
    rect(ink, s.x + sign * 7 - 2, s.y - 3, 5, 2);
  } else {
    for (const dx of [-4, 1]) {
      rect(ink, s.x + dx, s.y - 9, 4, 6);
      rect(0x4b5268, s.x + dx + 1, s.y - 9, 2, 4);
      rect(ink, s.x + dx, s.y - 4, 4, 2);
    }
  }
  if (meal) {
    g.setDepth(prop.y + 0.6);
    const lift = Math.max(0, Math.sin(t / 620)) ** 3;
    const biteX = x - 3 + 3 * lift, biteY = prop.y - 11 - 10 * lift;
    rect(0x58777c, x - 5, prop.y - 10, 10, 3); rect(white, x - 5, prop.y - 11, 10, 2);
    rect(0x924535, x + 5, prop.y - 15, 4, 5); rect(white, x + 5, prop.y - 15, 4, 1);
    rect(0x914927, biteX - 2, biteY - 3, 6, 4); rect(0xffc869, biteX - 2, biteY - 4, 6, 2);
    rect(0x78ac53, biteX - 2, biteY - 2, 6, 1);
    rect(0xe0a37a, biteX - 3, biteY - 1, 3, 2);
  }
}

export function clearActivity(p, plan) {
  p.activityArt?.destroy();
  p.activityArt = null;
  if (!p.s.active || !plan.arrived.has(p)) return;
  const a = plan.spot.places[plan.people.indexOf(p)];
  p.s.setCrop().setPosition(a.x, a.y).setDepth(a.y);
}
