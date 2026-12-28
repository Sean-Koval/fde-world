// Through the front door of a home or shop in Harbor Park. The rooms are layouts of the Zone scene (scenes/room-shops.js,
// room-home.js, listed in zone-rooms.js HOUSE_ROOMS); nothing of them is loaded or painted before you are near one.
import { bus } from '../bus.js';
import { world } from './state.js';
import { sfx } from '../audio/audio.js';
import { doorSwing } from './doorswing.js';

export const HOUSES = new Set(['shop_cafe', 'shop_bakery', 'shop_books', 'shop_flowers', 'home_b']);
export async function enterHouse(city, lot) {
  if (city.state !== 'city') return;
  const p = city.player, op = lot.opening, ix = op.x + op.w / 2, iy = Math.max(op.y + op.h + 1, lot.depth + 1);
  city.savePosition(); city.state = 'zone'; world.mode = 'transition'; city.zoneExit = null;   // saved out here, so a reload starts at the door
  world.hud?.gameMenu?.close?.(); city.cancelPath(); world.hud?.hidePrompt(); world.hud?.setArrow?.(null);
  p.body.setVelocity(0, 0); city.facing = 'up'; sfx('door'); doorSwing(city, lot).open(170); p.play(`${city.pkey}_walk_up`, true);
  city.tweens.add({ targets: p, x: ix, y: iy, duration: world.reducedMotion ? 1 : 180, ease: 'Sine.easeInOut' });
  if (!world.reducedMotion) await new Promise(r => setTimeout(r, 110));
  bus.emit('zone:enter', { id: lot.id, from: city.place });      // the director closes the wipe, and Zone.leave brings you back to this door
}
