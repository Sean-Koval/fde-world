// How far you are in each place, for the World Map. It reads every side area's record, so only the World Map imports it, which
// loads behind the street (core/side-facts.js says why).
import { TOWER, TOP, loadTower } from '../core/tower.js';
import { metCount, SYSTEMS } from '../core/yard.js';
import { clearedCount, PUZZLES } from '../core/docks.js';
import { totalStars, BRIEFS } from '../core/works.js';
import { placeOf } from './places.js';

// { place: [done, of, what] }
export function progressOf(list) {
  loadTower();
  const worked = id => { const l = list.filter(c => placeOf(c) === id); return [l.filter(c => c.verdict).length, l.length, 'companies worked']; };
  return { city: worked('city'), park: worked('park'), spire: [TOWER.top || 0, TOP, 'floors cleared'], yard: [metCount(), SYSTEMS.length, 'systems met'], docks: [clearedCount(), PUZZLES.length, 'ships sailed'], works: [totalStars(), BRIEFS.length * 3, 'stars'] };
}
