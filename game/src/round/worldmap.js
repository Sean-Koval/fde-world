// The World Map sheet: the city in the middle, the side zones past the ends of its roads, and Harbor Park south-east
// (by tram from the city, or on foot east from the Docks).
// Opened from the map sign by HQ, the M key in a zone, or the game menu (bus 'hud:worldmap').
import './tower.css';
import { esc } from '../core/text.js';
import { listCompanies } from '../core/progress.js';
import { ZONES } from '../world/zones.js';
import { TOWER, TOP, loadTower } from '../core/tower.js';
import { world } from '../world/state.js';
import { yardLine } from '../core/yard.js';
import { docksLine } from '../core/docks.js';
import { worksLine } from '../core/works.js';
import { placeOf, tramNetworkText } from '../world/places.js';

const SLOT = { north: 1, west: 3, east: 5, south: 7 };
const DIR = { north: 'North', south: 'South', east: 'East', west: 'West' };

export function worldMapHTML(here) {
  loadTower();
  const cells = Array(9).fill(null);
  let n = 0, np = 0; try { const all = listCompanies(); np = all.filter(c => placeOf(c) === 'park').length; n = all.length - np; } catch (e) { /* not loaded */ }
  cells[4] = `<div class="wm-cell city"><span class="wm-dir">Centre</span><b>The city</b><span class="sm">${n} client companies, HQ and the Learning Center.</span>${here === 'city' ? '<span class="wm-here">You are here</span>' : ''}</div>`;
  cells[8] = `<div class="wm-cell open park"><span class="wm-dir">South-east · Open</span><b>Harbor Park</b><span class="sm">${np} more client companies in five districts round a green: Retail Row, the Freight Yard, Power &amp; Grid, Telecom Hill and Campus Commons.</span><span class="mute sm">Get there: the tram from any city stop, or walk east from the Docks.</span>${here === 'park' ? '<span class="wm-here">You are here</span>' : ''}</div>`;
  for (const z of ZONES) {
    const extra = z.id === 'spire' ? ` ${TOWER.top >= TOP ? 'All floors cleared.' : TOWER.top ? `Floor ${TOWER.top} of ${TOP} cleared.` : ''}` : z.id === 'yard' ? ` ${yardLine()}` : z.id === 'docks' ? ` ${docksLine()} The Harbor Park tram line crosses it, from the city to Harbor Park.` : z.id === 'works' ? ` ${worksLine()}` : '';
    cells[SLOT[z.dir]] = `<div class="wm-cell ${z.open ? 'open' : 'soon'}"><span class="wm-dir">${DIR[z.dir]} · ${z.open ? 'Open' : 'Coming soon'}</span><b>${esc(z.name)}</b><span class="sm">${esc(z.blurb)}${esc(extra)}</span><span class="mute sm">Practises: ${esc(z.skill)}</span>${here === z.id ? '<span class="wm-here">You are here</span>' : ''}</div>`;
  }
  const open = ZONES.filter(z => z.open).map(z => `${z.dir} to the ${z.name.replace(/^The /, '')}`), soon = ZONES.some(z => !z.open);
  const list = open.length > 1 ? `${open.slice(0, -1).join(', ')} and ${open[open.length - 1]}` : open[0] || '';
  return `<p class="sm">Walk off the end of any road to leave the city. Head ${esc(list)}${soon ? '; the other zones are still being built' : ''}. Harbor Park is a tram ride from any city stop, or a walk east along the Docks' quay.</p>
    <p class="sm wm-tram"><b>Tram</b> · ${esc(tramNetworkText())}</p>
    <div class="wm-grid">${cells.map(c => c || '<div class="wm-cell empty"></div>').join('')}</div>`;
}

export function openWorldMap(C) {
  const here = world.mode === 'zone' ? (world.zone?.zoneId || 'spire') : world.city?.place === 'park' ? 'park' : 'city';
  C.openSheet('worldmap', 'World map', worldMapHTML(here));
}
