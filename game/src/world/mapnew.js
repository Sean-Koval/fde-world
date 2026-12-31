// What's new, for the maps: companies that have opened since you last looked (how far you are in each place is
// mapprogress.js). Page only (it reads your save); the painted map itself never waits for it.
import { store } from '../core/storage.js';
import { FLOOR } from '../core/progress.js';
import { SET } from '../core/settings.js';

const seen = () => { const l = store.get('mapSeen', []); return new Set(Array.isArray(l) ? l : []); };
// Open to you, not worked yet, and you haven't looked at its card. Where you started from is never news.
export function freshIds(list) {
  if (SET.practiceAll) return new Set();
  const s = seen(); return new Set(list.filter(c => c.unlocked && !c.verdict && !c.weekly && !c.open && !c.sample && c.tier > FLOOR && !s.has(c.id)).map(c => c.id));
}
export function lookedAt(id) { const s = seen(); if (id && !s.has(id)) { s.add(id); store.set('mapSeen', [...s]); } }
