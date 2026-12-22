// One public directory for the local walking map and the regional atlas.
// Remote destinations point to a transfer, never an inaccessible coordinate.
import { store } from '../core/storage.js';
import { ZONES } from './zones.js';
import { districtOf, TRAM_NETWORK } from './places.js';

// who and what is in each place to learn, so a name finds its place
export const areaWords = {
  spire: 'tower keeper lift stairs',
  docks: 'harbor harbour master captain ines vale marlo ship pier first crate',
  yard: 'switch house dex juno okafor wagons map the fields night run log detective',
  works: 'drafting hall test rig wren teo halden wind tunnel find the break',
};
export const includesQuery = (item, query) => {
  const text = [item.name, item.aliases, item.district, item.detail].filter(Boolean).join(' ').toLowerCase();
  return query.toLowerCase().trim().split(/\s+/).every(word => text.includes(word));
};

export function destinations(city, labels) {
  const activeId = store.get('round', null)?.sid;
  const companies = new Map(city.companies.map(c => [c.id, c]));
  const park = city.place === 'park';
  const result = [...labels, ...city.awayLabels()].map(l => {
    const c = companies.get(l.id);
    return { ...l, state: l.id === activeId ? 'active' : l.state, region: l.away ? park ? 'city' : 'park' : city.place,
      district: districtOf(c?.vertical)?.name, aliases: c?.vertical };
  });
  if (park) {
    result.push({ id: 'hq', state: 'hq', name: 'Forward Deployed HQ', region: 'city', away: true });
    result.push({ id: 'learn', state: 'learn', name: 'Learning Center', region: 'city', away: true });
  }
  for (const region of ['city', 'park']) for (const stop of TRAM_NETWORK[region]) {
    const local = city.tramSpots.find(t => t.stop.id === stop.id);
    result.push({ id: 'tram_' + stop.id, name: stop.name, detail: local ? 'Tram stop' : 'By tram',
      state: 'tram', region, away: !local, aliases: 'tram station platform', point: local?.stand });
  }
  for (const zone of ZONES) {
    const edge = city.edgeEnds.find(e => city.zoneOfEnd(e)?.id === zone.id);
    const point = edge && { x: edge.x * 16, y: edge.y * 16 };
    result.push({ id: zone.id, name: zone.name, detail: edge ? 'Walk ' + edge.dir : 'Via city tram',
      state: 'area', direction: edge?.dir, region: zone.id, aliases: areaWords[zone.id], point });
  }
  return result;
}

export function navigate(city, item, hud) {
  if (item.point) {
    const { x, y } = item.point;
    city.tapMove(x, y);
    if (city.path) hud.toast(item.state === 'area'
      ? `Walking to the ${item.direction} exit. Keep going to reach ${item.name}.`
      : `Walking to ${item.name} station.`);
    return;
  }
  if (item.state === 'area' || item.state === 'tram' || (item.away && item.id === 'learn')) {
    const stop = city.tramSpots.find(t => t.ride);
    if (!stop) { hud.toast('Open the world map for directions.'); return; }
    city.tapMove(stop.stand.x, stop.stand.y);
    hud.toast(`Walking to the tram. Transfer at ${city.place === 'park' ? 'Harbor Junction' : 'Harbor Park'} for ${item.name}.`);
    return;
  }
  if (city.walkToLot(item.id) === true) hud.toast(`Walking to ${item.name}.`);
}
