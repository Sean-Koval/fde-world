// Looks where you are going and has those places got ready (index.js): the companies whose doors you are near or walking to,
// the side area at the end of the road, the room or the floor after this one; and, when nothing else is wanted, the places
// you go to most.
import { world } from '../state.js';
import { ahead, warmAhead } from './index.js';
import { ensurePerson } from '../people.js';
import { fetchScene, whenIdle } from '../parts.js';
import { zoneMiniLater } from '../zonemini.js';
import { HOUSES } from '../housedoor.js';

const NEAR = 15 * 16;                                   // world units: a few seconds' walk
const ZONES = ['spire', 'docks', 'works', 'yard'], ROOMS = new Set(['docks', 'works', 'yard']);
// Standing still at a door: its room goes to the graphics card now, a picture at a time in spare moments, not as you enter.
const AT = 3.5 * 16; let still = 0, was = [0, 0], warming = false;
// ... and one of the people in there is drawn, if they aren't all.
async function meet(c, id) {
  const office = await fetchScene('Office'), next = office.peopleIn(id).find(([key]) => !c.textures.exists(key)); if (!next) return office.meetExtras(c, id);
  ensurePerson(c, ...next, { warm: ['idle'], dirs: ['down'] }); return true;
}
async function atDoor(c, p) {
  const moved = Math.hypot(p.x - was[0], p.y - was[1]) > 1; was = [p.x, p.y]; still = moved ? 0 : still + 1; if (!still || warming) return;
  const l = c.lots.find((q) => q.company?.unlocked && q.door && Math.hypot(q.door.x - p.x, q.door.y - p.y) < AT); if (!l) return;
  warming = true; try { do await whenIdle(200); while (world.mode === 'city' && Math.hypot(p.x - was[0], p.y - was[1]) < 2 && (warmAhead(c.textures, 'Office', { scenarioId: l.id }) || await meet(c, l.id))); } finally { warming = false; }
}
const door = (id, want) => ahead('Office', { scenarioId: id }, want);
export function look() {
  if (document.hidden || world.look === 'calm') return;
  if (world.mode === 'city') {
    const c = world.city, p = c?.player; if (!p || !c.lots) return;
    atDoor(c, p).catch(() => { /* the room is put up as you enter */ });
    const to = c.path && c.pathLot; if (to?.company?.unlocked) door(to.id, 4);
    c.lots.filter((l) => l.company?.unlocked && l.door).map((l) => [Math.hypot(l.door.x - p.x, l.door.y - p.y), l]).filter(([d]) => d < NEAR).sort((a, b) => a[0] - b[0]).slice(0, 2).forEach(([, l], i) => door(l.id, 3 - i / 2));
    const h = c.pathLot && HOUSES.has(c.pathLot.id) ? c.pathLot : c.lots.find((l) => HOUSES.has(l.id) && l.door && Math.hypot(l.door.x - p.x, l.door.y - p.y) < NEAR * 0.6); if (h) ahead('Zone', { id: h.id }, 2);
    for (const e of c.edgeEnds || []) { const z = c.zoneOfEnd(e); if (z?.open && Math.hypot(e.x * 16 - p.x, e.y * 16 - p.y) < NEAR * 1.4) { ahead('Zone', { id: z.id }, 3); zoneMiniLater(z.id); } }
  } else if (world.mode === 'zone') {
    const z = world.zone; if (!z) return;
    if (z.zoneId === 'spire') ahead('Zone', { id: 'spire', floor: (z.floor || 0) + 1 }, 3); else if (!z.room && ROOMS.has(z.zoneId)) ahead('Zone', { id: z.zoneId, room: 'inside' }, 3);
  }
}
export async function scout() {
  setInterval(look, 400); look();
  const w = world.city?.weeklyCo; if (w) await door(w.id, 1);
  for (const id of ZONES) { await ahead('Zone', { id }, 0.5); zoneMiniLater(id); }
}
