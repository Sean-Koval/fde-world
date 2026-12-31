// A side zone's small map for the HUD's top-right corner: the zone's piece of the World Map's own painting (minimap.js),
// with an arrow at each way out and where it leads (worldgeo.js exitsOf, the same links the World Map draws, so the two
// never disagree). Zone.js builds it on entering a zone; hud.js draws it with you and the doors on top.
import { placeMap, placeMapLater } from './minimap.js';
import { paintsAway } from './painter.js';
import { currentSeason } from './seasons.js';
import { listCompanies } from '../core/progress.js';
import { exitsOf, regionById } from './worldgeo.js';

export const ZS = 12; // pixels a tile in the base: twice what the corner shows, for sharp screens
const NAME = { city: 'City', park: 'Park', spire: 'Spire', yard: 'Yard', works: 'Works', docks: 'Docks' };
export const zoneMiniBase = id => placeMap(id, ZS).cv;
// The same, painted in the worker and kept until the season or your progress changes: { cv } when it is there already, else a
// promise of it, or null where the page has to paint it itself.
const minis = new Map();
export function zoneMiniLater(id) {
  if (!paintsAway()) return null;
  const mark = `${currentSeason()} ${listCompanies().map((c) => (c.unlocked ? 1 : 0) + String(c.verdict || '')).join()}`, had = minis.get(id);
  if (had?.mark === mark) return had.map || had.promise;
  const it = { mark, map: null }; minis.set(id, it);
  return (it.promise = placeMapLater(id, ZS).then((m) => (it.map = m)));
}
export function zoneMiniExits(id) {
  return exitsOf(id).map(e => ({ x: e.x, y: e.y, edge: e.edge, tram: e.by === 'tram', label: e.by === 'tram' ? 'Tram' : NAME[e.to] }));
}
export const zoneMiniTitle = id => regionById(id)?.name || '';
