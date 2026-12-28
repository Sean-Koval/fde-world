// Going somewhere, all the way: pick a place, a company or a tram stop on a map once, and you walk to the tram, ride it
// and walk on to the door without pressing anything else. A line at the top says where you're heading and which leg
// you're on; Skip ahead puts you there now. Any walking key, or a click somewhere else, takes the wheel back.
//   startJourney({ id } | { region } | { stop, region }) -> true, 'tram' or false (it said why)
import { bus } from '../bus.js';
import { listCompanies } from '../core/progress.js';
import { world } from './state.js';
import { PLACES, placeOf, TRAM_NETWORK } from './places.js';
import { regionById, routeOf, routeText, exitsOf } from './worldgeo.js';
import { zoneById } from './zones.js';
import { icon, glyph } from '../ui/ui.js';
import './journey.css';

const T = 16, DIR = { north: [0, -1], south: [0, 1], west: [-1, 0], east: [1, 0] };
const MOVE = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd', 'W', 'A', 'S', 'D']);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const whereNow = () => (world.mode === 'zone' ? (world.zone?.zoneId || 'spire') : world.city?.place === 'park' ? 'park' : 'city');
const stopName = id => [...TRAM_NETWORK.city, ...TRAM_NETWORK.park].find(s => s.id === id)?.name;

let J = null, bar = null;
export const journey = () => J;

// Where a pick leads: { place, name }
export function goalOf(sel, list = listCompanies()) {
  const co = sel.id && list.find(c => c.id === sel.id), place = sel.region || (co ? placeOf(co) : 'city');
  return { place, name: sel.stop ? `the ${stopName(sel.stop)} stop` : co ? co.company : sel.id === 'hq' ? 'HQ' : sel.id === 'learn' ? 'the Learning Center' : place === 'city' ? 'the city' : regionById(place).name };
}
const isTyping = t => !!t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable);
const byTram = (a, b) => (a === 'city' && b === 'park') || (a === 'park' && b === 'city');

export function startJourney(sel, list) {
  stopJourney();
  const here = whereNow(), g = goalOf(sel, list), hops = routeOf(here, g.place); if (!hops) return false;
  if (world.mode === 'zone' && (!world.zone?.player || world.zone.room || world.zone.floor)) { world.hud?.toast(`Step outside first. ${routeText(here, g.place)}`, 3800); return false; }
  if (world.mode !== 'zone' && world.mode !== 'city') return false;
  J = world.journey = { sel, ...g, hops, here, tries: 0, busy: false };
  J.timer = setInterval(tick, 90);
  window.addEventListener('keydown', onKey, true);
  if (!leg()) { stopJourney(); return false; }
  draw();
  return J.kind === 'tram' ? 'tram' : true;
}
export function stopJourney() {
  if (!J) return;
  clearInterval(J.timer); window.removeEventListener('keydown', onKey, true);
  J = world.journey = null; draw();
}
const onKey = e => { if (MOVE.has(e.key) && !isTyping(e.target) && !world.paused && !document.body.classList.contains('rd-sheet-open')) stopJourney(); };

// The next leg, from the place you stand in. false: there is no way.
function leg() {
  const { sel, here, hops } = J, city = world.city, next = hops[hops.indexOf(here) + 1];
  J.kind = null; J.end = null;
  if (world.mode === 'zone') {
    const z = world.zone, ex = next && exitsOf(here).find(e => e.to === next && e.by === 'walk'); if (!ex) return false;
    const [dx, dy] = DIR[ex.edge];
    J.kind = 'exit'; J.out = [ex.x * T - dx * 12, ex.y * T + 3 - dy * 12, dx, dy];
    J.end = z.target = { x: J.out[0], y: J.out[1] }; z.stuck = 0; return true;
  }
  if (!next) {
    if (sel.stop) { const s = city.tramSpots.find(t => t.stop.id === sel.stop); if (!s) return false; J.kind = 'goal'; city.tapMove(s.stand.x, s.stand.y); return walking(s.stand); }
    if (!sel.id) return false;
    const lot = city.lots.find(l => l.id === sel.id || l.kind === sel.id); if (!lot) return false;
    J.kind = 'goal'; const ok = city.walkToLot(lot.id || sel.id) === true || (lot.kind === 'learn' && (city.tapMove(lot.stand.x, lot.stand.y, lot), !!city.path)); return ok && walking(lot.stand, true);
  }
  const edge = (city.edgeEnds || []).find(e => city.zoneOfEnd(e)?.id === next);
  if (edge) { // a road is walked right off its end, into the place it leads to
    const [dx, dy] = DIR[edge.dir]; J.kind = 'edge';
    city.tapMove(edge.x * T - dx * 20, edge.y * T - dy * 20); if (!city.path) return false;
    city.path.push([edge.x * T + dx * 12, edge.y * T + dy * 12], [edge.x * T + dx * 60, edge.y * T + dy * 60]);
    return walking(null);
  }
  const p = city.player, d = t => Math.hypot(t.door.x - p.x, t.door.y - p.y), spot = city.tramSpots.filter(t => t.ride || t.through).sort((a, b) => d(a) - d(b))[0]; if (!spot) return false;
  J.kind = 'tram'; J.spot = spot;
  if (onPlatform(spot)) { J.end = J.at = null; return true; }
  city.tapMove(spot.door.x, spot.door.y + 6); return walking({ x: spot.door.x, y: spot.door.y + 6 });
}
// note what the walk is heading for, so a click elsewhere shows; already: standing there counts as being there
function walking(at, already = false) { const path = world.city.path; J.end = path ? path[path.length - 1] : null; J.at = at; return !!path || already || (at && near(at)); }
const near = (at, r = 28) => { const p = world.city.player; return Math.hypot(p.x - at.x, p.y - at.y) < r; };
const onPlatform = s => { const p = world.city.player, x = Math.floor(p.x / T), y = Math.floor((p.y - 3) / T); return x >= s.rect.x0 && x <= s.rect.x1 && y >= s.rect.y0 && y <= s.rect.y1; };

function tick() {
  if (!J || J.busy || world.mode === 'transition') return;
  if (world.mode !== 'city' && world.mode !== 'zone') { stopJourney(); return; } // a door was opened on the way
  const here = whereNow(), city = world.city;
  if (here !== J.here) { // over an edge or off the tram: on with the next leg, or there already
    if (world.mode === 'city' && city.state !== 'city') return;
    J.here = here; J.from = null;
    if (!J.hops.includes(here)) { stopJourney(); return; }
    if (here === J.place && !J.sel.id && !J.sel.stop) { stopJourney(); return; }
    if (!leg()) { stopJourney(); return; }
    draw(); return;
  }
  if (world.paused || document.body.classList.contains('rd-sheet-open')) return;
  if (world.mode === 'zone') {
    const z = world.zone, p = z?.player; if (!p?.body || z.leaving) return;
    if (z.target && z.target !== J.end) { stopJourney(); return; }
    if (z.target) return;
    const [x, y, dx, dy] = J.out;
    if (Math.hypot(p.x - x, p.y - y) < 16) { J.end = z.target = { x: p.x + dx * 40, y: p.y + dy * 40 }; return; } // one more step takes you over the edge
    again(p); return;
  }
  if (city.state !== 'city') return;
  if (city.path) { if (city.path[city.path.length - 1] !== J.end) stopJourney(); return; }
  if (J.kind === 'tram' && onPlatform(J.spot)) { J.busy = true; Promise.resolve(city.rideTram(J.spot)).finally(() => { if (J) J.busy = false; }); return; }
  if (J.kind === 'goal' && J.at && near(J.at)) { stopJourney(); return; }
  again(city.player); // someone stood in the way
}
// The walk stopped short: set off again, as long as you're getting somewhere.
function again(p) {
  if (!J.from || Math.hypot(p.x - J.from[0], p.y - J.from[1]) > 20) { J.from = [p.x, p.y]; J.tries = 0; }
  if (J.tries++ > 5 || !leg()) stopJourney();
}

// There now, by the same ways in and out, without the walk.
export async function skipAhead() {
  if (!J || J.busy) return;
  const j = J, { sel, place } = j; j.busy = true; draw();
  const waitCity = async () => { for (let i = 0; i < 120 && !(world.mode === 'city' && world.city.state === 'city' && !world.hud?.irisClosed); i++) await new Promise(r => setTimeout(r, 50)); };
  try {
    if (world.mode === 'zone') { world.zone.leave({ to: 'city' }); await waitCity(); }
    if (J !== j || world.mode !== 'city') return;
    const zone = place !== 'city' && place !== 'park' ? zoneById(place) : null, town = zone ? 'city' : place, hud = world.hud;
    await hud?.iris('close');
    if (world.city.place !== town) await world.city.switchPlace(town, sel.id === 'hq' ? { hq: true } : zone ? { zone: zone.id } : sel.id && sel.id !== 'learn' ? { door: sel.id } : { tram: true, quick: true });
    const city = world.city, p = city.player;
    if (zone) { const at = city.zoneLanding(zone); p.body.reset(at.x, at.y); stopJourney(); city.state = 'city'; world.mode = 'city'; city.enterZone(zone, zone.dir); return; }
    const spot = sel.stop && city.tramSpots.find(t => t.stop.id === sel.stop), lot = sel.id && city.lots.find(l => l.id === sel.id || l.kind === sel.id);
    const at = spot ? city.platformSpot(spot) : lot ? { x: lot.stand.x, y: lot.stand.y + 4 } : null;
    city.cancelPath(); if (at) { p.body.reset(at.x, at.y); city.facing = 'down'; p.play(`${city.pkey}_idle_down`, true); city.cameras.main.centerOn(p.x, p.y); }
    city.state = 'city'; world.mode = 'city';
    if (hud?.irisClosed) await hud.iris('open');
  } finally { if (J === j) stopJourney(); }
}

// ------------------------------------------------------------------ the line at the top
const LEG = { walk: ['walk', 'Walk'], tram: ['tram', 'Tram'] };
// The legs of the whole trip, for the line and the map's card: ['walk', 'tram', 'walk'], and which one you're on.
export function legsOf(hops, more) {
  const out = []; let at = 0;
  hops.forEach((h, i) => { at = i; if (i + 1 < hops.length) { if (byTram(h, hops[i + 1])) { if (out[out.length - 1]?.by !== 'walk') out.push({ by: 'walk', from: i }); out.push({ by: 'tram', from: i }); } else if (out[out.length - 1]?.by !== 'walk') out.push({ by: 'walk', from: i }); } });
  if (more && out[out.length - 1]?.by !== 'walk') out.push({ by: 'walk', from: at });
  return out;
}
function draw() {
  if (!J) { bar?.remove(); bar = null; return; }
  const root = world.hud?.root; if (!root) return;
  if (!bar) {
    bar = document.createElement('div'); bar.className = 'way hud-hit city-only'; bar.setAttribute('role', 'status');
    bar.addEventListener('pointerdown', e => e.stopPropagation());
    bar.addEventListener('click', e => { e.stopPropagation(); const a = e.target.closest('[data-way]')?.dataset.way; if (!a) return; document.activeElement?.blur?.(); if (a === 'skip') skipAhead(); else { world.city?.cancelPath?.(); if (world.mode === 'zone' && world.zone) world.zone.target = null; stopJourney(); } });
    root.append(bar);
  }
  const legs = legsOf(J.hops, J.sel.id || J.sel.stop), i = J.hops.indexOf(J.here), now = legs.findLastIndex(l => l.from <= i && (l.by === 'walk' || J.kind !== 'tram'));
  bar.innerHTML = `<div class="way-t"><span>${legs.length ? 'On the way to' : 'Walking to'}</span><b>${esc(J.name)}</b></div>${legs.length > 1 ? `<ol class="way-l">${legs.map((l, k) => `<li class="${k < now ? 'done' : k === now ? 'now' : ''}">${icon(LEG[l.by][0]) || glyph(LEG[l.by][0])}<span>${LEG[l.by][1]}</span></li>`).join('')}</ol>` : ''}
    <button type="button" class="ui-btn sm go" data-way="skip"${J.busy ? ' disabled' : ''}>Skip ahead</button><button type="button" class="ui-btn sm sq" data-way="stop" aria-label="Stop here" data-tip="Stop here">${glyph('close')}</button>`;
}
bus.on('hud:reset', () => stopJourney());
