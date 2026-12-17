// STUB (lead). Round owner replaces the internals but keeps this API. See docs/ARCHITECTURE.md.
import index from '../data/index.json';
const listeners = new Set();
let store = {};
try { store = JSON.parse(localStorage.getItem('fdeg2.progress') || '{}'); } catch (e) { store = {}; }
export function listCompanies() {
  const tier = store.tier || 2;
  return index.scenarios.map(s => ({
    id: s.id, company: s.company, title: s.title, vertical: s.vertical, tier: s.tier,
    unlocked: s.tier <= tier || s.sample, verdict: (store.verdicts || {})[s.id] || null,
    weekly: s.id === (store.weekly || index.play_first), sample: s.sample,
  }));
}
export function onProgress(fn) { listeners.add(fn); return () => listeners.delete(fn); }
export function _notify() { for (const fn of listeners) fn(listCompanies()); }
