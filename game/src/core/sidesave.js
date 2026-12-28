// The save file's side-game part (no UI, no imports but storage): the Spire, the Integration Yard, Blueprint Works, the
// Decomposition Docks, the Learning Center, the wardrobe and the log of what bit at the end of the pier. Cloud saves carry the same keys; the save file is how a
// player with no team server moves to another device, so it has to carry them too.
//
// A save file can be pasted from anywhere, so nothing in it is trusted: only plain numbers, booleans and short id-like
// strings survive, to a fixed depth and size. Each game's own loader then drops ids and values it doesn't know.
import { store } from './storage.js';

export const SIDE_KEYS = ['tower', 'yard', 'works', 'docks', 'learn', 'wardrobe', 'houses', 'harbour'];
export const SIDE_LABELS = { tower: 'the Spire', yard: 'the Integration Yard', works: 'Blueprint Works', docks: 'the Docks', learn: 'lessons', wardrobe: 'outfit', houses: 'keepsakes', harbour: 'harbor log' };
const ID = /^[\w-]{1,40}$/, BAD = new Set(['__proto__', 'constructor', 'prototype']);
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);

function plain(v, depth) {
  if (v === null || typeof v === 'boolean') return v;
  if (typeof v === 'number') return Number.isFinite(v) ? v : undefined;
  if (typeof v === 'string') return ID.test(v) ? v : undefined;
  if (typeof v !== 'object' || depth <= 0) return undefined;
  if (Array.isArray(v)) return v.slice(0, 200).map(x => plain(x, depth - 1)).filter(x => x !== undefined);
  const out = {};
  for (const k of Object.keys(v).slice(0, 300)) { if (!ID.test(k) || BAD.has(k)) continue; const x = plain(v[k], depth - 1); if (x !== undefined) out[k] = x; }
  return out;
}
const nums = o => Object.fromEntries(Object.entries(isObj(o) ? o : {}).filter(([, v]) => typeof v === 'number').map(([k, v]) => [k, Math.max(0, Math.floor(v))]));

// One game's saved value, cleaned, or null when there is nothing usable in it.
export function cleanSide(key, v) {
  if (!SIDE_KEYS.includes(key) || !isObj(v)) return null;
  const o = plain(v, 4);
  if (key === 'tower') { o.run = null; o.tries = nums(o.tries); o.best = nums(o.best); } // a floor half climbed stays behind
  if (key === 'learn') {
    o.read = nums(o.read);
    o.check = Object.fromEntries(Object.entries(isObj(o.check) ? o.check : {}).filter(([, c]) => isObj(c) && Number.isInteger(c.k) && c.k >= 0));
    if (o.did) o.did = Object.fromEntries(Object.entries(isObj(o.did) ? o.did : {}).filter(([, d]) => isObj(d) && Number.isFinite(d.n)));
    if (typeof o.guide !== 'string') o.guide = null;
  }
  if (key === 'wardrobe') { if (!isObj(o.worn)) delete o.worn; if (Array.isArray(o.seen)) o.seen = o.seen.filter(x => typeof x === 'string'); else delete o.seen; }
  return Object.keys(o).length ? o : null;
}
// Keep the games a file has progress for. Files saved before this have none, and that is fine.
export function parseSide(side) {
  const out = {};
  if (isObj(side)) for (const k of SIDE_KEYS) { const v = cleanSide(k, side[k]); if (v) out[k] = v; }
  return out;
}
export const exportSide = () => parseSide(Object.fromEntries(SIDE_KEYS.map(k => [k, store.get(k, null)])));
// Write what the file has. A game the file says nothing about keeps its progress on this device.
export function importSide(side) { for (const k of SIDE_KEYS) if (side && side[k]) store.set(k, side[k]); }
