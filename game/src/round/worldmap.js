// The World Map sheet: every place on one painted map. The city in the middle, the Spire north, Blueprint Works west, the
// Integration Yard east, the Decomposition Docks south on the harbour and Harbor Park along the shore to the
// south-east, with the roads that join them, the tram line, and hills, woods and sea between. One press looks at the
// city or Harbor Park up close, where every company has its name. Pick a place or a company and its card says what it
// is, how you stand with it and how to get there; the way is drawn on the map, and "Walk there" sets you off.
// Opened from the map sign by HQ, the M key in a zone, or the game menu (bus 'hud:worldmap').
// The map itself is world/mapview.js (painting world/mapart.js, names world/maplabels.js, routes world/maproute.js).
import './tower.css';
import './worldmap.css';
import { esc } from '../core/text.js';
import { listCompanies, openTier, TIERS } from '../core/progress.js';
import { zoneById } from '../world/zones.js';
import { TOWER, TOP, loadTower } from '../core/tower.js';
import { world } from '../world/state.js';
import { yardLine } from '../core/yard.js';
import { docksLine } from '../core/docks.js';
import { worksLine } from '../core/works.js';
import { placeOf, TRAM_NETWORK, PLACES } from '../world/places.js';
import { DISTRICTS } from '../world/citymap.js';
import { PARK_DISTRICTS } from '../world/parkmap.js';
import { STATE_TEXT } from '../world/minimap-colors.js';
import { REGIONS, regionById, routeText, routeOf, neighbours, exitsOf } from '../world/worldgeo.js';
import { MapView, whereYouAre } from '../world/mapview.js';
import { planRoute, routeLength } from '../world/maproute.js';
import { glyphSvg } from '../world/mapart.js';
import { includesQuery, areaWords } from '../world/destinations.js';

const T = 16;

// ------------------------------------------------------------------ what is in each place
function companiesIn(list, vertical) {
  return list.filter(c => c.vertical === vertical).sort((a, b) => a.tier - b.tier || a.company.localeCompare(b.company));
}
function districtList(list, districts) {
  return `<ul class="wm-list">${districts.map(d => {
    const cos = companiesIn(list, d.vertical);
    return `<li><span class="wm-sw" style="background:${d.color}"></span><b>${esc(d.name)}</b>${cos.length ? `: ${cos.map(c => `<button type="button" class="wm-co" data-id="${esc(c.id)}">${esc(c.company)}</button> <span class="mute">(tier ${c.tier})</span>`).join(', ')}` : ' <span class="mute">(no companies yet)</span>'}</li>`;
  }).join('')}</ul>`;
}
const stopNames = arr => arr.map(s => esc(s.name)).join(', ');
function regionInfo(id, here, list) {
  const r = regionById(id), z = zoneById(id);
  const n = list.filter(c => placeOf(c) === id).length;
  let what = '', blurb = '', tram = '', open = true;
  if (id === 'city') {
    blurb = `${n} client compan${n === 1 ? 'y' : 'ies'} in five districts round the plaza, with your HQ and the fountain in the middle.`;
    what = `${districtList(list, DISTRICTS)}<p class="sm">Also here: HQ on the plaza, the Learning Center on the plaza's north side, and the map sign by HQ.</p>`;
    tram = `A loop round the plaza with four stops: ${stopNames(TRAM_NETWORK.city)}. The Harbor Park line leaves the loop at ${esc(TRAM_NETWORK.city.find(s => s.id === TRAM_NETWORK.junction).name)} and runs south through the Docks.`;
  } else if (id === 'park') {
    blurb = `${n} more client compan${n === 1 ? 'y' : 'ies'} in five districts round a green, on the harbour shore.`;
    what = `${districtList(list, PARK_DISTRICTS)}<p class="sm">Also here: the green inside the tram loop, a pond garden, the boardwalk along the shore, a marina pier and a wind turbine on the point.</p>`;
    tram = `One stop, ${esc(TRAM_NETWORK.park[0].name)}, on the green's south side. The line runs west to the Docks and on to Harbor Junction in the city.`;
  } else {
    open = z ? z.open : true;
    loadTower();
    const line = id === 'spire' ? (TOWER.top >= TOP ? 'All floors cleared.' : TOWER.top ? `Floor ${TOWER.top} of ${TOP} cleared.` : 'No floors cleared yet.')
      : id === 'yard' ? yardLine() : id === 'docks' ? docksLine() : id === 'works' ? worksLine() : '';
    blurb = z ? z.blurb : '';
    what = {
      spire: '<ul class="wm-list"><li><b>The tower</b>: sixty floors, each with a master and their questions; a lift inside goes to any floor you have reached.</li><li><b>The keeper</b>, by the tower door.</li><li>A small park with a pond.</li></ul>',
      yard: '<ul class="wm-list"><li><b>The Switch House</b>: Map the Fields, Night Run and Log Detective, with Juno Okafor at the track diagram.</li><li><b>Dex</b>, an integration engineer, out in the yard.</li><li>Nine wagons on two tracks, one per system; a wagon\'s lamp lights once you have met it.</li></ul>',
      docks: '<ul class="wm-list"><li><b>The Harbour Master\'s office</b>: Load the Ship and First Crate, with Captain Ines Vale.</li><li><b>Marlo</b>, the dock hand, on the quay.</li><li>The ship at the pier, the crane, and the Harbor Park line crossing on the grass above the quay.</li></ul>',
      works: '<ul class="wm-list"><li><b>The Drafting Hall</b>: Draft and Test and Find the Break, with Teo Halden.</li><li><b>The Test Rig</b> and its wind tunnel.</li><li><b>Wren</b>, the chief draftsperson, and four blueprint tables outside.</li></ul>',
    }[id] + `<p class="sm">${esc(line)}</p>`;
    tram = id === 'docks' ? 'The Harbor Park line runs through on its way between the city and Harbor Park. There is no stop here.' : '';
  }
  // the places next door: on foot, and by tram where the tram stops at both ends (it runs through the Docks)
  const nm = o => (o.id === 'city' ? 'the city' : esc(regionById(o.id).name));
  const nb = neighbours(id), walk = nb.filter(o => o.by === 'walk').map(nm), ride = nb.filter(o => o.by === 'tram' && o.id !== 'docks' && id !== 'docks').map(nm);
  const near = [walk.length ? `On foot to ${walk.join(' and ')}` : '', ride.length ? `by tram to ${ride.join(' and ')}` : ''].filter(Boolean);
  return `<div class="wm-head"><span class="wm-dir">${esc(r.dir)}${open ? '' : ' · Coming soon'}</span><h3 class="wm-name">${esc(r.name)}</h3>${here === id ? '<span class="wm-here">You are here</span>' : ''}</div>
    <div class="wm-acts">${here === id ? '' : '<button type="button" class="ui-btn go sm" data-go>Walk there</button>'}${id === 'city' || id === 'park' ? `<button type="button" class="ui-btn sm" data-look="${id}">See the companies</button>` : ''}</div>
    <p class="sm">${esc(blurb)}</p>
    ${z ? `<p class="sm mute">Practises: ${esc(z.skill)}</p>` : ''}
    <div class="wm-sec"><b class="wm-k">What's here</b>${what}</div>
    ${tram ? `<div class="wm-sec"><b class="wm-k">Tram</b><p class="sm">${tram}</p></div>` : ''}
    <div class="wm-sec"><b class="wm-k">Get there</b><p class="sm wm-route">${esc(routeText(here, id))}</p></div>
    <div class="wm-sec"><b class="wm-k">Joins</b><p class="sm">${near.join('; ')}.</p></div>`;
}

// ------------------------------------------------------------------ a company's card
const GOOD = { 'Lean hire': 1, Hire: 2, 'Strong hire': 3 };
export const stars = c => (GOOD[c.verdict] ? `<span class="wm-stars" aria-hidden="true">${Array(GOOD[c.verdict]).fill(glyphSvg('star', '#ffd86a')).join('')}</span>` : '');
function standing(s) {
  const c = s.co; if (!c) return s.id === 'hq' ? 'Home base. Rounds, the map sign and your team.' : 'Lessons and a guided first round.';
  if (!c.unlocked) return `Locked. It opens at tier ${c.tier}; you are at tier ${openTier()}.`;
  const best = c.verdict ? `Best result: ${c.verdict}${c.plays > 1 ? `, over ${c.plays} rounds` : ''}.` : "You haven't worked here yet.";
  return `${c.weekly ? "This week's engagement. " : ''}${best}`;
}
const far = n => (n < 14 ? 'a few steps' : n < 34 ? 'a short walk' : 'right across the map');
// The way there, a step a line: [{ by: 'walk' | 'tram', text }]
function stepsTo(rt, s, here) {
  if (!rt) return [];
  const out = [], hop = rt.hops, to = s ? s.name : regionById(hop[hop.length - 1]).name;
  if (rt.board) {
    for (const [i, id] of hop.slice(1, -1).entries()) if (id === 'city') out.push({ by: 'walk', text: `${WAY_WORDS[`${hop[i]}>city`] || 'Walk back to the city'}.` });
    out.push({ by: 'walk', text: `Walk to the ${rt.board.name} stop.` }, { by: 'tram', text: `Ride the tram to ${rt.alight.name}.` });
    const last = hop[hop.length - 1]; if (last !== rt.alight.place) out.push({ by: 'walk', text: routeText(rt.alight.place, last) }); else if (s) out.push({ by: 'walk', text: `Walk to ${to}.` });
  } else if (hop.length === 1) out.push({ by: 'walk', text: `Walk to ${to}: ${far(routeLength(rt))} from where you stand.` });
  else { out.push({ by: 'walk', text: routeText(here, hop[hop.length - 1]) }); if (s) out.push({ by: 'walk', text: `Then walk to ${to}.` }); }
  return out;
}
const WAY_WORDS = { 'spire>city': 'Take the path south back to the city', 'works>city': 'Take the path east back to the city', 'yard>city': 'Take the path west back to the city', 'docks>city': 'Take the path north back to the city' };
const stepList = st => `<ol class="wm-steps">${st.map(x => `<li class="by-${x.by}">${esc(x.text)}</li>`).join('')}</ol>`;
function companyInfo(s, here, rt) {
  const c = s.co, st = s.state;
  return `<div class="wm-head"><span class="wm-dir">${s.district ? `<i class="wm-sw" style="background:${s.color}"></i>${esc(s.district)} · ` : ''}${esc(regionById(s.place).name)}</span><h3 class="wm-name">${esc(s.name)}</h3><span class="wm-state st-${st}">${st === 'locked' ? glyphSvg('lock', 'currentColor') : ''}${STATE_TEXT[st]}</span>${c ? stars(c) : ''}</div>
    <div class="wm-acts"><button type="button" class="ui-btn go sm" data-go>Walk there</button><button type="button" class="ui-btn sm" data-region="${s.place}">About ${esc(s.place === 'city' ? 'the city' : regionById(s.place).name)}</button></div>
    <p class="sm">${esc(standing(s))}</p>
    ${c ? `<div class="wm-sec"><b class="wm-k">Tier</b><p class="sm"><span class="wm-pips" aria-hidden="true">${[1, 2, 3, 4, 5].map(i => `<i${i <= c.tier ? ' class="on"' : ''}></i>`).join('')}</span> ${c.tier}, ${esc(TIERS[c.tier - 1] || '')}</p></div>` : ''}
    <div class="wm-sec"><b class="wm-k">Get there</b>${stepList(stepsTo(rt, s, here))}</div>`;
}

// ------------------------------------------------------------------ setting off
// Walk to a company ({ id }) or a place ({ region }) from where you are, as far as this map goes; a line says what
// comes next. A road out of the city or a zone is walked right off its end, into the place it leads to.
export function walkThere(sel, list = listCompanies()) {
  const here = whereNow(), city = world.city, hud = world.hud, co = sel.id && list.find(c => c.id === sel.id);
  const to = sel.region || (co ? placeOf(co) : 'city'), name = co ? co.company : sel.id === 'hq' ? 'HQ' : sel.id === 'learn' ? 'the Learning Center' : regionById(to).name, hops = routeOf(here, to);
  if (world.mode === 'city' && city) {
    if (sel.id && to === here) { const ok = city.walkToLot(sel.id); if (ok) hud?.toast(`Walking to ${name}.`); return ok; }
    const next = hops[1]; if (!next) return false;
    const end = (city.edgeEnds || []).find(e => city.zoneOfEnd(e)?.id === next);
    if (end) {
      const [dx, dy] = { north: [0, -1], south: [0, 1], west: [-1, 0], east: [1, 0] }[end.dir];
      city.tapMove(end.x * T - dx * 20, end.y * T - dy * 20);
      if (!city.path) return false;
      city.path.push([end.x * T + dx * 12, end.y * T + dy * 12], [end.x * T + dx * 60, end.y * T + dy * 60]);
      hud?.toast(hops.length > 2 ? `Walking to ${regionById(next).name}, on the way to ${name}.` : `Walking to ${name}.`, 3400); return true;
    }
    // by tram: the nearest stop that rides there
    const p = city.player, d = t => Math.hypot(t.door.x - p.x, t.door.y - p.y), spot = city.tramSpots.filter(t => t.ride || t.through).sort((a, b) => d(a) - d(b))[0]; if (!spot) return false;
    city.tapMove(spot.door.x, spot.door.y + 6); hud?.toast(`Walking to the tram. Ride it to ${PLACES[next].name}${hops.length > 2 || sel.id ? `, then go on to ${name}` : ''}.`, 3800); return 'tram';
  }
  const z = world.zone; if (world.mode !== 'zone' || !z?.player || z.room || z.floor) { hud?.toast(routeText(here, to), 3800); return false; }
  const ex = exitsOf(here).find(e => e.to === hops[1] && e.by === 'walk'); if (!ex) return false;
  const [dx, dy] = { north: [0, -1], south: [0, 1], west: [-1, 0], east: [1, 0] }[ex.edge];
  z.target = { x: ex.x * T - dx * 12, y: ex.y * T + 3 - dy * 12 }; z.stuck = 0;
  const near = setInterval(() => { // at the edge, one more step takes you over it
    if (world.zone !== z || !z.player?.body || (!z.target && Math.hypot(z.player.x - (ex.x * T - dx * 12), z.player.y - (ex.y * T + 3 - dy * 12)) > 14)) { clearInterval(near); return; }
    if (!z.target) { z.target = { x: z.player.x + dx * 40, y: z.player.y + dy * 40 }; clearInterval(near); }
  }, 60);
  hud?.toast(`Walking to ${regionById(hops[1]).name}${hops.length > 2 || sel.id ? `, on the way to ${name}` : ''}.`, 3400); return true;
}
const whereNow = () => (world.mode === 'zone' ? (world.zone?.zoneId || 'spire') : world.city?.place === 'park' ? 'park' : 'city');

// Everything the search finds: { name, detail, aliases, sel: what to pick, at: where to look, in the place's tiles }
function directory(sites, list) {
  const out = sites.map(s => ({ name: s.id === 'hq' ? 'Forward Deployed HQ' : s.name, detail: s.district ? `${s.district}, tier ${s.tier}` : regionById(s.place).name, aliases: `${s.co?.vertical || ''} ${s.id} ${regionById(s.place).name}`, sel: { id: s.id } }));
  for (const r of REGIONS) out.push({ name: r.name, detail: zoneById(r.id)?.skill || 'Companies and a tram', aliases: areaWords[r.id] || '', sel: { region: r.id } });
  for (const place of ['city', 'park']) for (const s of TRAM_NETWORK[place]) { const st = (world.city?.place === place ? world.city.city?.tramStops : null)?.find(t => t.id === s.id); out.push({ name: s.name, detail: `Tram stop, ${regionById(place).name}`, aliases: 'tram station platform', sel: { region: place }, at: st ? { x: st.x, y: st.y } : null }); }
  return out;
}

// ------------------------------------------------------------------ the sheet
const KEY = [['you', 'You'], ['weekly', 'This week', 'flag', '#1b1726'], ['played', 'Worked, best result', 'star', '#ffd86a'], ['open', 'Open'], ['locked', 'Locked', 'lock', '#c9c6d2'], ['tram', 'Tram']];
export const legendHTML = (skip = []) => `<ul class="wm-key" aria-label="Key">${KEY.filter(k => !skip.includes(k[0])).map(([k, t, g, c]) => `<li><i class="k-${k}">${g ? glyphSvg(g, c) : ''}</i>${t}</li>`).join('')}</ul>`;
const VIEWS = [['world', 'Whole map'], ['city', 'The city'], ['park', 'Harbor Park']];
export function worldMapHTML(here) {
  return `<div class="wm-wrap">
      <div class="wm-main">
        <div class="wm-bar"><div class="wm-views ui-seg" role="radiogroup" aria-label="Look at">${VIEWS.map(([v, t]) => `<button type="button" role="radio" data-view="${v}" aria-checked="${v === 'world'}">${t}</button>`).join('')}</div><span class="wm-zoomto"></span>${legendHTML()}</div>
        <div class="wm-map"></div>
      </div>
      <div class="wm-side">
        <div class="wm-search"><input type="search" class="ui-in" aria-label="Find a place on the world map" autocomplete="off" placeholder="Find a company or place">
          <div class="wm-results" aria-live="polite"></div></div>
        <div class="wm-chips" role="group" aria-label="Places">${REGIONS.map(r => `<button type="button" class="wm-chip" data-region="${r.id}" aria-pressed="false">${esc(r.name)}${r.id === here ? ' ·' : ''}</button>`).join('')}</div>
        <div class="wm-info" aria-live="polite" data-region="${here}"></div>
      </div>
    </div>`;
}
let open = null;
function bindMap(C, pane, here) {
  pane.classList.add('wm-pane'); open?.destroy(); open = null;
  let list = []; try { list = listCompanies(); } catch (e) { /* not loaded */ }
  const info = pane.querySelector('.wm-info'), at = () => { const w = whereYouAre(here), r = regionById(here); return [w.x - r.x, w.y - r.y]; };
  let sel = { region: here };
  const live = () => (world.mode === 'city' && world.city?.place === here ? world.city.grid : null);
  const map = open = new MapView(pane.querySelector('.wm-map'), { here, list, title: 'Places on the map', zoomTo: pane.querySelector('.wm-zoomto'), onPick: s => pick(s) });
  world.mapView = map;
  map.onFocus = name => pane.querySelectorAll('.wm-views button').forEach(b => b.setAttribute('aria-checked', String(b.dataset.view === name)));
  const pick = (s) => {
    const site = s.id ? map.sites.find(x => x.id === s.id) : null; if (!site && !regionById(s.region)) return;
    sel = site ? { id: site.id } : { region: s.region };
    let rt = null; const place = site ? site.place : s.region;
    if (site || place !== here) { try { rt = planRoute(map.P, here, at(), { place, lot: site ? map.P[place].lots.find(l => (l.id || l.kind) === site.id) : null }, live()); } catch (e) { console.warn('[worldmap] route', e); } }
    info.dataset.region = place; if (site) info.dataset.id = site.id; else delete info.dataset.id;
    info.innerHTML = site ? companyInfo(site, here, rt) : regionInfo(s.region, here, list); info.scrollTop = 0; pane.querySelector('.wm-side').scrollTop = 0;
    pane.querySelectorAll('.wm-chip').forEach(b => { const on = !site && b.dataset.region === place; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    map.sel = site ? site.id : 'r:' + place; map.route = rt; map.spot = null; map.draw();
  };
  // Find: companies by name, district or line of work; places by what and who is there; tram stops
  const input = pane.querySelector('.wm-search input'), results = pane.querySelector('.wm-results'), dir = directory(map.sites, list);
  const take = item => {
    pick(item.sel); input.value = item.name; results.replaceChildren();
    const lot = item.sel.id && map.sites.find(x => x.id === item.sel.id), r = regionById(lot ? lot.place : item.sel.region);
    if (item.at) map.pointAt([r.x + item.at.x, r.y + item.at.y]);
    if (item.at) map.lookAt(r.x + item.at.x, r.y + item.at.y, Math.max(map.cam.s, map.fit(map.boxOf(r.id)).s * 1.15)); else if (lot) map.lookAt(...map.middleOf(lot), Math.max(map.cam.s, map.fit(map.boxOf(r.id)).s * 1.15)); else map.focus(r.id);
    (info.querySelector('[data-go]') || input).focus({ preventScroll: true });
  };
  input.addEventListener('input', () => {
    results.replaceChildren(); if (!input.value.trim()) return;
    const hits = dir.filter(i => includesQuery(i, input.value)).slice(0, 8);
    if (!hits.length) { results.textContent = 'No matches. Try a district or a tram stop.'; return; }
    for (const i of hits) { const b = document.createElement('button'); b.type = 'button'; b.className = 'ui-row'; b.innerHTML = `<span>${esc(i.name)}</span><em>${esc(i.detail)}</em>`; b.addEventListener('click', e => { e.stopPropagation(); take(i); }); results.append(b); }
  });
  input.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== 'ArrowDown') return; e.preventDefault(); e.stopPropagation();
    const first = results.querySelector('button'); if (e.key === 'Enter') first?.click(); else first?.focus();
  });
  // looking at a place up close turns the card to it, unless the card is already on something there
  const look = v => { if (v !== 'world' && info.dataset.region !== v) pick({ region: v }); map.focus(v); }, radios = [...pane.querySelectorAll('.wm-views button')];
  pane.querySelector('.wm-views').addEventListener('keydown', e => { // arrows move between the three views
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key], i = radios.indexOf(document.activeElement); if (!step || i < 0) return;
    e.preventDefault(); e.stopPropagation(); const b = radios[(i + step + radios.length) % radios.length]; b.focus(); look(b.dataset.view);
  });
  pick(sel);
  pane.querySelectorAll('.wm-views button').forEach(b => b.addEventListener('click', () => look(b.dataset.view)));
  pane.querySelector('.wm-side').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if ('go' in b.dataset) { const s = sel; C.closeSheet(); walkThere(s, list); return; }
    if (b.dataset.look) { look(b.dataset.look); return; }
    if (b.dataset.id) pick({ id: b.dataset.id }); else if (b.dataset.region) pick({ region: b.dataset.region });
    if (b.closest('.wm-info')) info.querySelector('button')?.focus({ preventScroll: true });
  });
  // the game listens for Enter and Space too (talk, open): a key used on the map stops here
  pane.querySelector('.wm-wrap').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') e.stopPropagation(); });
}

export function openWorldMap(C) {
  const here = whereNow();
  C.openSheet('worldmap', 'World map', worldMapHTML(here), pane => bindMap(C, pane, here));
}
