// What each Harbor Park district has of its own, so you know where you are without reading the sign: a class out of doors
// at Campus Commons, the old semaphore on Telecom Hill, pinwheels and a charging cart at Power & Grid, a produce stand on
// Retail Row, containers and a forklift in the Freight Yard. Each also has its own shrub by the front doors. Things stand
// on lawns and forecourts, never on a walk; the boardwalk stays open. Drawn in park-district-art.js. Pure: no Phaser.
import { PROP_META, FOLIAGE } from './citymap.js';

// as in PROP_META: size, a = anchor, c = the base you bump into. frames: how many pictures it runs through, each held for
// `hold` sixths of a second; lit: it has lights of its own after dark.
const SHRUB = { w: 22, h: 17, a: [0.5, 0.9412], c: [3, 10, 16, 6] };
export const KIT_META = {
  kit_class: { w: 58, h: 34, a: [0.5, 0.941], c: [3, 20, 52, 11] },
  kit_sundial: { w: 18, h: 22, a: [0.5, 0.955], c: [3, 16, 12, 5] },
  kit_semaphore: { w: 32, h: 56, a: [0.5, 0.982], c: [11, 49, 10, 6], frames: 4, hold: 14 },
  kit_relay: { w: 26, h: 26, a: [0.5, 0.962], c: [2, 18, 21, 7], frames: 3, hold: 4, lit: true },
  kit_pinwheels: { w: 37, h: 28, a: [0.5, 0.929], c: [4, 23, 29, 3], frames: 4 },
  kit_cart: { w: 48, h: 29, a: [0.5, 0.931], c: [2, 19, 44, 8], lit: true },
  kit_stand: { w: 32, h: 36, a: [0.5, 0.944], c: [2, 24, 27, 10], lit: true },
  kit_board: { w: 16, h: 21, a: [0.5, 0.929], c: [2, 14, 12, 5] },
  kit_containers: { w: 60, h: 36, a: [0.5, 0.944], c: [2, 20, 54, 14] },
  kit_forklift: { w: 31, h: 29, a: [0.5, 0.914], c: [1, 19, 28, 7] },
  kit_barrels: { w: 20, h: 20, a: [0.5, 0.9], c: [2, 10, 15, 8] },
  kit_kite: { w: 16, h: 36, a: [0.5, 1], c: [0, 0, 0, 0], frames: 4, hold: 2 },
  kit_birds: { w: 18, h: 33, a: [0.5, 0.955], c: [5, 28, 8, 4] },
  kit_lavender: SHRUB, kit_plume: SHRUB, kit_boxball: SHRUB, kit_thrift: SHRUB,
  kit_sunflowers: { w: 22, h: 28, a: [0.5, 0.964], c: [3, 21, 16, 6] },
};
Object.assign(PROP_META, KIT_META);
const SHRUBS = { 'Campus Commons': 'kit_lavender', 'Telecom Hill': 'kit_plume', 'Power & Grid': 'kit_sunflowers', 'Retail Row': 'kit_boxball', 'Freight Yard': 'kit_thrift' };
for (const n of Object.values(SHRUBS)) FOLIAGE.add(n);
export const shrubOf = (lot) => SHRUBS[lot.district] || 'bush';

// [what, x, y in tiles (where its feet are), district]
export const KIT = [
  ['kit_class', 12.05, 19.05, 'Campus Commons'], ['kit_sundial', 21, 13.5, 'Campus Commons'],
  ['kit_semaphore', 56.2, 18.4, 'Telecom Hill'], ['kit_relay', 50.6, 18.8, 'Telecom Hill'],
  ['kit_pinwheels', 59, 31.9, 'Power & Grid'], ['kit_cart', 51.2, 31.7, 'Power & Grid'],
  ['kit_stand', 43.1, 35.4, 'Retail Row'], ['kit_board', 32.8, 36.2, 'Retail Row'],
  ['kit_containers', 16.4, 31.9, 'Freight Yard'], ['kit_forklift', 3.3, 31.9, 'Freight Yard'], ['kit_barrels', 9, 31.9, 'Freight Yard'],
  ['kit_birds', 16.2, 25.9, 'the pond'],
];
export function dressDistricts(pl, T = 16) {
  for (const [name, x, y, district] of KIT) pl.place(name, x * T, y * T, [[0, 0]], { district });
  const tree = pl.props.find((p) => p.name === 'tree_round' && p.x > 26 * T && p.y > 16 * T && p.y < 20 * T); // on the green, by the north path
  if (tree) pl.props.push({ name: 'kit_kite', x: tree.x + 7, y: tree.y + 0.5, district: 'the green' });         // up in its leaves
}
