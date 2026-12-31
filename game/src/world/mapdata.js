// What stands where on the painted maps: every place's ground, and every business, landmark and stop as a site with its
// position on the shared map (worldgeo.js tiles), its picture's name, its district and how you stand with it.
// round/worldmap.js, hud/gamemenu.js and the minimaps all read this one list, so they can't disagree.
import { buildCity, DISTRICTS, BUILDING_META } from './citymap.js';
import { buildPark, PARK_DISTRICTS } from './parkmap.js';
import { WAGON_X, wagonAt, HOUSE, ROUNDHOUSE, TABLE, TOWER, yardTile, yardProps } from './yardmap.js';
import { OFFICE, MARKET, WAREHOUSE, CRANE, LIGHTHOUSE, SHIP } from './docksmap.js';
import { TOWER_AT, DOME } from './spiremap.js';
import { worksTile, worksProps, HALL, RIG, TABLE_X, TABLE_ROW } from './worksmap.js';
import { docksRails } from './docksline.js';
import { regionById, ZW, ZH } from './worldgeo.js';
import { STATE_COLOR } from './minimap-colors.js';
import { spireTile as zoneTile, spireProps as zoneProps } from './spiremap.js';
import { docksTile, docksProps } from './docksmap.js';

const T = 16;
const ZONES = { spire: [zoneTile, zoneProps], yard: [yardTile, yardProps], works: [worksTile, worksProps], docks: [docksTile, docksProps] };

let cache = null;
// Each place's ground (rows of tile names), rails, tram stops, props and lots. Built once per list of companies.
export function mapPlaces(companies) {
  const key = companies.map(c => c.id + c.tier + c.vertical).join();
  if (cache && cache.key === key) return cache;
  const city = buildCity(companies), park = buildPark(companies);
  cache = { key, city: { ground: city.ground, rails: city.tram.rails, stops: city.tramStops, props: city.props, lots: city.lots, raw: city },
    park: { ground: park.ground, rails: park.tram.rails, stops: park.tramStops, props: park.props, lots: park.lots, raw: park } };
  for (const [id, [tile, props]] of Object.entries(ZONES)) {
    cache[id] = { ground: Array.from({ length: ZH }, (_, y) => Array.from({ length: ZW }, (_, x) => tile(x, y))), rails: id === 'docks' ? docksRails(ZW) : [], stops: [], props: props(), lots: [] };
  }
  return cache;
}

export const DISTRICT_LIST = [...DISTRICTS.map(d => ({ ...d, place: 'city' })), ...PARK_DISTRICTS.map(d => ({ ...d, place: 'park' }))];
const districtFor = v => DISTRICT_LIST.find(d => d.vertical === v);

// How you stand with a company, the same words and colours everywhere. A hire verdict earns one to three stars.
const STARS = { 'Lean hire': 1, Hire: 2, 'Strong hire': 3 };
export const stateOf = c => (c.weekly ? 'weekly' : c.verdict ? 'played' : c.unlocked ? 'open' : 'locked');
export const starsOf = c => STARS[c.verdict] || 0;
const shortName = n => n.split(/\s+/)[0].replace(/[,&]+$/, '');

// The side zones' buildings and landmarks: [id, picture, x of the middle, bottom row, size in world px, scale, name]
const MARKS = {
  spire: [['spire', 'steeple', TOWER_AT.x / T, TOWER_AT.y / T + 1, TOWER_AT.w, TOWER_AT.h, 0.95, 'The Spire'], ['dome', 'dome', DOME.cx / T, DOME.bottom / T, DOME.w, DOME.h, 1]],
  docks: [['harbour', 'harbour', (OFFICE.left + OFFICE.w / 2) / T, OFFICE.bottom / T, OFFICE.w, OFFICE.h, 1.2, "Harbour Master's office"], ['market', 'market', MARKET.cx / T, MARKET.bottom / T, MARKET.w, MARKET.h, 0.85],
    ['warehouse', 'warehouse', WAREHOUSE.cx / T, WAREHOUSE.bottom / T, WAREHOUSE.w, WAREHOUSE.h, 0.9], ['crane', 'crane', CRANE.x / T, CRANE.bottom / T, CRANE.w, CRANE.h, 0.9],
    ['light', 'light', LIGHTHOUSE.cx / T, LIGHTHOUSE.bottom / T, LIGHTHOUSE.w * 1.4, LIGHTHOUSE.h, 1], ['ship', 'ship', (SHIP.left + SHIP.w / 2) / T, SHIP.bottom / T, SHIP.w, SHIP.h * 0.8, 1]],
  yard: [['switchhouse', 'switchhouse', (HOUSE.left + HOUSE.w / 2) / T, HOUSE.bottom / T, HOUSE.w, HOUSE.h, 1.2, 'Switch House'], ['roundhouse', 'roundhouse', TABLE.cx, ROUNDHOUSE.y1 + 1, 176, 66, 1], ['turntable', 'turntable', TABLE.cx, TABLE.cy + TABLE.r, TABLE.r * 32, TABLE.r * 30, 1],
    ['tower', 'watertower', (TOWER.x0 + TOWER.x1 + 1) / 2, TOWER.y1 + 1, 50, 98, 0.9], ...WAGON_X.flatMap((row, r) => row.map((c, i) => { const w = wagonAt(r, c); return ['wagon', `wagon${r * 5 + i}`, w.x / T, w.bottom / T, 48, 28, 1.1]; }))],
  works: [['drafting', 'drafting', HALL.cx / T, HALL.bottom / T, HALL.w, HALL.h, 1.2, 'Drafting Hall'], ['rig', 'rig', RIG.cx / T + 1.4, RIG.bottom / T, RIG.w, RIG.h, 1.05, 'Test Rig'],
    ...TABLE_X.map(x => ['table', 'table', x, TABLE_ROW + 1, 34, 22, 1])],
};

// Every site on the shared map. x: its middle; base: the line it stands on; w, h: its picture's size, all in tiles.
export function mapSites(companies) {
  const P = mapPlaces(companies), byId = Object.fromEntries(companies.map(c => [c.id, c])), out = [];
  for (const place of ['city', 'park']) {
    const r = regionById(place), k = place === 'city' ? 1.06 : 1.16;
    for (const lot of P[place].lots) {
      if (lot.kind === 'decor') continue;
      const m = BUILDING_META[lot.style] || { w: 112, h: 112 }, s = { id: lot.id || lot.kind, kind: lot.kind, place, style: lot.kind === 'learn' ? 'learn' : lot.style, x: r.x + lot.cx / T, base: r.y + lot.bottom / T, w: m.w / T * k, h: m.h / T * k };
      if (lot.kind === 'home') { out.push({ ...s, kind: 'mark', name: '', color: '#8a8798', state: '' }); continue; } // drawn, not named
      if (lot.kind === 'company') {
        const c = { ...lot.company, ...(byId[lot.id] || {}) }, d = districtFor(c.vertical) || {};
        Object.assign(s, { name: c.company, short: shortName(c.company), co: c, state: stateOf(c), stars: starsOf(c), color: d.color || '#c9c6d2', district: d.name || '', tier: c.tier });
      } else Object.assign(s, lot.kind === 'hq' ? { name: 'Forward Deployed HQ', short: 'HQ', state: 'hq', color: STATE_COLOR.hq } : { name: 'Learning Center', short: 'Learn', state: 'learn', color: STATE_COLOR.learn });
      out.push(s);
    }
  }
  for (const [place, list] of Object.entries(MARKS)) {
    const r = regionById(place);
    for (const [id, style, x, base, w, h, k, name] of list) out.push({ id: `${place}:${id}`, kind: 'mark', place, style, name: name || '', x: r.x + x, base: r.y + base, w: w / T * k, h: h / T * k, color: '#8a8798', state: '' });
  }
  return out;
}
// A site's picture box in tiles: [x, y, w, h].
export const siteBox = s => [s.x - s.w / 2, s.base - s.h, s.w, s.h];
