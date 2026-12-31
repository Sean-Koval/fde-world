// Doors line up with the art: every building records where its door is drawn (the "opening"), the doorway
// animation and the walk in use that box, a door up a flight of steps opens at the top of the steps (not at
// the foot), a door at street level stands on a step instead of running into the sprite's bottom edge, and
// no building's door is drawn outside the map.
//   node tests/world/doors.test.mjs
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { buildCity, doorOpening, BUILDING_META, W, H, T } from '../../game/src/world/citymap.js';
import { BLD } from '../../game/src/world/bld3d-meta.js';
import { placeOf } from '../../game/src/world/places.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const json = (p) => JSON.parse(readFileSync(path.join(ROOT, p), 'utf8'));
const BF = json('game/src/assets/buildings.json').frames;
const index = json('game/src/data/index.json');
let fails = 0, checks = 0;
const check = (ok, msg) => { checks++; if (!ok) { fails++; console.error('FAIL', msg); } };

// 1. the art: every building frame says where its door is drawn, and the box makes sense
for (const [name, f] of Object.entries(BF)) {
  if (f.overlay_for || name.endsWith('_lit')) continue;
  const o = f.opening, d = f.door;
  check(!!o && o.w > 0 && o.h > 0, `${name}: the art records where its door is drawn`);
  if (!o || !d) continue;
  check(o.x >= 0 && o.y >= 0 && o.x + o.w <= f.w && o.y + o.h <= f.h, `${name}: the door is inside the picture`);
  check(Math.abs(o.x + o.w / 2 - d.x) <= 1, `${name}: the doorway is centred on the entrance (${o.x + o.w / 2} vs ${d.x})`);
  check(o.y + o.h <= d.y, `${name}: the doorway is at or above the ground point`);
  // a door at street level needs a sill and a step under it, so its bottom isn't cut off by the sprite edge
  check(o.y + o.h <= f.h - 3, `${name}: the door ends at least 3px above the sprite's bottom edge (ends ${o.y + o.h} of ${f.h})`);
  // a door up a flight of steps: the doorway is at the top of them
  if (f.footprint && o.y + o.h < f.footprint.y + f.footprint.h - 2) check(false, `${name}: the doorway sits behind the building's front edge`);
}
// bank and law firm doors are at the top of their steps
for (const style of ['bank', 'lawfirm']) {
  const f = BF[style]; const o = f.opening;
  check(o && f.h - (o.y + o.h) >= 8, `${style}: the door is drawn at the top of the steps (${o && f.h - (o.y + o.h)}px above the ground)`);
}

// the 3D buildings: the drawn doorway sits on its sill, the sill is reached from the ground point over the walkable
// steps, and nothing solid stands in that approach (boundaries.test.mjs walks it at a person's width)
for (const [name, f] of Object.entries(BLD)) {
  if (!f.door) continue;
  const o = f.opening;
  check(o.x >= 0 && o.y >= 0 && o.x + o.w <= f.w && o.y + o.h <= f.h, `${name}: the door is inside the picture`);
  check(Math.abs(o.x + o.w / 2 - f.sill.x) <= 1 && Math.abs(o.y + o.h - f.sill.y) <= 1.5, `${name}: the doorway stands on its sill`);
  check(o.y + o.h <= f.door.y, `${name}: the doorway is at or above the ground point`);
}

// 2. the fallback for art with no opening: the old door box above the ground point
{ const o = doorOpening({ door: { x: 10, y: 50, w: 12, h: 20 } }, 100, 200, { x: 110, y: 250 });
  check(o.x === 104 && o.y === 230 && o.w === 12 && o.h === 20, `fallback opening (${JSON.stringify(o)})`); }

// 3. the city: every city company (Harbor Park's are checked in park.test.mjs), HQ and the Learning Center have their door on the map, fully inside it
const cos = index.scenarios.map(s => ({ id: s.id, vertical: s.vertical, tier: s.tier, company: s.company }));
const city = buildCity(cos);
const cityCos = cos.filter(c => placeOf(c) === 'city');
check(city.lots.filter(l => l.kind === 'company').length === cityCos.length, `every city company has a lot (${city.lots.length} lots, ${cityCos.length} city companies)`);
for (const lot of city.lots) {
  const style = lot.kind === 'learn' ? 'hq' : lot.style;
  const b3 = BLD[lot.kind === 'learn' ? 'learn' : lot.style];
  const f = b3 ? { ...b3, door: { ...b3.door, y: b3.h } } : BF[`${style}_${lot.variant}`] || BF[style]; check(!!f, `${lot.id || lot.kind}: art for ${style}`); if (!f) continue;
  const bm = BUILDING_META[b3 && lot.kind === 'learn' ? 'learn' : style];
  check(f.w === bm.w && f.h === bm.h, `${style}: map size table matches the art`);
  const left = Math.round(lot.cx - f.w / 2), top = lot.bottom - f.h;
  const door = { x: left + f.door.x, y: top + f.door.y };
  const o = doorOpening(f, left, top, door);
  const id = lot.id || lot.kind;
  check(left >= 0 && top >= 0 && left + f.w <= W * T && top + f.h <= H * T, `${id}: the building is inside the map`);
  check(o.x >= 0 && o.y >= 0 && o.x + o.w <= W * T && o.y + o.h <= H * T, `${id}: its door is drawn inside the map`);
  // something to stand on in front of the door: the tile below the building is a sidewalk or the plaza
  const below = city.ground[Math.floor(lot.bottom / T)]?.[Math.floor(door.x / T)] || '';
  check(/^(sidewalk|plaza|path|crosswalk)/.test(below), `${id}: the door opens onto pavement (${below})`);
}

console.log(fails ? `${fails} of ${checks} door checks failed` : `doors: all ${checks} checks pass`);
process.exit(fails ? 1 : 0);
