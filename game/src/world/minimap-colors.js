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

// ------------------------------------------------------------------ the painted maps
// The World Map, the City Map, the minimap and the side zones' small maps are one painting (world/mapart.js) at
// different sizes. Every material is a short ramp from shade to light, so relief is a step along the ramp, never a grey
// wash over it.
const PAINT = {
  summer: {
    grass: ['#46783d', '#538a42', '#63a04a', '#79b253', '#92c362'], meadow: ['#65a24d', '#76b153', '#88be5b', '#9ccb68', '#b2d87a'],
    sand: ['#c7a76c', '#dcc189', '#eedcab'], rock: ['#54493f', '#74665a', '#948573', '#b8a98f'],
    sea: ['#1d4a86', '#235594', '#2b66a6', '#367bb8', '#4a96ca', '#74b9dc'], foam: '#e6f5f4', mark: '#5b9fd0', fresh: ['#357ab4', '#4a96ca', '#74b9dc'], bank: '#3d6a3f',
    path: ['#a98350', '#d0ab70', '#e2c58d'], walk: ['#908c94', '#bdb8b8', '#cbc6c4'], plaza: ['#ab9368', '#dbc89e', '#e8dab6'], boards: ['#6d4a2d', '#94683f', '#b08252'],
    bed: ['#55525c', '#77737c', '#8f8b92'], hedge: ['#2f5c32', '#3f7a3c', '#58964a'],
    round: [['#234a2f', '#2f6238', '#40803f', '#5b9c47', '#82b957'], ['#25502f', '#357036', '#4a8b40', '#69a84c', '#93c460'], ['#1f452f', '#2a5a37', '#38743f', '#4f8f48', '#70ab54']],
    pine: [['#17372b', '#1f4a34', '#2a5f3d', '#3b7747', '#559052']], snowTree: null,
    peak: ['#5d6b72', '#7c8a8b', '#9caaa3', '#c2cabb'], cap: ['#c7d4e2', '#f7fafc'],
  },
  spring: {
    grass: ['#4c8a48', '#5b9c4d', '#6fb057', '#87c363', '#a3d476'], meadow: ['#6fb25a', '#82c062', '#96cd6d', '#acda7c', '#c4e690'],
    round: [['#285a35', '#38753d', '#4d9145', '#6fae52', '#9acb68'], ['#a4567a', '#c9779a', '#e39ab4', '#f3bccb', '#fde0e4'], ['#2a5c36', '#3c7a3f', '#549848', '#78b556', '#a4d06e']],
  },
  fall: {
    grass: ['#66702f', '#7b8338', '#949542', '#ada94f', '#c5bc63'], meadow: ['#92983f', '#a5a749', '#b8b555', '#c9c265', '#dbd07c'],
    round: [['#4a4a26', '#646230', '#80783a', '#a09146', '#beab58'], ['#6a3423', '#8a472b', '#a85d36', '#c47a48', '#d99a62'], ['#6b5424', '#8b6e2d', '#aa8939', '#c6a54b', '#dcc067']],
  },
  winter: {
    grass: ['#a3b4cd', '#bccadd', '#d3ddea', '#e6ecf4', '#f7f9fc'], meadow: ['#c9d5e4', '#d8e1ec', '#e6ecf4', '#f1f5f9', '#ffffff'],
    sand: ['#b3b1b4', '#cfccca', '#e8e6e0'], rock: ['#4c4c58', '#6c6d7a', '#8f919c', '#bcbfc8'],
    sea: ['#274f78', '#2f5d88', '#3a7099', '#4b88ad', '#6ca8c5', '#a4d0e0'], foam: '#ffffff', mark: '#7fb3cc', fresh: ['#8fc3d8', '#b2dbe8', '#d3edf4'], bank: '#8c9fb6',
    path: ['#94866f', '#cabda6', '#ded5c4'], walk: ['#8d8e9d', '#bcbdc8', '#cdced7'], plaza: ['#a59a86', '#d8cfbe', '#e6dece'], boards: ['#66503d', '#907355', '#b59a7c'],
    bed: ['#5c5c69', '#7f7f8b', '#a0a1ab'], hedge: ['#5c7a6a', '#a9bcc0', '#eef3f7'],
    round: [['#2a4238', '#3b5648', '#547062', '#84a298', '#dfe9ee'], ['#4a434c', '#645b63', '#827880', '#b3aeb8', '#eef2f6'], ['#243c33', '#334e41', '#4a6658', '#7a988d', '#d7e3e8']],
    pine: [['#142d28', '#1c3d34', '#2a5445', '#9fbcc0', '#ffffff']],
    peak: ['#56657a', '#76869a', '#9dabbd', '#c9d3df'], cap: ['#cbd8e8', '#ffffff'],
  },
};
export const mapPalette = (season = 'summer') => ({ ...PAINT.summer, ...(PAINT[season] || {}) });
// What a place's ground tile is, for the painted maps.
export const GROUND = { wild: 0, grass: 1, path: 2, walk: 3, plaza: 4, trim: 5, boards: 6, fresh: 7, sea: 8, bed: 9, hedge: 10 };
export function groundKind(n) {
  if (n.startsWith('water')) return GROUND.fresh;
  if (n.startsWith('sidewalk') || n.startsWith('crosswalk')) return GROUND.walk;
  if (n === 'plaza_trim') return GROUND.trim;
  if (n.startsWith('plaza')) return GROUND.plaza;
  if (n.startsWith('road')) return GROUND.bed; // the only 'road' tiles left are the Yard's tracks and the Works' test pad
  if (n === 'path') return GROUND.path;
  if (n === 'floor_wood') return GROUND.boards;
  if (n === 'hedge') return GROUND.hedge;
  return GROUND.grass;
}
// One colour for one meaning, on every map: this week, worked, open, locked.
export const STATE_COLOR = { weekly: '#f2c14e', played: '#6fb7e8', open: '#f4f1e8', locked: '#8b889a', hq: '#f08a4b', learn: '#8fd694' };
export const STATE_TEXT = { weekly: 'This week', played: 'Worked', open: 'Open', locked: 'Locked', hq: 'Home base', learn: 'Lessons' };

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
