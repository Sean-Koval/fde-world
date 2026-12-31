// Side zones off the edges of the city. Each road end leads out; The Spire (north), the Integration Yard (east)
// and the Decomposition Docks (south) are open so far.
// Shared by the city (edge exits, road paint), the zone scene and the World Map sheet.
export const ZONES = [
  { id: 'spire', dir: 'north', name: 'The Spire', short: 'SPIRE', open: true, skill: 'Evals, safety, scoping and system design',
    blurb: 'A 60-floor question tower that gets harder as you climb: scoping, decomposition and system design above floor 12. Every fourth floor is a live system that has just changed: find out why.' },
  { id: 'yard', dir: 'east', name: 'Integration Yard', short: 'YARD', open: true, skill: 'Integrating with a customer\'s systems',
    blurb: 'Wire fictional office suites, ticket desks, warehouses and a client MCP server together, and find each one\'s quirk.' },
  { id: 'docks', dir: 'south', name: 'Decomposition Docks', short: 'DOCKS', open: true, skill: 'Task decomposition and scoping',
    blurb: 'Split one big job into crates and load them in the right order before the ship sails.' },
  { id: 'works', dir: 'west', name: 'Blueprint Works', short: 'WORKS', open: true, skill: 'System design',
    blurb: 'Lay out a system on the drafting table, send traffic through it, and find where it breaks.' },
];
export const zoneByDir = d => ZONES.find(z => z.dir === d) || null;
export const zoneById = id => ZONES.find(z => z.id === id) || null;
if (typeof window !== 'undefined') window.__zones = ZONES; // test hook: which edges are open
