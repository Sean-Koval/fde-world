// Side zones off the edges of the city. Each road end leads out; only The Spire (north) is open so far.
// Shared by the city (edge exits, road paint), the zone scene and the World Map sheet.
export const ZONES = [
  { id: 'spire', dir: 'north', name: 'The Spire', short: 'SPIRE', open: true, skill: 'Evals, stats, safety and diagnosis',
    blurb: 'A 12-floor question tower. Clear 3 of 4 questions to climb a floor; every fourth floor is a mixed boss.' },
  { id: 'yard', dir: 'east', name: 'Integration Yard', short: 'YARD', open: false, skill: 'Integrating with a customer\'s systems',
    blurb: 'Wire fictional office suites, ticket desks, warehouses and a client MCP server together, and find each one\'s quirk.' },
  { id: 'docks', dir: 'south', name: 'Decomposition Docks', short: 'DOCKS', open: false, skill: 'Task decomposition and scoping',
    blurb: 'Split one big job into crates and load them in the right order before the ship sails.' },
  { id: 'works', dir: 'west', name: 'Blueprint Works', short: 'WORKS', open: false, skill: 'System design',
    blurb: 'Lay out a system on the drafting table, send traffic through it, and find where it breaks.' },
];
export const zoneByDir = d => ZONES.find(z => z.dir === d) || null;
export const zoneById = id => ZONES.find(z => z.id === id) || null;
