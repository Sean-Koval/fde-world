// Player settings. Emitted on the bus as `settings` (full object) whenever they change.
import { store } from './storage.js';
const prefersReduced = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
export const DEFAULTS = { look: 'pixel', mode: 'claude', sound: true, reducedMotion: false, fast: false, testing: false, curveT2: true, practiceAll: false, hints: 'easy', season: 'auto', weather: 'auto', ranked: true };
export const SET = Object.assign({}, DEFAULTS, { reducedMotion: prefersReduced() }, store.get('settings', {}));
const fns = new Set();
export function saveSettings() { store.set('settings', SET); for (const f of fns) { try { f(SET); } catch (e) { console.error(e); } } }
export function setSetting(k, v) { SET[k] = v; saveSettings(); }
export function onSettings(f) { fns.add(f); return () => fns.delete(f); }
export function reloadSettings() { Object.assign(SET, DEFAULTS, { reducedMotion: prefersReduced() }, store.get('settings', {})); }
// Animations are skipped in reduced motion and fast mode.
export const calmMotion = () => !!(SET.reducedMotion || SET.fast);
