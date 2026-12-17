import data from '../data/scenarios.json';
export const SCENARIOS = data.scenarios;
export const BY = Object.fromEntries(SCENARIOS.map(s => [s.id, s]));
export const getScenario = id => BY[id] || null;
