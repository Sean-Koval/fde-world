// What's new and what's done, for the maps: companies that have opened since you last looked, and how far you are in
// each place. Page only (it reads your save); the painted map itself never waits for it.
import { store } from '../core/storage.js';
import { FLOOR } from '../core/progress.js';
import { SET } from '../core/settings.js';
import { TOWER, TOP, loadTower } from '../core/tower.js';
import { metCount, SYSTEMS } from '../core/yard.js';
import { clearedCount, PUZZLES } from '../core/docks.js';
import { totalStars, BRIEFS } from '../core/works.js';
import { placeOf } from './places.js';

const seen = () => { const l = store.get('mapSeen', []); return new Set(Array.isArray(l) ? l : []); };
// Open to you, not worked yet, and you haven't looked at its card. Where you started from is never news.
export function freshIds(list) {
  if (SET.practiceAll) return new Set();
  const s = seen(); return new Set(list.filter(c => c.unlocked && !c.verdict && !c.weekly && !c.open && !c.sample && c.tier > FLOOR && !s.has(c.id)).map(c => c.id));
}
export function lookedAt(id) { const s = seen(); if (id && !s.has(id)) { s.add(id); store.set('mapSeen', [...s]); } }

// { place: [done, of, what] }
export function progressOf(list) {
  loadTower();
  const worked = id => { const l = list.filter(c => placeOf(c) === id); return [l.filter(c => c.verdict).length, l.length, 'companies worked']; };
  return { city: worked('city'), park: worked('park'), spire: [TOWER.top || 0, TOP, 'floors cleared'], yard: [metCount(), SYSTEMS.length, 'systems met'], docks: [clearedCount(), PUZZLES.length, 'ships sailed'], works: [totalStars(), BRIEFS.length * 3, 'stars'] };
}
