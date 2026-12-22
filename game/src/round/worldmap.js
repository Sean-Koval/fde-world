// The World Map sheet: every place on one map. The city in the middle, the Spire north, Blueprint Works west, the
// Integration Yard east, the Decomposition Docks south on the harbour and Harbor Park along the shore to the
// south-east, with the roads that join them, the tram line from the city through the Docks to the park, and woods
// and sea between. Each place is painted from the same tiles you walk on (the city and park layouts, the zones' own
// tile functions), its edge is a rounded wobbly outline, and clicking or tapping a place (or its button under the
// map) shows what is there and how to get there from where you are.
// Opened from the map sign by HQ, the M key in a zone, or the game menu (bus 'hud:worldmap').
// The geography (places, outlines, roads, tram, routes) is world/worldgeo.js.
import './tower.css';
import './worldmap.css';
import { esc } from '../core/text.js';
import { listCompanies } from '../core/progress.js';
import { zoneById } from '../world/zones.js';
import { TOWER, TOP, loadTower } from '../core/tower.js';
import { world } from '../world/state.js';
import { glyph } from '../ui/ui.js';
import { destinations, includesQuery, navigate } from '../world/destinations.js';
import { yardLine } from '../core/yard.js';
import { docksLine } from '../core/docks.js';
import { worksLine } from '../core/works.js';
import { placeOf, TRAM_NETWORK } from '../world/places.js';
import { buildCity, DISTRICTS, BUILDING_META } from '../world/citymap.js';
import { buildPark, PARK_DISTRICTS } from '../world/parkmap.js';
import { docksRails } from '../world/docksline.js';
import { minimapColour, minimapFleck } from '../world/minimap-colors.js';
import { currentSeason } from '../world/seasons.js';
import { hash2 } from '../world/util.js';
import { zoneTile, zoneProps } from '../scenes/Zone.js';
import { yardTile, yardProps } from '../scenes/zone-yard.js';
import { worksTile, worksProps } from '../scenes/zone-works.js';
import { docksTile, docksProps } from '../scenes/zone-docks.js';
import { REGIONS, WORLD, ZW, LANDMARKS, regionById, outlineOf, regionAt, inBox, inPoly, coastRow, LINKS, linkPoints, smoothPath, routeText, neighbours } from '../world/worldgeo.js';

const S = 4; // canvas pixels per tile
const T = 16;
const LABEL = { city: ['The city'], spire: ['The Spire'], works: ['Blueprint', 'Works'], yard: ['Integration', 'Yard'], docks: ['Decomposition', 'Docks'], park: ['Harbor Park'] };
// where each place's name sits, in its own tiles
const LABEL_AT = { city: [36, 6.5], spire: [20, 16.5], works: [16, 22], yard: [22, 25.5], docks: [12, 22.5], park: [32, 9] };
// ------------------------------------------------------------------ painting
let cache = null;
function places(companies) {
  const key = companies.map(c => c.id + c.tier).join();
  if (cache && cache.key === key) return cache;
  cache = { key, city: buildCity(companies), park: buildPark(companies), img: {} };
  return cache;
}
const PROPS = { spire: zoneProps, yard: yardProps, works: worksProps, docks: docksProps };
const groundFn = (id, P) => ({
  city: (x, y) => P.city.ground[y][x], park: (x, y) => P.park.ground[y][x],
  spire: zoneTile, yard: yardTile, works: worksTile, docks: docksTile,
})[id];

function paint(season, P) {
  if (P.img[season]) return P.img[season];
  const c = document.createElement('canvas'); c.width = WORLD.w * S; c.height = WORLD.h * S;
  const ctx = c.getContext('2d');
  const px = (x, y, col, w = S, h = S) => { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); };
  const sea = minimapColour('water', season), deep = season === 'winter' ? '#8fc6dc' : '#2f6aa8', foam = season === 'winter' ? '#e7f4fa' : '#7fb3e6';
  const sand = season === 'winter' ? '#e8e2d2' : '#d9c48f';
  const hedge = season === 'winter' ? '#7d9a86' : season === 'fall' ? '#5c6e34' : '#2f5c32', hedgeL = season === 'winter' ? '#f4f6fa' : '#4f8a43';
  const roads = new Set(), rails = new Set();
  for (const l of LINKS) for (const [x, y] of linkPoints(l, 0.2)) {
    if (l.kind === 'tram') rails.add(Math.floor(y) * WORLD.w + Math.floor(x));
    else for (const [dx, dy] of [[-0.6, -0.6], [0.6, 0.6], [-0.6, 0.6], [0.6, -0.6]]) roads.add(Math.floor(y + dy) * WORLD.w + Math.floor(x + dx));
  }
  // the land and the sea, woods on the land between the places: smooth patches of forest with clearings
  const noise = (x, y, sc) => {
    const cx = Math.floor(x / sc), cy = Math.floor(y / sc), fx = (x % sc) / sc, fy = (y % sc) / sc, sm = t => t * t * (3 - 2 * t);
    const v = (a, b) => (hash2(a + 131, b + 71) % 1000) / 1000;
    const top = v(cx, cy) + (v(cx + 1, cy) - v(cx, cy)) * sm(fx), bot = v(cx, cy + 1) + (v(cx + 1, cy + 1) - v(cx, cy + 1)) * sm(fx);
    return top + (bot - top) * sm(fy);
  };
  const tree = (X, Y, h) => { // a round tree crown, seen from above, three tiles to a clump
    const dark = season === 'winter' ? '#2b4f33' : '#2a5330', mid2 = season === 'fall' && h % 4 === 0 ? '#b9782f' : season === 'fall' && h % 4 === 1 ? '#a8553a' : '#3d7340';
    px(X, Y + 1, dark, S, S - 1); px(X + 1, Y, dark, S - 2, 1);
    px(X + 1, Y + 1, mid2, 2, 2);
    px(X + 1, Y + 1, season === 'winter' ? '#f4f6fa' : season === 'spring' && h % 7 === 0 ? '#f2aebe' : '#5c9a4e', 1, 1);
  };
  for (let y = 0; y < WORLD.h; y++) for (let x = 0; x < WORLD.w; x++) {
    const X = x * S, Y = y * S, coast = coastRow(x), h = hash2(x + 911, y + 307);
    if (y >= coast) { px(X, Y, y - coast > 5 ? deep : sea); if (h % 23 === 0) px(X + 1, Y + 1, foam, 2, 1); continue; }
    if (y === coast - 1) { px(X, Y, sand); continue; }
    px(X, Y, minimapColour('grass', season));
    const f = minimapFleck('grass', season, x, y); if (f) px(X + (h & 3), Y + ((h >> 2) & 3), f, 1, 1);
    const i = y * WORLD.w + x;
    if (roads.has(i)) { px(X, Y, minimapColour('path', season)); continue; }
    if (rails.has(i) || y >= coast - 2 || regionAt(x, y)) continue;
    const woods = noise(x, y, 7) * 0.7 + noise(x + 300, y, 3) * 0.3;
    if (woods > 0.62 || (woods > 0.45 && h % 7 === 0) || (woods > 0.52 && h % 2 === 0)) tree(X, Y, h);
  }
  // the tram line between the places
  for (const i of rails) { const x = i % WORLD.w, y = (i / WORLD.w) | 0; px(x * S, y * S, '#8a857f'); px(x * S + 1, y * S, '#5f5b66', 1, S); px(x * S + 2, y * S, '#5f5b66', 1, S); }
  // each place, from its own tiles, inside its outline
  for (const r of REGIONS) {
    const g = groundFn(r.id, P);
    const out = outlineOf(r.id);
    for (let ty = -3; ty < r.h + 3; ty++) for (let tx = -3; tx < r.w + 3; tx++) {
      const wx = r.x + tx, wy = r.y + ty;
      if (wx < 0 || wy < 0 || wx >= WORLD.w || wy >= WORLD.h || !inPoly(out, wx + 0.5, wy + 0.5)) continue;
      if (wy >= coastRow(wx) && !inBox(r, wx, wy)) continue; // the sea, past the place's own tiles
      const own = inBox(r, wx, wy), wi = wy * WORLD.w + wx;
      if (!own && rails.has(wi)) continue; // the tram line runs on in to the place's edge
      let name = own ? g(tx, ty) : roads.has(wi) ? 'path' : 'grass';
      if (name === 'grass_dark') name = 'grass'; // the dark border tiles: the woods outside take their place
      const X = wx * S, Y = wy * S;
      px(X, Y, minimapColour(name, season));
      const f = minimapFleck(name, season, tx + 50, ty + 50); if (f) px(X + (wx + wy) % 3, Y + (wx * 3 + wy) % 3, f, 1, 1);
      if (name.startsWith('water') && hash2(tx + 5, ty + 9) % 19 === 0) px(X + 1, Y + 1, foam, 2, 1);
      // the edge: a hedge line that follows the wavy outline, and a fringe of trees just inside it on the grass, so
      // the place reads as its own shape and fades into the woods round it (not along the shore)
      const green = name.startsWith('grass'), h = hash2(wx + 17, wy + 29);
      const edge = d => [[-d, 0], [d, 0], [0, -d], [0, d]].some(([dx, dy]) => !inPoly(out, wx + 0.5 + dx, wy + 0.5 + dy) && wy + dy < coastRow(wx + dx));
      if (green && edge(0.9)) { px(X, Y, hedge); px(X + (h & 3), Y + ((h >> 2) & 3), hedgeL, 1, 1); }
      else if (green && h % 3 !== 0 && edge(2.2)) tree(X, Y, h);
    }
    const inside = (x, y) => inPoly(out, r.x + x, r.y + y);
    const block = (x, y, w, h, col, roof) => { // a building, seen from above, outlined like the minimap's
      if (!inside(x + w / 2, y + h / 2)) return;
      const X = Math.round((r.x + x) * S), Y = Math.round((r.y + y) * S), Wd = Math.max(2, Math.round(w * S)), Hd = Math.max(2, Math.round(h * S));
      px(X + 2, Y + 3, '#15252d55', Wd, Hd);
      px(X - 1, Y - 1, '#0b0c14', Wd + 2, Hd + 2); px(X, Y, col, Wd, Hd);
      if (roof) px(X, Y, roof, Wd, Math.max(1, Math.round(Hd / 4)));
      if (Wd >= 10 && Hd >= 10) {
        px(X, Y, '#fff1bf80', Wd, 1);
        px(X, Y, '#fff1bf55', 1, Hd - 2);
        px(X, Y + Hd - 3, '#172f36aa', Wd, 3);
        for (let i = 2; i < Wd - 2; i += 4) px(X + i, Y + Hd - 2, '#ffe09d', 2, 1);
      }
      if (season === 'winter') px(X, Y, '#fbf7ef', Wd, 1);
    };
    const railSet = r.id === 'city' ? P.city.tram.rails : r.id === 'park' ? P.park.tram.rails : r.id === 'docks' ? docksRails(ZW) : [];
    for (const [x, y] of railSet) if (inside(x + 0.5, y + 0.5)) { const X = (r.x + x) * S, Y = (r.y + y) * S; px(X, Y, '#8a857f'); px(X + 1, Y + 1, '#5f5b66', 2, 2); }
    const stops = r.id === 'city' ? P.city.tramStops : r.id === 'park' ? P.park.tramStops : [];
    for (const s of stops) px((r.x + s.x) * S - 2, (r.y + s.y) * S - 2, '#2f6f5a', S + 4, S + 4);
    const props = r.id === 'city' ? P.city.props : r.id === 'park' ? P.park.props : (PROPS[r.id] || (() => []))();
    for (const p of props) {
      if (!/^tree|^bush/.test(p.name)) continue;
      const tx = Math.floor(p.x / T), ty = Math.floor((p.y - 4) / T);
      if (tx < 0 || ty < 0 || tx >= r.w || ty >= r.h || !inside(tx + 0.5, ty + 0.5)) continue;
      tree((r.x + tx) * S, (r.y + ty) * S, hash2(tx, ty));
    }
    const lots = r.id === 'city' ? P.city.lots : r.id === 'park' ? P.park.lots : [];
    for (const lot of lots) {
      const m = BUILDING_META[lot.style] || { w: 112, h: 120 };
      const col = lot.kind === 'company' ? districtColour(lot.company.vertical) : lot.kind === 'hq' ? '#f08a4b' : lot.kind === 'learn' ? '#8fd694' : '#8a8798';
      block((lot.cx - m.w / 2) / T, (lot.bottom - m.h * 0.7) / T, m.w / T, (m.h * 0.7) / T, col, null);
    }
    for (const [x, y, w, h, col, roof] of LANDMARKS[r.id] || []) block(x, y, w, h, col, roof);
  }
  const url = c.toDataURL('image/png');
  P.img[season] = url;
  return url;
}
const districtColour = v => (DISTRICTS.find(d => d.vertical === v) || PARK_DISTRICTS.find(d => d.vertical === v) || {}).color || '#c9c6d2';

// ------------------------------------------------------------------ what is in each place
function companiesIn(list, vertical) {
  return list.filter(c => c.vertical === vertical).sort((a, b) => a.tier - b.tier || a.company.localeCompare(b.company));
}
function districtList(list, districts) {
  return `<ul class="wm-list">${districts.map(d => {
    const cos = companiesIn(list, d.vertical);
    return `<li><span class="wm-sw" style="background:${d.color}"></span><b>${esc(d.name)}</b>${cos.length ? `: ${cos.map(c => `${esc(c.company)} <span class="mute">(tier ${c.tier})</span>`).join(', ')}` : ' <span class="mute">(no companies yet)</span>'}</li>`;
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
      spire: '<ul class="wm-list"><li><b>The tower</b>: sixty floors, each with a master and their questions; a lift inside goes to any floor you have reached.</li><li><b>The keeper</b>, by the tower door.</li><li>A hill to climb: a stream with a fall, an old arch, an observatory garden and a lookout over the city.</li></ul>',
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
    <p class="sm">${esc(blurb)}</p>
    ${z ? `<p class="sm mute">Practises: ${esc(z.skill)}</p>` : ''}
    <div class="wm-sec"><b class="wm-k">What's here</b>${what}</div>
    ${tram ? `<div class="wm-sec"><b class="wm-k">Tram</b><p class="sm">${tram}</p></div>` : ''}
    <div class="wm-sec"><b class="wm-k">Get there</b><p class="sm wm-route">${esc(routeText(here, id))}</p></div>
    <div class="wm-sec"><b class="wm-k">Joins</b><p class="sm">${near.join('; ')}.</p></div>`;
}

// ------------------------------------------------------------------ the sheet
// Where the player stands on the shared map, in tiles: their spot in the city or the park, the middle of a zone.
function pinAt(here) {
  const r = regionById(here);
  const p = (here === 'city' || here === 'park') ? world.city?.player : (world.zone && !world.zone.room && !world.zone.floor ? world.zone.player : null);
  if (p && Number.isFinite(p.x) && Number.isFinite(p.y)) {
    const x = Math.max(1, Math.min(r.w - 1, p.x / T)), y = Math.max(1, Math.min(r.h - 1, p.y / T));
    return [r.x + x, r.y + y];
  }
  return [r.x + r.w / 2, r.y + r.h / 2];
}
export function worldMapHTML(here, selected = here) {
  let list = []; try { list = listCompanies(); } catch (e) { /* not loaded */ }
  let img = ''; try { img = paint(currentSeason(), places(list)); } catch (e) { console.warn('[worldmap] paint', e); }
  const lab = REGIONS.map(r => {
    const [lx, ly] = LABEL_AT[r.id], lines = LABEL[r.id];
    return `<text class="wm-label" x="${r.x + lx}" y="${r.y + ly - (lines.length - 1) * 2.6}">${lines.map((l, i) => `<tspan x="${r.x + lx}" dy="${i ? 5.2 : 0}">${esc(l)}</tspan>`).join('')}</text>`;
  }).join('');
  const [pxx, pyy] = pinAt(here);
  const shapes = REGIONS.map(r => `<path class="wm-region${r.id === selected ? ' sel' : ''}${r.id === here ? ' here' : ''}" data-region="${r.id}" d="${smoothPath(outlineOf(r.id))}" tabindex="0" role="button" aria-label="${esc(r.name)}: show what's here"><title>${esc(r.name)}</title></path>`).join('');
  return `<p class="sm wm-intro">Click or tap a place to see what's there and how to get there. <span class="wm-key"><i class="k-road"></i>path <i class="k-tram"></i>tram line <i class="k-stop"></i>tram stop</span></p>
    <div class="wm-wrap">
      <div class="wm-map"><svg class="wm-svg" viewBox="0 0 ${WORLD.w} ${WORLD.h}" role="group" aria-label="Map of the city and the places round it">
        ${img ? `<image href="${img}" x="0" y="0" width="${WORLD.w}" height="${WORLD.h}" preserveAspectRatio="none" class="wm-img"/>` : `<rect width="${WORLD.w}" height="${WORLD.h}" fill="#2f6aa8"/>`}
        <g class="wm-regions">${shapes}</g>
        <g class="wm-labels" aria-hidden="true">${lab}</g>
        <g class="wm-pin" aria-hidden="true" transform="translate(${pxx.toFixed(1)} ${pyy.toFixed(1)})"><circle r="4" class="wm-pulse"/><circle r="1.8"/><text y="-3.6" class="wm-pin-t">You are here</text></g>
        <g class="wm-destination" aria-hidden="true" pointer-events="none" style="display:none"><circle r="3.2" stroke="#163b3e" stroke-width="1.6" fill="none"/><circle r="3.2" stroke="#fff1b8" stroke-width=".8" fill="none"/></g>
      </svg>
        <div class="wm-zoom" role="group" aria-label="Map zoom">
          <button data-zoom="-1" aria-label="Zoom out">${glyph('minus')}</button><button data-zoom="0">Reset</button><button data-zoom="1" aria-label="Zoom in">${glyph('plus')}</button>
        </div>
      </div>
      <div class="wm-side">
        <div class="wm-search"><input type="search" aria-label="Find a place on the world map" autocomplete="off" placeholder="Find a company or place">
          <div class="wm-results" aria-live="polite"></div>
        </div>
        <div class="wm-chips" role="group" aria-label="Places">${REGIONS.map(r => `<button class="wm-chip${r.id === selected ? ' on' : ''}" data-region="${r.id}" aria-pressed="${r.id === selected}">${esc(r.name)}${r.id === here ? ' ·' : ''}</button>`).join('')}</div>
        <div class="wm-info" aria-live="polite" data-region="${selected}">${regionInfo(selected, here, list)}</div>
      </div>
    </div>`;
}
function bindMap(pane, here, C) {
  pane.classList.add('wm-pane');
  let list = []; try { list = listCompanies(); } catch (e) { /* not loaded */ }
  const info = pane.querySelector('.wm-info');
  const pick = (id) => {
    if (!regionById(id) || !info) return;
    info.dataset.region = id; info.innerHTML = regionInfo(id, here, list);
    pane.querySelectorAll('.wm-region').forEach(p => p.classList.toggle('sel', p.dataset.region === id));
    pane.querySelectorAll('.wm-chip').forEach(b => { const on = b.dataset.region === id; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    target = null;
    input.value = ''; results.replaceChildren();
    frame();
    info.parentElement.scrollTop = 0;
    // on a narrow screen the details sit under the map: bring them into view
    if (window.matchMedia && window.matchMedia('(max-width: 760px)').matches) (info.firstElementChild || info).scrollIntoView({ block: 'nearest', behavior: world.reducedMotion ? 'instant' : 'smooth' });
  };
  const input = pane.querySelector('.wm-search input'), results = pane.querySelector('.wm-results');
  const directory = world.city ? destinations(world.city, world.city.mapLabels()) : [];
  const svg = pane.querySelector('.wm-svg');
  const marker = svg.querySelector('.wm-destination');
  let zoom = 1, target = null;
  function frame() {
    const r = regionById(info.dataset.region), w = WORLD.w / zoom, h = WORLD.h / zoom;
    const cx = target?.x ?? r.x + r.w / 2, cy = target?.y ?? r.y + r.h / 2;
    const x = Math.min(WORLD.w - w, Math.max(0, cx - w / 2));
    const y = Math.min(WORLD.h - h, Math.max(0, cy - h / 2));
    svg.classList.toggle('zoomed', zoom > 1);
    svg.setAttribute('viewBox', [x, y, w, h].join(' '));
    pane.querySelector('[data-zoom="-1"]').disabled = zoom <= 1;
    pane.querySelector('[data-zoom="1"]').disabled = zoom >= 3;
    marker.style.display = target ? '' : 'none';
    if (target) marker.setAttribute('transform', `translate(${target.x} ${target.y})`);
  }
  pane.querySelectorAll('[data-zoom]').forEach(b => b.onclick = () => {
    const d = Number(b.dataset.zoom);
    zoom = d ? Math.max(1, Math.min(3, zoom + d)) : 1;
    frame();
  });
  function select(item) {
    pick(item.region);
    const r = regionById(item.region);
    const lot = places(list)[r.id]?.lots.find(l => l.id === item.id || l.kind === item.id);
    const stop = places(list)[r.id]?.tramStops.find(s => 'tram_' + s.id === item.id);
    const point = lot ? { x: lot.cx, y: lot.bottom } : stop?.shelter;
    if (point) target = { x: r.x + point.x / T, y: r.y + point.y / T };
    zoom = 2;
    frame();
    const card = document.createElement('div');
    card.className = 'wm-selection';
    const action = item.away || (item.state === 'area' && !item.point) ? 'Walk to tram'
      : item.state === 'area' ? 'Walk to exit' : 'Walk there';
    const co = list.find(c => c.id === item.id);
    const details = co ? [item.district, 'Tier ' + co.tier, item.state === 'active' ? 'Active' : co.verdict ? 'Completed' : co.unlocked ? 'Open' : 'Locked'].join(' · ') : item.detail;
    card.innerHTML = `<strong>${esc(item.name)}</strong><span>${esc(details || r.name)}</span>` +
      (world.mode === 'city' ? `<button type="button">${action}</button>` : '');
    const go = card.querySelector('button');
    if (go) go.onclick = () => { C.closeSheet(); navigate(world.city, item, world.hud); };
    info.prepend(card);
    input.value = item.name;
    results.replaceChildren();
    info.parentElement.scrollTop = 0;
    (go || input).focus({ preventScroll: true });
  }
  input.oninput = () => {
    results.replaceChildren();
    if (!input.value.trim()) return;
    const matches = directory.filter(item => includesQuery(item, input.value));
    if (!matches.length) results.textContent = 'No matches. Try a district or a tram stop.';
    for (const item of matches) {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = item.name + ' · ' + regionById(item.region).name;
      b.onclick = () => select(item);
      results.append(b);
    }
  };
  input.onkeydown = e => {
    if (e.key === 'Enter' || e.key === 'ArrowDown') {
      e.preventDefault(); e.stopPropagation();
      const first = results.querySelector('button');
      if (e.key === 'Enter') first?.click();
      else first?.focus();
    }
  };
  frame();
  pane.querySelectorAll('.wm-region').forEach(p => {
    p.addEventListener('click', () => pick(p.dataset.region));
    // the game listens for Enter and Space too (talk, open): a key used here stops here
    p.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); pick(p.dataset.region); } });
  });
  pane.querySelectorAll('.wm-chip').forEach(b => b.addEventListener('click', () => pick(b.dataset.region)));
  pane.querySelector('.wm-wrap')?.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') e.stopPropagation(); });
}

export function openWorldMap(C) {
  const here = world.mode === 'zone' ? (world.zone?.zoneId || 'spire') : world.city?.place === 'park' ? 'park' : 'city';
  C.openSheet('worldmap', 'World map', worldMapHTML(here), pane => bindMap(pane, here, C));
}
