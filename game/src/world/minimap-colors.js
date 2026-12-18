// Minimap and full City Map colours for each season, so the small map looks like the street you are standing in:
// spring lawns are fresh with a few blossoms, summer is the art as drawn, fall lawns go olive with fallen leaves,
// and winter lawns are under snow with the pond frozen and snow on the roofs. Pure: no Phaser, so tests can call it.
import { hash2 } from './util.js';

const BASE = {
  road: '#4a4c5c', crosswalk: '#7c7e8c', sidewalk: '#a9a7b4', plaza: '#d6c49c', water: '#3d7cc2',
  path: '#c9a66b', grass_dark: '#2f5c32', grass: '#4f8a43', boards: '#9a6e44',
};
const SEASON = {
  spring: { grass: '#5c9a4a', grass_dark: '#356a3a' },
  summer: {},
  fall: { grass: '#7f9b48', grass_dark: '#5c7a3c', path: '#c29a5e' },
  winter: { grass: '#e6e7ec', grass_dark: '#bcc3cc', water: '#b6e1f0', path: '#d8cfbf', plaza: '#e2d8c4' },
};
// one-pixel touches on lawn tiles: [colour, share of tiles]
const FLECK = {
  spring: [['#f2aebe', 0.10], ['#fbf7ef', 0.04]],
  fall: [['#e89a3c', 0.12], ['#b2463f', 0.05]],
  winter: [['#6aa84f', 0.05]],
};
export const ROOF_SNOW = '#fbf7ef';

function kind(n) {
  if (n.startsWith('road')) return 'road';
  if (n.startsWith('crosswalk')) return 'crosswalk';
  if (n.startsWith('sidewalk')) return 'sidewalk';
  if (n.startsWith('plaza')) return 'plaza';
  if (n.startsWith('water')) return 'water';
  if (n === 'path') return 'path';
  if (n === 'floor_wood') return 'boards'; // Harbor Park's boardwalk
  if (n === 'grass_dark') return 'grass_dark';
  return 'grass';
}
export function minimapColour(name, season = 'summer') {
  const k = kind(name);
  return (SEASON[season] || {})[k] || BASE[k];
}
// A fleck colour for the lawn tile at x, y, or null. Deterministic, so the map never shimmers.
export function minimapFleck(name, season, x, y) {
  if (kind(name) !== 'grass') return null;
  const list = FLECK[season]; if (!list) return null;
  const r = hash2(x * 31 + 7, y * 17 + 3) / 4294967296;
  let acc = 0;
  for (const [c, p] of list) { acc += p; if (r < acc) return c; }
  return null;
}
export const roofSnow = (season) => season === 'winter';
