// Game menu (pause menu) and the full city map. World-owned DOM, drawn over the canvas in the pixel city.
// Opened by the Menu button, Esc, or (map only) the M key. In the menu every place has a number key; arrows and WASD move.
// Emits on the bus: hud:career {tab} (team | profile | wardrobe | save | overview), hud:menu (settings sheet), hud:learn, hud:reset, hud:save.
// Reads the city through world.city (lots, player, walkToLot) and the minimap base through the HUD.
import { MapView, whereYouAre } from '../world/mapview.js';
import { planRoute } from '../world/maproute.js';
import { regionById } from '../world/worldgeo.js';
import { bus } from '../bus.js';
import { world } from '../world/state.js';
import { store } from '../world/util.js';
import { sfx, isMuted, isMusicOn } from '../audio/audio.js';
import { icon, glyph, holdFocus, focusables, nearest } from '../ui/ui.js';
import { PLAYER_SPEC, portraitURL } from '../art/people.js';
import { PROFILE, playerSpec } from '../core/profile.js';
import { PRO, listCompanies, weekMonday } from '../core/progress.js';
import { titleOf, nextUnlock } from '../core/career.js';
import { readDraft } from '../core/storage.js';
import index from '../data/index.json';
import { destinations, includesQuery, navigate } from '../world/destinations.js';
import { zoneById } from '../world/zones.js';
import { startJourney } from '../world/journey.js';
import './gamemenu.css';

const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const STATE_COLOR = { active: '#7ed08a', weekly: '#f2c14e', played: '#6fb7e8', open: '#f4f1e8', locked: '#8b8fb8', tram: '#a9dfce', area: '#f4c88a', hq: '#f08a4b', learn: '#8fd694' };
const hintsLabel = () => `${icon('bulb')}Hints: ${world.hints === 'hard' ? 'Hard' : 'Easy'}`;
const HINT_TIP = 'Hard: one hint a round. Easy: as many as you need.';
// where a saved round stands, in the words of the round's own step bar
const STEP_TEXT = { brief: 'the brief', discovery: 'discovery', framing: 'the problem card', plan: 'the plan', design: 'the design', evals: 'the evals', review: "Sam's review", exec: 'the executive meeting' };
const STATE_TEXT = { active: 'Round open', weekly: 'This week', played: 'Played', open: 'Open', locked: 'Locked', hq: 'Home base', learn: 'Lessons' };
// what a place is, at a glance: a drawn icon, or a square in the colour it has on the map
const STATE_ICON = { active: 'run', weekly: 'flag', locked: 'lock', hq: 'home', learn: 'cap', tram: 'tram', area: 'world' };
const AREA_SHEET = { works: 'hud:works', yard: 'hud:yard', docks: 'hud:docks', spire: 'hud:tower' }; // what you came to a side area for
const AREA_ICON = { works: 'scroll', yard: 'plug', docks: 'cards', spire: 'trophy' }; // the same picture as each area's own window
const mark = (state) => icon(STATE_ICON[state]) || `<i class="dot" style="--c:${STATE_COLOR[state]}"></i>`;

// Last explicit or automatic save, for the menu's line.
export function lastSaved() { return store.get('fdeg2.world.savedAt', 0); }
const fmtTime = (t) => { try { return new Date(t).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' }); } catch (e) { return ''; } };

const WALK = { w: 'Up', a: 'Left', s: 'Down', d: 'Right' };
export class GameMenu {
  constructor(hud) {
    this.hud = hud;
    this.back = el('div', 'gm-back ui-back hidden hud-hit');
    this.back.setAttribute('role', 'dialog'); this.back.setAttribute('aria-modal', 'true');
    this.back.addEventListener('pointerdown', (e) => { e.stopPropagation(); if (e.target === this.back) this.close(); });
    this.back.addEventListener('click', (e) => e.stopPropagation());
    hud.root.append(this.back);
    this.view = null; // 'menu' | 'map' | null
    this.onKey = (e) => {
      if (!this.view) return;
      if (e.key !== 'Escape' && e.target.tagName === 'INPUT') return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (this.view === 'map' && this.fromMenu) this.open(); else this.close(); }
      else if ((e.key === 'm' || e.key === 'M') && !e.ctrlKey && !e.metaKey) { e.preventDefault(); e.stopImmediatePropagation(); if (this.view === 'map') this.close(); else this.openMap(true); }
      else if (/^Arrow/.test(e.key)) { e.preventDefault(); e.stopImmediatePropagation(); this.move(e.key.slice(5)); }
      else if (this.view === 'menu' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) {
        // a key still held from walking repeats, and a repeat never picks anything
        const to = WALK[e.key.toLowerCase()], b = /^[1-9]$/.test(e.key) && this.back.querySelector(`[data-key="${e.key}"]`);
        if (to || b) { e.preventDefault(); e.stopImmediatePropagation(); if (to) this.move(to); else b.click(); }
      }
    };
    window.addEventListener('keydown', this.onKey, true);
  }
  get isOpen() { return !!this.view; }
  canOpen() { return (world.mode === 'city' || world.mode === 'zone' || (world.mode === 'transition' && !!world.city?.stuckInDoor?.())) && world.look !== 'calm' && !!world.city && !document.body.classList.contains('rd-sheet-open'); }
  toggle() { if (this.view) this.close(); else this.open(); }
  close() {
    if (!this.view) return;
    this.view = null; this.back.classList.add('hidden'); this.back.innerHTML = '';
    this.dropMap();
    this.free?.(); this.free = null;
    world.paused = false;
  }
  // Every window: labelled, keeps Tab inside, one way out.
  show(win, label, first) {
    this.free?.();
    this.back.innerHTML = ''; this.back.append(win); this.back.setAttribute('aria-label', label);
    this.back.classList.remove('hidden');
    this.free = holdFocus(this.back);
    win.querySelector('[data-a="close"]')?.addEventListener('click', (e) => { e.stopPropagation(); sfx('click'); this.close(); });
    win.tabIndex = -1;
    // at once, so Esc and Enter pressed in one breath do what the menu shows; and again if the press that opened it took it back
    const take = () => { if (this.back.contains(win) && !win.contains(document.activeElement)) (world.touch ? win : win.querySelector(first))?.focus({ preventScroll: true }); };
    take(); setTimeout(take, 0);
  }
  // Arrow keys go to the nearest button that way, so the tiles work like a game menu.
  move(dir) {
    const at = document.activeElement;
    (this.back.contains(at) && at !== this.back.firstElementChild ? nearest(this.back, at, dir) : focusables(this.back)[0])?.focus();
  }
  // Your face on the badge is the one slow thing in the menu: drawn in a spare moment, so the first Esc answers at once.
  warm() { try { portraitURL(playerSpec(PLAYER_SPEC), 'happy'); } catch (e) { /* drawn when the menu opens */ } }
  // ---------------------------------------------------------------- pause menu
  open() {
    if (!this.canOpen()) { bus.emit('hud:menu', {}); return; }
    this.dropMap();
    this.hud.hush();
    this.view = 'menu'; this.fromMenu = false; world.paused = true;
    world.city?.cancelPath?.();
    const p = el('div', 'gm-panel ui-win');
    const name = PROFILE.p?.name || 'You', up = nextUnlock();
    const draft = readDraft(), open = draft?.sid ? index.scenarios.find(x => x.id === draft.sid) : null;
    const wk = world.city?.weeklyCo, zone = world.mode === 'zone', next = this.nextUp(open, draft, wk), area = zone && AREA_SHEET[world.zone?.zoneId] ? zoneById(world.zone.zoneId) : null;
    let n = 0;
    const tile = (a, ic, t, d) => `<button type="button" class="ui-tile gm-item" data-a="${a}" data-key="${++n}" aria-keyshortcuts="${n}">${icon(ic)}<span>${t}</span><small>${d}</small><kbd class="ui-key dim" aria-hidden="true">${n}</kbd></button>`;
    p.innerHTML = `<div class="ui-bar"><b class="ttl">Game menu</b><button type="button" class="ui-btn sm sq" data-a="close" aria-label="Close" data-tip="Close (Esc)">${glyph('close')}</button></div>
      <div class="ui-body gm-body">
        <section class="gm-next ui-box gold" aria-label="Next">
          ${icon(next.ic, { size: 48 })}<div><span class="ui-kick">${next.k}</span><b>${esc(next.t)}</b><p>${esc(next.d)}</p></div>
          <button type="button" class="ui-btn go" data-a="${next.a}">${next.g ? glyph(next.g) : ''}${next.b}</button>
          <button type="button" class="ui-btn gm-resume" data-a="resume">Keep walking<kbd class="ui-key dim" aria-hidden="true">Esc</kbd></button>
        </section>
        <button type="button" class="gm-pass gm-item ui-doc" data-a="character" aria-label="Your badge: ${esc(name)}, ${esc(titleOf(PRO.tier))}. Change your name and look">
          <span class="pic"><img src="${portraitURL(playerSpec(PLAYER_SPEC), 'happy')}" alt=""></span>
          <span class="nm">${esc(name)}</span><span class="ro">${esc(titleOf(PRO.tier))}, tier ${PRO.tier}</span>
          ${up ? `<span class="up"><span class="steps">${Array.from({ length: up.need }, (_, i) => `<i class="${i < up.have ? 'on' : ''}"></i>`).join('')}</span><span>${Math.max(0, up.need - up.have)} strong ${up.need - up.have === 1 ? 'round' : 'rounds'} to ${esc(up.title)}</span></span>` : ''}
          <span class="ed">${glyph('edit')}Name and look</span>
        </button>
        <section class="gm-set"><h3 class="ui-h">Go somewhere</h3>
          ${area ? tile('area', AREA_ICON[area.id], area.name, 'You are here: see what to practice') : tile('map', 'map', 'City map', 'Click a company to walk there')}
          ${tile('world', 'world', 'World map', 'Harbor Park and the side areas')}
          ${tile('learn', 'cap', 'Learning Center', 'Lessons and a guided first round')}
          ${tile('hq', 'home', 'Back to HQ', 'Straight to your own front door')}
        </section>
        <section class="gm-set"><h3 class="ui-h">You and your team</h3>
          ${tile('career', 'brief', 'Career', 'Your title, rounds and drills')}
          ${tile('skills', 'target', 'Skills', 'What to practice next, and why')}
          ${tile('wardrobe', 'shirt', 'Wardrobe', 'Medals, outfits and emotes')}
          ${tile('board', 'team_board', 'Leaderboard', "Your team's points")}
        </section>
      </div>
      <div class="ui-foot gm-foot">
        <button type="button" class="ui-btn sm gm-item" data-a="settings" data-key="${++n}" aria-keyshortcuts="${n}">${icon('gear')}Settings<kbd class="ui-key dim" aria-hidden="true">${n}</kbd></button>
        <button type="button" class="ui-btn sm sq" data-a="sound"></button>
        <button type="button" class="ui-btn sm sq" data-a="music"></button>
        <button type="button" class="ui-btn sm gm-item" data-a="hints" data-tip="${HINT_TIP}">${hintsLabel()}</button>
        ${world.mode === 'city' ? `<span class="gm-zoom" role="group" aria-label="City zoom"><button type="button" class="ui-btn sm sq" data-camera="-1" aria-label="Zoom out" data-tip="See more of the street (-)">${glyph('minus')}</button><button type="button" class="ui-btn sm" data-camera="0" aria-label="Reset zoom" data-tip="Back to normal (0)">Zoom</button><button type="button" class="ui-btn sm sq" data-camera="1" aria-label="Zoom in" data-tip="Closer (+)">${glyph('plus')}</button></span>` : ''}
        <p class="gm-sub" role="status">${this.savedLine()}</p>
        <button type="button" class="ui-btn sm" data-a="save">${icon('save')}<span>Save game</span></button>
      </div>`;
    const $ = (a) => p.querySelector(`[data-a="${a}"]`);
    const noise = () => {
      const s = !isMuted(), m = isMusicOn();
      $('sound').innerHTML = icon(s ? 'sound' : 'mute'); $('music').innerHTML = icon(m ? 'music' : 'music_off');
      $('sound').setAttribute('aria-pressed', s); $('music').setAttribute('aria-pressed', m);
      $('sound').setAttribute('aria-label', 'Sound'); $('music').setAttribute('aria-label', 'Music');
      $('sound').dataset.tip = `Sound is ${s ? 'on' : 'off'}`; $('music').dataset.tip = `Music is ${m ? 'on' : 'off'}`;
    };
    noise();
    const leave = (ev, x = {}) => { this.close(); bus.emit(ev, { back: true, ...x }); };
    const act = {
      resume: () => this.close(),
      map: () => this.openMap(true),
      area: () => leave(AREA_SHEET[area.id]),
      world: () => leave('hud:worldmap'),
      board: () => leave('hud:career', { tab: 'team' }),
      wardrobe: () => leave('hud:career', { tab: 'wardrobe' }),
      character: () => leave('hud:career', { tab: 'profile' }),
      career: () => leave('hud:career', { tab: 'overview' }),
      skills: () => leave('hud:career', { tab: 'skills' }),
      settings: () => leave('hud:menu'),
      learn: () => leave('hud:learn'),
      round: () => { this.close(); bus.emit('hud:resumeround', {}); },
      weekly: () => this.go(wk.id),
      save: () => this.saveNow($('save')),
      sound: () => { this.hud.toggleSound(); noise(); },
      music: () => { this.hud.toggleMusic(); noise(); },
      hints: () => { const v = world.hints === 'hard' ? 'easy' : 'hard'; world.hints = v; bus.emit('hud:setting', { k: 'hints', v }); $('hints').innerHTML = hintsLabel(); },
      hq: () => { this.close(); world.city?.backToHQ?.(); },
    };
    p.querySelectorAll('[data-a]').forEach(b => { const f = act[b.dataset.a]; if (f) b.addEventListener('click', (e) => { e.stopPropagation(); sfx('click'); f(); }); });
    const cam = [...p.querySelectorAll('[data-camera]')], zoomed = () => cam.forEach(b => { b.disabled = +b.dataset.camera !== 0 && (world.city.zoomSteps || 0) === +b.dataset.camera; });
    zoomed();
    cam.forEach(b => b.addEventListener('click', (e) => {
      e.stopPropagation(); sfx('click');
      const step = +b.dataset.camera, city = world.city;
      city.zoomSteps = step ? Math.max(-1, Math.min(1, (city.zoomSteps || 0) + step)) : 0;
      city.onResize(); zoomed();
      if (b.disabled) cam[1].focus();
    }));
    this.show(p, 'Game menu', '.gm-next .go');
  }
  // The one thing to do next: the round you left open, this week's client, or what to practice once that is done.
  nextUp(open, draft, wk) {
    if (open) return { ic: 'run', k: 'Round open', t: open.company, d: STEP_TEXT[draft.scr] ? `You stopped at ${STEP_TEXT[draft.scr]}. It is just as you left it.` : 'Pick up where you left off.', a: 'round', b: 'Resume the round', g: 'next' };
    if (!wk) return { ic: 'target', k: 'Next', t: 'Practice a skill', d: 'See which one is holding you back.', a: 'skills', b: 'Show me', g: 'next' };
    const day = (s) => { const [y, m, d] = String(s).split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 86400000); };
    if (PRO.hist.some(h => h?.sid === wk.id && h.date && day(h.date) >= weekMonday())) return { ic: 'target', k: `${esc(wk.company)} is done for this week`, t: 'Work on your weakest skill', d: 'Or pick any open company on the city map.', a: 'skills', b: 'Show me', g: 'next' };
    return { ic: 'flag', k: PRO.hist.length ? "This week's client" : 'Your first client', t: wk.company, d: `Tier ${wk.tier}, yours until Sunday.${world.city?.weeklyAway ? ' In Harbor Park, by tram.' : ''}`, a: 'weekly', b: 'Walk there', g: 'walk' };
  }
  savedLine(t = lastSaved()) { return `${t ? `Last saved ${esc(fmtTime(t))}. ` : ''}Rounds and drills save as you play.`; }
  saveNow(btn) {
    const ok = world.city?.savePosition?.() !== false;
    bus.emit('hud:save', {});
    const t = Date.now(); store.set('fdeg2.world.savedAt', t);
    if (!ok) { this.hud.toast('This browser blocks saving, so progress lasts only until you close the page.', 3800); return; }
    if (btn) {
      btn.innerHTML = `${icon('good')}<span>Saved</span>`;
      const sub = this.back.querySelector('.gm-sub');
      if (sub) { sub.innerHTML = `Last saved ${esc(fmtTime(t))}. <button type="button" data-dl>Download a copy</button>`; sub.querySelector('[data-dl]').addEventListener('click', (e) => { e.stopPropagation(); this.close(); bus.emit('hud:career', { tab: 'save', back: true }); }); }
      return; // the button and the line beside it already say so
    }
    this.hud.toast('Game saved.');
  }
  // ---------------------------------------------------------------- full map
  openMap(fromMenu = false) {
    if (!this.canOpen()) return;
    if (world.mode === 'zone') { this.close(); bus.emit('hud:worldmap', {}); return; }
    const city = world.city;
    const labels = this.hud.miniLabels || [];
    this.dropMap();
    this.hud.hush();
    this.view = 'map'; this.fromMenu = fromMenu; world.paused = true;
    city.cancelPath?.();
    const wrap = el('div', 'gm-map ui-win');
    const park = city.place === 'park';
    const head = el('div', 'ui-bar gm-maphead', `<span class="ttl">${park ? 'Harbor Park map' : 'City map'}</span>
      ${fromMenu ? `<button type="button" class="ui-btn sm gm-bk" data-ui-back data-a="back" data-tip="Back to the menu (Backspace)">${glyph('back')}<b>Menu</b></button>` : ''}
      <button type="button" class="ui-btn sm" data-a="world" aria-label="World map" data-tip="Every place on one map">${icon('world')}<span class="w">World map</span></button>
      <button type="button" class="ui-btn sm sq" data-a="close" aria-label="Close" data-tip="Close (Esc)">${glyph('close')}</button>`);
    const left = el('div', 'gm-mapwrap');
    left.innerHTML = '<div class="wm-map"></div>';
    left.append(el('div', 'gm-key', ['active', 'weekly', 'played', 'open', 'locked'].map(s => `<span>${mark(s)}${STATE_TEXT[s]}</span>`).join('') + `<span>${icon('tram')}Tram</span>`));
    const legend = el('div', 'gm-legend');
    const items = destinations(city, labels);
    const byId = new Map(items.map(item => [item.id, item]));
    const far = items.filter(l => l.away && l.tier);
    // what you can walk into comes first; what waits for a higher tier comes after the places anyone can go
    const near = items.filter(l => !l.away && l.tier), shut = l => l.state === 'locked';
    const groups = [
      [`Open to you in ${park ? 'Harbor Park' : 'the city'}`, near.filter(l => !shut(l))],
      ['Places', items.filter(l => !l.tier && l.state !== 'tram')],
      ['Tram stops', items.filter(l => l.state === 'tram')],
      ['Open at a higher tier', near.filter(shut)],
      [`${far.length} in ${park ? 'the city' : 'Harbor Park'}, by tram`, far, ' gm-away'],
    ].filter(g => g[1].length);
    const first = l => ['active', 'weekly'].indexOf(l.state) + 1 || (shut(l) ? 10 + l.tier : 9);
    const say = l => [l.detail || (l.tier && (l.state === 'open' || l.state === 'locked') ? '' : STATE_TEXT[l.state]), l.tier ? `${l.detail || (l.state !== 'open' && l.state !== 'locked') ? 't' : 'T'}ier ${l.tier}` : ''].filter(Boolean).join(', ');
    const row = l => `<button type="button" class="ui-row gm-co st-${l.state}" data-id="${esc(l.id)}">${icon(AREA_ICON[l.id]) || mark(l.state)}<span>${esc(l.name)}</span><em>${esc(say(l))}</em></button>`;
    legend.innerHTML = `<div class="gm-search"><input type="search" class="ui-in" aria-label="Find a destination" placeholder="Find a company or place" autocomplete="off"><span class="gm-count" role="status"></span></div>` +
      groups.map(([title, entries, cls = '']) => `<section><h4 class="ui-h${cls}">${title}</h4>${
        entries.sort((a, b) => first(a) - first(b) || a.name.localeCompare(b.name)).map(row).join('')
      }</section>`).join('');
    const input = legend.querySelector('input');
    const rows = [...legend.querySelectorAll('[data-id]')];
    let selected = null;
    const peek = (item) => {
      const map = this.map; if (!map) return;
      const here = park ? 'park' : 'city', r = regionById(here), me = whereYouAre(here), lot = item && map.P[here].lots.find(l => (l.id || l.kind) === item.id);
      const to = !item ? null : lot ? { place: here, lot } : item.away ? { place: park ? 'city' : 'park' } : regionById(item.region) && item.region !== here ? { place: item.region } : null;
      try { map.setRoute(to ? planRoute(map.P, here, [me.x - r.x, me.y - r.y], to, city.grid) : null); } catch (e) { map.setRoute(null); }
      map.pointAt?.(item?.point ? [r.x + item.point.x / 16, r.y + item.point.y / 16] : null);
    };
    const choose = b => { const item = byId.get(b?.dataset.id); if (item !== selected) { selected = item; peek(item); } };
    const filter = () => {
      let count = 0;
      for (const b of rows) {
        const item = byId.get(b.dataset.id);
        b.hidden = !includesQuery(item, input.value);
        if (!b.hidden) count++;
      }
      for (const group of legend.querySelectorAll('section')) group.hidden = !group.querySelector('button:not([hidden])');
      legend.querySelector('.gm-count').textContent = !count ? 'No matches. Try a district or a tram stop.' : input.value.trim() ? `${count} place${count === 1 ? '' : 's'}. Pick one to walk there.` : 'Pick a place to walk there.';
      choose(input.value.trim() ? rows.find(b => !b.hidden) : null);
      legend.scrollTop = 0;
    };
    input.oninput = filter;
    input.onkeydown = e => {
      const first = rows.find(b => !b.hidden);
      if (!first || (e.key !== 'Enter' && e.key !== 'ArrowDown')) return;
      e.preventDefault(); e.stopPropagation();
      if (e.key === 'Enter') first.click();
      else first.focus();
    };
    for (const b of rows) {
      b.onfocus = b.onmouseenter = () => choose(b);
      b.onclick = () => { sfx('click'); this.close(); navigate(city, byId.get(b.dataset.id), this.hud); };
    }
    filter();
    const body = el('div', 'gm-mapbody'); body.append(left, legend);
    wrap.append(head, body);
    this.show(wrap, 'Destination map', 'input[type=search]');
    head.querySelector('[data-a="back"]')?.addEventListener('click', (e) => { e.stopPropagation(); sfx('click'); this.open(); });
    // the World Map: the city, the park and the zones round them, on one map (round/worldmap.js)
    head.querySelector('[data-a="world"]').addEventListener('click', (e) => { e.stopPropagation(); sfx('click'); this.close(); bus.emit('hud:worldmap', fromMenu ? { back: true } : {}); });
    // the painted map, held to this place (world/mapview.js). Looking at something, here or in the list, draws the way there.
    const here = park ? 'park' : 'city', r = regionById(here);
    this.map = new MapView(left.querySelector('.wm-map'), { here, focus: here, lock: here, list: listCompanies(), title: park ? 'Companies in Harbor Park' : 'Companies in the city',
      onPick: (site) => { if (site.id) this.go(site.id); else if (site.stop) { this.close(); startJourney(site); } }, onHover: (id) => { selected = null; peek(id ? byId.get(id) || { id } : null); },
      onGround: (x, y) => { this.close(); world.city?.tapMove?.((x - r.x) * 16, (y - r.y) * 16); } });
    if (selected) { const s0 = selected; selected = null; peek(s0); selected = s0; }
  }
  dropMap() { this.map?.destroy(); this.map = null; }
  go(id) {
    sfx('click');
    this.close();
    startJourney({ id });
  }
}
