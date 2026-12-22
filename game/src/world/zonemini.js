// A side zone's small map for the HUD's top-right corner: the zone's piece of the World Map's own painting (minimap.js),
// with an arrow at each way out and where it leads (worldgeo.js exitsOf, the same links the World Map draws, so the two
// never disagree). Zone.js builds it on entering a zone; hud.js draws it with you and the doors on top.
import { placeMap } from './minimap.js';
import { exitsOf, regionById } from './worldgeo.js';

export const ZS = 12; // pixels a tile in the base: twice what the corner shows, for sharp screens
const NAME = { city: 'City', park: 'Park', spire: 'Spire', yard: 'Yard', works: 'Works', docks: 'Docks' };
export const zoneMiniBase = id => placeMap(id, ZS).cv;
export function zoneMiniExits(id) {
  return exitsOf(id).map(e => ({ x: e.x, y: e.y, edge: e.edge, tram: e.by === 'tram', label: e.by === 'tram' ? 'Tram' : NAME[e.to] }));
}
export const zoneMiniTitle = id => regionById(id)?.name || '';
