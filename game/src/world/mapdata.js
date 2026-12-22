// What stands where on the painted maps: every place's ground, and every business, landmark and stop as a site with its
// position on the shared map (worldgeo.js tiles), its picture's name, its district and how you stand with it.
// round/worldmap.js, hud/gamemenu.js and the minimaps all read this one list, so they can't disagree.
import { buildCity, DISTRICTS, BUILDING_META } from './citymap.js';
import { buildPark, PARK_DISTRICTS } from './parkmap.js';
import { WAGON_X, yardTile, yardProps } from './yardmap.js';
import { worksTile, worksProps, HALL, RIG, TABLE_X, TABLE_ROW } from './worksmap.js';
import { docksRails } from './docksline.js';
import { regionById, ZW, ZH } from './worldgeo.js';
import { STATE_COLOR } from './minimap-colors.js';
import { zoneTile, zoneProps } from '../scenes/Zone.js';
import { docksTile, docksProps } from '../scenes/zone-docks.js';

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
  spire: [['spire', 'spire', 20.5, 12, 72, 184, 1.15, 'The Spire']],
  docks: [['harbour', 'harbour', 8.5, 14, 104, 92, 1.35, "Harbour Master's office"], ['crane', 'crane', 31.2, 16.8, 60, 116, 1.1], ['ship', 'ship', 28.8, 25.4, 208, 96, 1]],
  yard: [['switchhouse', 'switchhouse', 25, 17.2, 112, 100, 1.45, 'Switch House'],
    ...WAGON_X[0].map((x, i) => ['wagon', 'wagon' + i, x + 1.7, 6.9, 52, 26, 1.15]), ...WAGON_X[1].map((x, i) => ['wagon', 'wagon' + (i + 5), x + 1.7, 21.9, 52, 26, 1.15])],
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
