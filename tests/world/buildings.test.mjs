// Every business has a building of its own (docs/BUILDINGS_PLAN.md): no two city companies share a drawing, each
// drawing is its own picture in the atlas (not an alias or a recoloured copy at the same place), and the map's
// size table matches the art for every per-business building.
//   node tests/world/buildings.test.mjs
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { buildCity, BUILDING_META, COMPANY_BUILDING } from '../../game/src/world/citymap.js';
import { BLD } from '../../game/src/world/bld3d-meta.js';
import { placeOf } from '../../game/src/world/places.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const json = (p) => JSON.parse(readFileSync(path.join(ROOT, p), 'utf8'));
const BF = json('game/src/assets/buildings.json').frames;
const index = json('game/src/data/index.json');
let fails = 0, checks = 0;
const check = (ok, msg) => { checks++; if (!ok) { fails++; console.error('FAIL', msg); } };

const cos = index.scenarios.map(s => ({ id: s.id, vertical: s.vertical, tier: s.tier, company: s.company }));
const cityCos = cos.filter(c => placeOf(c) === 'city');
const lots = buildCity(cos).lots.filter(l => l.kind === 'company');
const frameOf = (lot) => BLD[lot.style] ? lot.style : (BF[`${lot.style}_${lot.variant}`] ? `${lot.style}_${lot.variant}` : lot.style);

// 1. every city company has its own building, listed in COMPANY_BUILDING
for (const c of cityCos) check(!!COMPANY_BUILDING[c.id], `${c.id} (${c.company}) has a building of its own`);
// 2. no two businesses share a drawing
const seen = new Map();
for (const lot of lots) {
  const f = frameOf(lot);
  check(!seen.has(f), `${lot.id} and ${seen.get(f)} share the building ${f}`);
  seen.set(f, lot.id);
}
// 3. each drawing is its own picture: present, not an alias, not at the same atlas spot as another, its own size meta
const spots = new Map();
for (const [id, style] of Object.entries(COMPANY_BUILDING)) {
  const f = BLD[style];
  check(!!f, `${id}: ${style} has a 3D drawing`); if (!f) continue;
  const at = f.frames['day:main'], k = `${f.atlas}:${at[0]},${at[1]}`;
  check(!spots.has(k), `${style} and ${spots.get(k)} are the same picture`); spots.set(k, style);
  const m = BUILDING_META[style];
  check(!!m && m.w === f.w && m.h === f.h, `${style}: map size table matches the art`);
  check(!!m && m.door[0] === f.door.x && m.fp[1] === f.footprint.y && m.fp[3] === f.footprint.h && m.solid === f.solid, `${style}: map door and footprint match the art`);
  check(!!f.frames['lit:main'], `${style}: has a night overlay`);
  check(!!f.frames['snow:main'], `${style}: has snow to wear in winter`);
  check(f.cast.length > 0, `${style}: throws a shadow`);
  check(f.solid.every(r => r[2] > 0 && r[3] > 0 && r[0] >= -1 && r[0] + r[2] <= f.w + 1), `${style}: its walls stay inside its picture`);
}
// 4. the lot's building is the company's own
for (const lot of lots) check(lot.style === COMPANY_BUILDING[lot.id], `${lot.id}: stands in ${lot.style}`);

console.log(fails ? `${fails} of ${checks} building checks failed` : `buildings: all ${checks} checks pass`);
process.exit(fails ? 1 : 0);
