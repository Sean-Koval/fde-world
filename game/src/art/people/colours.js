// Skin, hair and cloth ramps for people: [outline, shadow, base, highlight]. Six skin tones and the old hair and
// cloth names keep their numbers and names, because saved looks point at them; new ones are added at the end.
import { PALETTE as P } from '../palette.js';

export const SKIN = [
  ['#8a4f4a', '#e3ab92', '#f6cfb5', '#fde6d4'],
  ['#7d4640', '#d4936f', '#ecb990', '#f7d6b2'],
  ['#6d3d34', '#b97a55', '#d9a073', '#ecc196'],
  ['#5a2f2b', '#9a5e40', '#bf8356', '#d9a274'],
  ['#45221f', '#7a4530', '#9c6240', '#bd8055'],
  ['#2f1719', '#57301f', '#74432c', '#94603c'],
  ['#7a4a3c', '#cf9f78', '#e8c49a', '#f6dfbb'],   // warm light olive
  ['#3a1c1b', '#68392a', '#875237', '#a86f4b'],   // deep brown, red undertone
];
export const HAIR = {
  black: ['#120e16', '#241d2c', '#3a3142', '#5a4f63'],
  darkbrown: ['#1e1214', '#3a2321', '#5a3628', '#7d5237'],
  brown: ['#2a1813', '#5c3829', '#87553a', '#b07a4f'],
  auburn: ['#2e1012', '#6e2a22', '#a3442c', '#cf6b3c'],
  blonde: ['#5c3d1f', '#b8823d', '#e0b660', '#f5dc94'],
  grey: ['#3e3d4c', '#7d7f8e', '#a9abb8', '#d3d4dc'],
  white: ['#5d5d6c', '#b9bac6', '#dfe0e8', '#f7f7fa'],
  plum: ['#2a1530', '#55305e', '#7d4a86', '#a774ab'],
  sand: ['#4a3422', '#94703f', '#bd9558', '#dcbd80'],
  copper: ['#4a1a12', '#9c4320', '#cd6a2f', '#ee9a52'],
  salt: ['#2c2933', '#55525f', '#7c7a88', '#b9bac6'],      // dark hair going grey
  navy: ['#10142a', '#1e2a4f', '#2c4d86', '#5b8bc4'],
  teal: ['#0f2c30', '#164a4f', '#217a78', '#58b5a5'],
  rose: ['#4f1f2e', '#a14a62', '#d9779a', '#f2aebe'],
};
const R = (a, b, c, d) => [P[a], P[b], P[c], P[d]];
export const CLOTH = {
  navy: ['#121a33', '#1e2a4f', '#2f4a7c', '#4b71aa'],
  charcoal: ['#1d1c2a', '#343547', '#4b4e65', '#6c718a'],
  grey: R('s0', 's1', 's2', 's3'),
  black: ['#0f0c16', '#1b1726', '#302b3d', '#4b475c'],
  brown: R('w0', 'w1', 'w2', 'w3'),
  camel: R('w1', 'w2', 'w3', 'w4'),
  burgundy: ['#32101d', '#4f1f2e', '#7f2e38', '#a9474a'],
  red: R('r0', 'r1', 'r2', 'r3'),
  mustard: ['#5c3830', '#b3702c', '#dfa13f', '#f5c85a'],
  forest: ['#122822', '#1f3d33', '#2f6343', '#4b8a4f'],
  green: R('g0', 'g1', 'g2', 'g3'),
  sage: ['#2f4a3a', '#5f8560', '#86ab7c', '#b3cf9f'],
  teal: ['#0f3237', '#175459', '#24817d', '#4bb3a2'],
  mint: R('t0', 't1', 't2', 't3'),
  sky: ['#2c4d86', '#4f93c9', '#83c0e4', '#b6e1f0'],
  royal: R('u0', 'u1', 'u2', 'u3'),
  plum: ['#38224a', '#5b3a6e', '#80528f', '#a97cb4'],
  pink: ['#7f2e38', '#cf7b98', '#eba7ba', '#f8cfd6'],
  cream: ['#8a7466', '#cdbb9f', '#e9dec7', '#f8f2e3'],
  white: ['#6a7089', '#c2c7d6', '#ecedf2', '#fffdf6'],
  denim: ['#1b2747', '#2c4d86', '#4672a8', '#7ba3cd'],
  khaki: ['#6e5c55', '#a89277', '#cbb995', '#e6d9b9'],
  orange: ['#7a3a20', '#c9702f', '#ee9a45', '#fbc274'],
  coral: ['#7f2e38', '#c25a4c', '#e98268', '#f8b09a'],
  lilac: ['#4c3a6b', '#8776ad', '#b3a3d3', '#d9cfee'],
  rust: ['#4a1f18', '#85402a', '#b45f39', '#d98a59'],
  olive: ['#2f3020', '#575a34', '#7d8048', '#a8aa6c'],
  slateblue: ['#262c48', '#444f7a', '#6573a3', '#93a1c8'],
  hivis: ['#5a6a12', '#a9c022', '#dbec3f', '#f6fb9c'],
};
export const SHOES = {
  dark: ['#0f0c16', '#1b1726', '#332d40', '#5a556c'],
  brown: ['#2c1719', '#4d2c27', '#7a4635', '#a96c48'],
  white: ['#5d637c', '#b4bacb', '#eceef3', '#fffdf6'],
  orange: ['#7a3a20', '#c9702f', '#ee9a45', '#fbc274'],
  red: R('r0', 'r1', 'r2', 'r3'),
  tan: ['#5c3830', '#94603c', '#c18a55', '#e2b680'],
  teal: ['#0f3237', '#175459', '#24817d', '#4bb3a2'],
  navy: ['#121a33', '#1e2a4f', '#2f4a7c', '#4b71aa'],
};
export const GOLD = ['#5c3830', '#c08030', '#f0c050', '#fdeaa0'];
export const SILVER = ['#3b3d52', '#8b90a6', '#c9ccd8', '#f6f7fa'];
export const BRONZE = ['#46231c', '#8f4f2c', '#c97f48', '#edb27c'];
export const STEEL = R('ink', 's1', 's3', 's5');
export const INK = ['#0f0c16', '#1b1726', '#2e2738', '#555a72'];
export const pick = (map, k, d) => map[k] || map[d];
