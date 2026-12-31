import data from '../data/scenarios.json';
import floors from '../data/floors.json';
export const SCENARIOS = data.scenarios;
// What you can learn by looking round each company (core/floor.js). Empty on the public page: the server sends it.
for (const s of SCENARIOS) if (floors[s.id] && !s.floor) s.floor = floors[s.id];
export const BY = Object.fromEntries(SCENARIOS.map(s => [s.id, s]));
export const getScenario = id => BY[id] || null;
