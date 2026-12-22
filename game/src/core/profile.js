// The player's profile (no UI): a chosen name and a character built from paper-doll parts. Kept in this browser under
// fdeg2.profile; the team board copies it to the player's own row. Characters are original: they are drawn by
// game/src/art/people.js from these parts, never from another game's sprites.
import { store } from './storage.js';

export const PARTS = {
  skin: [0, 1, 2, 3, 4, 5, 6, 7],
  hair: ['crop', 'sidepart', 'bob', 'long', 'curly', 'bun', 'ponytail', 'buzz', 'afro', 'wavy', 'braids', 'bald',
    'slick', 'quiff', 'spiky', 'pixie', 'shag', 'curlylong', 'afropuff', 'twists', 'locs', 'braidbun', 'lowbun', 'highpony', 'halfup'],
  hairColor: ['black', 'darkbrown', 'brown', 'auburn', 'blonde', 'grey', 'white', 'plum', 'sand', 'copper', 'salt', 'navy', 'teal', 'rose'],
  outfit: ['blazer', 'suit', 'sweater', 'cardigan', 'buttondown', 'hoodie', 'vest', 'dress', 'coat', 'scrubs',
    'turtleneck', 'tee', 'polo', 'blouse', 'overshirt', 'parka'],
  top: ['teal', 'navy', 'charcoal', 'grey', 'black', 'brown', 'camel', 'burgundy', 'red', 'coral', 'orange', 'mustard', 'forest',
    'green', 'sage', 'mint', 'sky', 'royal', 'plum', 'pink', 'cream', 'white', 'khaki', 'lilac', 'rust', 'olive', 'slateblue'],
  bottom: ['denim', 'charcoal', 'navy', 'khaki', 'grey', 'black', 'brown', 'camel', 'forest', 'burgundy', 'plum'],
  shoes: ['orange', 'dark', 'brown', 'white', 'red', 'tan', 'teal', 'navy'],
  build: ['mid', 'slim', 'broad', 'soft', 'heavy'],
  face: ['oval', 'round', 'square', 'long', 'heart', 'strong'],
  frames: ['dark', 'tortoise', 'gold', 'red', 'blue', 'silver', 'round', 'half', 'clear'],
};
export const ACCS = ['glasses', 'lanyard', 'earrings', 'beard', 'headscarf', 'turban'];
export const PART_LABELS = { skin: 'Skin tone', hair: 'Hair', hairColor: 'Hair colour', outfit: 'Outfit', top: 'Top colour', bottom: 'Trousers', shoes: 'Shoes', build: 'Build', face: 'Face', frames: 'Glasses' };
export const ACC_LABELS = { glasses: 'Glasses', lanyard: 'Lanyard', earrings: 'Earrings', beard: 'Beard', headscarf: 'Headscarf', turban: 'Turban' };

// The player's default look (same as PLAYER_SPEC in people.js).
export const DEFAULT_LOOK = Object.freeze({ skin: 2, hair: 'sidepart', hairColor: 'darkbrown', outfit: 'blazer', top: 'teal', bottom: 'denim', shoes: 'orange', build: 'mid', face: 'oval', frames: 'dark', acc: ['lanyard'] });

const clean1 = (k, v, d) => (PARTS[k].includes(v) ? v : d);
export function cleanLook(l) {
  const o = l && typeof l === 'object' ? l : {};
  const out = {};
  for (const k of Object.keys(PARTS)) out[k] = clean1(k, k === 'skin' ? Number(o[k]) : o[k], DEFAULT_LOOK[k]);
  out.acc = Array.isArray(o.acc) ? [...new Set(o.acc.filter(a => ACCS.includes(a)))] : DEFAULT_LOOK.acc.slice();
  if (out.acc.includes('headscarf') && (out.acc.includes('beard') || out.acc.includes('turban'))) out.acc = out.acc.filter(a => a !== 'headscarf');
  return out;
}
// A chosen name: 1-24 visible characters, no control characters, inner spaces collapsed.
export function cleanName(s) {
  return String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24);
}

export const PROFILE = { p: load() };
function load() {
  const v = store.get('profile', null);
  if (!v || typeof v !== 'object') return null;
  const name = cleanName(v.name);
  if (!name) return null;
  return { v: 1, name, look: cleanLook(v.look), board: v.board !== false, at: Number.isFinite(+v.at) ? +v.at : Date.now() };
}
export const hasProfile = () => !!PROFILE.p;
export function reloadProfile() { PROFILE.p = load(); return PROFILE.p; }

const fns = new Set();
export function onProfile(f) { fns.add(f); return () => fns.delete(f); }
function notify() { for (const f of fns) { try { f(PROFILE.p); } catch (e) { console.error(e); } } }

// Save the profile. Returns {ok, error?, profile?}.
export function saveProfile({ name, look, board } = {}) {
  const n = cleanName(name);
  if (!n) return { ok: false, error: 'Give your FDE a name.' };
  PROFILE.p = { v: 1, name: n, look: cleanLook(look), board: board !== false, at: (PROFILE.p && PROFILE.p.at) || Date.now() };
  store.set('profile', PROFILE.p);
  notify();
  return { ok: true, profile: PROFILE.p };
}
export function clearProfile() { PROFILE.p = null; store.del('profile'); notify(); }

// The paper-doll spec for a look, on top of the base PLAYER_SPEC.
export function specOf(base, look) {
  const l = cleanLook(look);
  return Object.assign({}, base || {}, l, { id: 'player', player: true, exec: false, glasses: l.frames, tie: l.outfit === 'suit' || l.outfit === 'vest',
    inner: l.outfit === 'coat' ? 'sky' : (base && base.inner) || 'white', accent: (base && base.accent) || 'orange' });
}
export const playerSpec = base => (PROFILE.p ? specOf(base, PROFILE.p.look) : base);
// Short stable key for a look, for texture names and caches.
export function lookKey(look) {
  const s = JSON.stringify(cleanLook(look)); let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h.toString(36);
}
export function randomLook(r = Math.random) {
  const p = a => a[Math.floor(r() * a.length) % a.length];
  const look = {}; for (const k of Object.keys(PARTS)) look[k] = p(PARTS[k]);
  look.acc = ACCS.filter(() => r() < 0.25);
  return cleanLook(look);
}
