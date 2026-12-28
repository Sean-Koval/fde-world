// What each kind of ground is made of, per district and season. A material is a pattern (patterns.js) and a ramp of
// tones; tone MID is the stone itself, lower is darker, and the joint has a colour of its own.
import { ashlar, herringbone, basket, setts, checker, hexes, planks, gravel, lawn, duff } from './patterns.js';

export const MID = 5;
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const pack = (r, g, b) => ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
export const C = (h) => pack(...hex(h));
export const mix = (a, b, k) => { const p = hex(a), q = hex(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
// eleven tones round `base`: five steps down toward `dark`, five up toward `light`. step: how strong one step is.
export function ramp(dark, base, light, step = 0.13) {
  const out = new Uint32Array(11);
  for (let i = 0; i < 11; i++) { const k = i - MID; out[i] = C(k < 0 ? mix(base, dark, Math.min(1, -k * step * 1.25)) : mix(base, light, Math.min(1, k * step * 1.35))); }
  return out;
}
const memo = new Map();
const once = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };
const PAT = {
  panels: () => ashlar([64], 64, 64, 71, { round: 0, wear: 0.05 }),
  slab: () => ashlar([16, 16], 26, 46, 11), slabBig: () => ashlar([24, 24, 16], 34, 58, 23), ashlarS: () => ashlar([12, 12, 8], 16, 30, 37),
  herring: () => herringbone(8, 5), basket: () => basket(8, 9), brick: () => ashlar([8], 16, 16, 51, { round: 0, wear: 0.12 }),
  setts: () => setts(10, 8, 7), settsS: () => setts(8, 7 + 1, 91, 1), checker: () => checker(16, 13), checkerBig: () => checker(32, 29), hexes: () => hexes(3),
  planksV: () => planks(true, 3), planksH: () => planks(false, 8), gravel: () => gravel(17), lawn: () => lawn(41), lawnLong: () => lawn(77, 1100, true), duff: () => duff(61),
};
export const pattern = (k) => once('p:' + k, PAT[k]);

// m(pattern, base, joint, dark, light, options)
const m = (pat, base, joint, { dark = '#5b4a4c', light = '#fff6df', step = 0.12, tint = 1, big = 1 } = {}) => ({ pat, ramp: ramp(dark, base, light, step), joint: C(joint), tint, big, base });
const COOL = { dark: '#3b3d58', light: '#f4f6ff' };
// lane: where you walk. deck: the furniture zones and crossings down the middle. band: the edging course between them.
const DISTRICT = {
  financial: { lane: m('slab', '#c3c5cd', '#9396a6', COOL), deck: m('setts', '#9a9eb0', '#696d82', { ...COOL, step: 0.15 }), band: '#6f7488' },
  health: { lane: m('hexes', '#dcdfd9', '#abcfc3', { dark: '#4b7f7c', light: '#ffffff' }), deck: m('checker', '#c5d6cf', '#8fbfb2', { dark: '#3b7a76', light: '#ffffff' }), band: '#5fae9f' },
  insurance: { lane: m('slab', '#e2c0a0', '#b48a70', { dark: '#6b3f44', light: '#fff0d8' }), deck: m('herring', '#bf7656', '#8a4d42', { dark: '#5a2834', light: '#ffc99a', step: 0.14 }), band: '#8a4438' },
  legal: { lane: m('ashlarS', '#b7a6a8', '#85757c', { dark: '#40364a', light: '#fff2dc' }), deck: m('setts', '#74728a', '#4b4a60', { ...COOL, step: 0.15 }), band: '#a5743f' },
  civic: { lane: m('slabBig', '#e6e2d6', '#b6b0a8', { dark: '#5a5668', light: '#ffffff' }), deck: m('checkerBig', '#dfe1e0', '#a6abb4', { dark: '#4f5a78', light: '#ffffff' }), band: '#5b87bd' },
  main: { lane: m('slab', '#e6d1a8', '#bb9f78', { dark: '#66484a', light: '#fff8da' }), deck: m('herring', '#cd9a6e', '#9b6a4c', { dark: '#6b3a34', light: '#ffe0ae', step: 0.13 }), band: '#96613f' },
  avenue: { lane: m('slabBig', '#cfc9c2', '#a19a96', { dark: '#544c58', light: '#fffaf0' }), deck: m('ashlarS', '#bcb0a6', '#8c807b', { dark: '#4b4352', light: '#fff3e2' }), band: '#7f737a' },
  square: { lane: m('slabBig', '#d3cbc0', '#a69c93', { dark: '#544c58', light: '#fffaf0' }), deck: m('ashlarS', '#cdbd9f', '#9e8b74', {}), band: '#7f737a' },
  // the city's six squares, one look each, so you know which crossing you are on by what is underfoot (north row first)
  square0: { lane: m('hexes', '#cfcdc6', '#9c9aa0', COOL), band: '#6f7488' },
  square1: { lane: m('basket', '#dcc7a2', '#b1936f', {}), band: '#a0703f' },
  square2: { lane: m('checkerBig', '#cfd0d2', '#9a9eac', COOL), band: '#4f7192' },
  square3: { lane: m('settsS', '#cdc8ab', '#9a9678', { dark: '#4c5a4a', step: 0.13 }), band: '#5f7f52' },
  square4: { lane: m('herring', '#d9b596', '#a87c62', { dark: '#6b3a34', step: 0.1 }), band: '#6a5a92' },
  square5: { lane: m('ashlarS', '#c4b7b0', '#94858a', { dark: '#40364a', light: '#fff2dc' }), band: '#8a5a3c' },
  plaza: { lane: m('slab', '#e8d3aa', '#bda17a', { dark: '#66484a', light: '#fff8da' }), deck: m('ashlarS', '#dfc698', '#ad9169', { dark: '#66484a', light: '#fff3cf' }), band: '#7a6a72' },
  park: { lane: m('slab', '#ddd0b4', '#b3a286', {}), deck: m('settsS', '#bfae93', '#8f7e69', { step: 0.14 }), band: '#8f7f68' },
  // Harbor Park's streets, one look to a neighbourhood
  campus: { lane: m('herring', '#c98d76', '#94594d', { dark: '#5a2834', light: '#ffd3ac', step: 0.13 }), deck: m('settsS', '#bfae93', '#8f7e69', { step: 0.14 }), band: '#e3d3b4' },
  telecom: { lane: m('hexes', '#c3cddb', '#8fa0ba', { dark: '#46587f', light: '#ffffff' }), deck: m('settsS', '#a9b4c8', '#74819c', COOL), band: '#4f7fb5' },
  power: { lane: m('slabBig', '#b9bdb6', '#878d86', { dark: '#3f4a4a', light: '#f7ffee' }), deck: m('setts', '#8b9390', '#5e6864', COOL), band: '#7fa24b' },
  retail: { lane: m('basket', '#d8a585', '#a87058', { dark: '#6b3038', light: '#ffe6c9', step: 0.12 }), deck: m('herring', '#c98d76', '#94594d', {}), band: '#a4506a' },
  freight: { lane: m('setts', '#b3a89c', '#7d736c', { step: 0.13 }), deck: m('settsS', '#a59a8e', '#766b64', { step: 0.14 }), band: '#c08a3a' },
  works: { lane: m('slabBig', '#d8cbae', '#a99a7d', {}), deck: m('ashlarS', '#d3c39f', '#a08e6c', { step: 0.13 }), band: '#8d7f63' },
  yard: { lane: m('slabBig', '#c3bfba', '#8f8b8c', {}), deck: m('brick', '#a89a92', '#756a68', {}), band: '#6d6668' },
  docks: { lane: m('slabBig', '#c9c4b8', '#96908a', {}), deck: m('slabBig', '#bfbab0', '#89847f', { step: 0.13 }), band: '#6f6c6e' },
  spire: { lane: m('slab', '#cfc8cf', '#9a92a4', { dark: '#4b3f6a' }), deck: m('checkerBig', '#cbc3d0', '#968ca6', { dark: '#4b3f7a', light: '#fff7ff' }), band: '#6b5aa8' },
};
// Paving a place can lay on single tiles (`paving2` in its spec).
const EXTRA = { concrete: m('panels', '#bcbcb8', '#8b8a8a', { dark: '#4d4c58', light: '#ffffff', step: 0.09 }), quaysetts: m('setts', '#9c958f', '#6a6466', { step: 0.14 }) };
for (const k of ['', 0, 1, 2, 3, 4, 5]) DISTRICT['square' + k].deck = DISTRICT['square' + k].lane;                                                // the medallion fills it
const TRIM = m('settsS', '#8f93a6', '#5f637a', { ...COOL, step: 0.15 });
const BED = m('setts', '#a79c93', '#766b68', { step: 0.14 });                       // the tram's bed
const SNOWY = { dark: '#7f93b8', light: '#ffffff' };
const SOFT = {
  summer: { lawn: m('lawn', '#6bab4e', '#4c8a3a', { dark: '#256043', light: '#dcee8a', step: 0.17 }), long: m('lawnLong', '#5a9c48', '#3f7f3c', { dark: '#1f5040', light: '#cfe682', step: 0.18 }), wood: m('duff', '#3f7746', '#2d5e3e', { dark: '#17392f', light: '#a9cc6a', step: 0.17 }), path: m('gravel', '#cdb594', '#a58c70', { dark: '#75594c', light: '#fff3d6', step: 0.15 }), soil: ['#4a322b', '#6a4a38', '#8d6a4c'] },
  spring: { lawn: m('lawn', '#7cbb57', '#579a43', { dark: '#2f7048', light: '#edf7a4', step: 0.17 }), long: m('lawnLong', '#69ad50', '#478b40', { dark: '#256043', light: '#e0f294', step: 0.18 }), wood: m('duff', '#4d8a4b', '#356b41', { dark: '#1d4636', light: '#c4e07c', step: 0.17 }), path: m('gravel', '#d0b898', '#a88f72', { dark: '#75594c', light: '#fff3d6', step: 0.15 }), soil: ['#4a322b', '#6a4a38', '#8d6a4c'] },
  fall: { lawn: m('lawn', '#97a849', '#728239', { dark: '#4f582d', light: '#f8df80', step: 0.18 }), long: m('lawnLong', '#a08f45', '#7c7038', { dark: '#5a4a2c', light: '#f5d987', step: 0.18 }), wood: m('duff', '#8a6a3c', '#6a4f33', { dark: '#3c2b2a', light: '#e8a64c', step: 0.2 }), path: m('gravel', '#c9ad88', '#a08466', { dark: '#6b5046', light: '#ffe9c4', step: 0.15 }), soil: ['#442c28', '#634334', '#866247'] },
  winter: { lawn: m('lawn', '#e4eaf3', '#c9d5e6', { ...SNOWY, step: 0.16 }), long: m('lawnLong', '#dbe3ee', '#bccbdf', { dark: '#5f7a6c', light: '#ffffff', step: 0.17 }), wood: m('duff', '#ccd7e4', '#a9bbce', { dark: '#4d6b68', light: '#ffffff', step: 0.17 }), path: m('gravel', '#cfc9c4', '#a8a2a4', { dark: '#6c6570', light: '#ffffff', step: 0.15 }), soil: ['#5b4b4e', '#8b7f86', '#c3c8d6'] },
};
const WOOD = { summer: ['#b98a5c', '#6d4a3a'], spring: ['#b98a5c', '#6d4a3a'], fall: ['#ab7c52', '#634235'], winter: ['#b3a196', '#6f6368'] };
export const WATER = {
  summer: ['#2b5f9e', '#3474b0', '#3f8abf', '#56a6cf', '#7cc6dc', '#c5ebee'], spring: ['#2d659f', '#377cb3', '#4392c2', '#5bafd0', '#84cddd', '#cff0ee'],
  fall: ['#2f5a8c', '#3a6d9c', '#4681aa', '#5e9bb8', '#86b9c6', '#d0e4df'], winter: ['#4a7ba8', '#588bb6', '#6f9fc4', '#93bed6', '#c3dfea', '#ffffff'],
};
export const CURB = { summer: ramp('#4a4a63', '#c3c2c6', '#ffffff', 0.17), winter: ramp('#4a4a63', '#cfd2dc', '#ffffff', 0.17) };
export const COPING = ramp('#4c4650', '#c9bfae', '#fffaf0', 0.17);
export function materials(season) {
  const wood = m('planksV', WOOD[season][0], WOOD[season][1], { dark: '#4c2f2c', light: '#ffe3b4', step: 0.13 });
  if (season === 'winter') return { DISTRICT: frosted(), EXTRA: frostedExtra(), TRIM, BED, SOFT: SOFT.winter, wood, woodH: { ...wood, pat: 'planksH' } };
  return { DISTRICT, EXTRA, TRIM, BED, SOFT: SOFT[season], wood, woodH: { ...wood, pat: 'planksH' } };
}
export function frost(ramp, k = 0.34) { const R = new Uint32Array(11); for (let i = 0; i < 11; i++) { const c = ramp[i], t = [206 - (5 - i) * 13, 211 - (5 - i) * 12, 226 - (5 - i) * 9]; R[i] = pack(...[0, 8, 16].map((b, n) => Math.max(0, Math.min(255, Math.round(((c >> b) & 255) * (1 - k) + t[n] * k))))); } return R; }
// winter light: every stone a little cooler and paler, so the streets sit in the snow instead of glowing against it
const cool = (M) => { const R = frost(M.ramp); const j = M.joint; return { ...M, ramp: R, joint: pack(...[0, 8, 16].map((b, n) => Math.round(((j >> b) & 255) * 0.7 + [150, 156, 178][n] * 0.3))) }; };
const frosted = () => once('frosted', () => Object.fromEntries(Object.entries(DISTRICT).map(([k, D]) => { const lane = cool(D.lane); return [k, { lane, deck: D.deck === D.lane ? lane : cool(D.deck), band: D.band }]; })));

const frostedExtra = () => once('frostedX', () => Object.fromEntries(Object.entries(EXTRA).map(([k, M]) => [k, cool(M)])));
