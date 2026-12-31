// Street activities. The people do the moving themselves (world/people.js: sit, eat, talk, listen, fish); this puts
// them on their seat and draws what is not part of a body: the plate and cup, the fishing line, and a speech bubble.
import { world } from './state.js';
import { playPerson } from './people.js';

// How far the feet stand from the seat's own foot point, so the hips land on the seat (it is 5 units up).
const SEAT = { side: -3, up: 1, down: 5, meal: 0 };
const LOOKS = { wayfinder: 'point', mailbox: 'read', kiosk: 'read', statue: 'think', coffee_cart: 'phone' };

export function showActivity(scene, p) {
  const plan = p.activity, { kind, prop } = plan.spot;
  const index = plan.people.indexOf(p), a = plan.spot.places[index];
  const { s } = p;
  if (!p.activityArt) { p.activityArt = scene.add.graphics(); p.artTick = -1; }
  const t = world.reducedMotion ? 1400 : plan.elapsed;
  const tick = Math.floor(t / 90);
  if (tick === p.artTick) return;
  p.artTick = tick;
  const g = p.activityArt;
  g.clear().setDepth(s.depth + 0.2);
  const rect = (color, x, y, w, h) => g.fillStyle(color).fillRect(Math.round(x * 2) / 2, Math.round(y * 2) / 2, w, h);
  const act = doing => { s.anims.timeScale = 1; playPerson(s, doing, a.dir); };
  const ink = 0x211d2c, white = 0xfff8e7;
  if (kind === 'look') { act(t < 900 ? 'idle' : LOOKS[prop.name] || (t % 5200 < 3400 ? 'idle' : 'phone')); return; }
  if (kind === 'wait') { act(t % 9000 < 4200 ? 'idle' : t % 18000 < 9000 ? 'phone' : 'read'); return; }
  if (kind === 'chat' || kind === 'group') {
    // each has a turn; now and then the listeners laugh
    const turn = Math.floor(t / 1900), speaking = index === turn % plan.people.length;
    act(speaking ? 'talk' : turn % 5 === 4 ? 'nod' : 'listen');
    if (!speaking) return;
    const wet = p.brolly && /rain/.test(world.weatherNow || '');
    const x = s.x + (index === 1 ? -3 : index ? 0 : 3), y = s.y - (wet ? 52 : 43);
    rect(ink, x - 7, y, 15, 8); rect(ink, x - 6, y - 1, 13, 10);
    rect(white, x - 6, y, 13, 8);
    rect(ink, x - 3, y + 9, 3, 1.5); rect(white, x - 2, y + 7, 1.5, 2.5);
    for (let j = 0; j < 3; j++) rect(0x365754, x - 4 + 4 * j, y + 3 - (tick % 4 === j ? 1 : 0), 2, 2);
    return;
  }
  if (kind === 'fish') {
    act('fish');
    // the line runs from the rod's tip (which dips and lifts with the arms) out to a float on the water
    const sign = a.dir === 'right' ? 1 : -1, lift = +(s.anims.currentFrame?.textureFrame ?? 0) === 3 ? 3 : 0;
    const bob = world.reducedMotion ? 0 : Math.sin(t / 460) * 1.2, x = s.x + sign * 12, tip = s.y - 18.5 - lift;
    const fx = s.x + sign * 24, water = s.y + 5 + bob - lift;
    g.lineStyle(0.5, 0xe8f4fb, .85);
    let px = x, py = tip; // it hangs in a shallow curve
    for (let k = 1; k <= 6; k++) { const u = k / 6, qx = x + (fx - x) * u, qy = tip + (water - tip) * u ** 1.6; g.lineBetween(px, py, qx, qy); px = qx; py = qy; }
    rect(0x93cad9, fx - 5, water + 2, 10, .5); rect(0xbfe3ec, fx - 3, water + 3, 6, .5);
    rect(ink, fx - 1.5, water - 2.5, 3, 4.5); rect(0xdd5d45, fx - 1, water - 2, 2, 2); rect(white, fx - 1, water, 2, 1.5);
    return;
  }
  const side = a.dir === 'left' || a.dir === 'right', meal = kind === 'meal';
  // Step back onto the seat, and stand up again before the booking ends.
  const settle = world.reducedMotion ? 1 : Math.min(1, plan.elapsed / 320, (plan.duration - plan.elapsed) / 320);
  const y = prop.y + SEAT[meal ? 'meal' : side ? 'side' : a.dir];
  s.setPosition(a.x + (prop.x - a.x) * settle, a.y + (y - a.y) * settle);
  if (settle > 0.55) act(meal ? 'eat' : 'sit'); else act('idle');
  s.setDepth(prop.y + (a.dir === 'up' || meal ? -0.5 : 0.5));
  if (!meal) return;
  // their lunch, on the near edge of the table
  g.setDepth(prop.y + 0.6);
  const x = prop.x;
  rect(0x58777c, x - 5, prop.y - 10, 10, 2.5); rect(white, x - 5, prop.y - 11, 10, 2); rect(0xd9e2e0, x - 3, prop.y - 10.5, 6, 1);
  rect(0x78ac53, x - 2.5, prop.y - 11.5, 2, 1); rect(0xe08a3c, x, prop.y - 11.5, 2, 1);
  rect(0x924535, x + 6, prop.y - 14.5, 3.5, 4.5); rect(white, x + 6, prop.y - 14.5, 3.5, 1); rect(0x924535, x + 9.5, prop.y - 13.5, 1, 2);
}

export function clearActivity(p, plan) {
  p.activityArt?.destroy();
  p.activityArt = null;
  if (!p.s.active || !plan.arrived.has(p)) return;
  const a = plan.spot.places[plan.people.indexOf(p)];
  p.s.setPosition(a.x, a.y).setDepth(a.y);
  playPerson(p.s, 'idle', a.dir);
}
