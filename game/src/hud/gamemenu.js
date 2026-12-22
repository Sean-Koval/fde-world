// Game menu (pause menu) and the full city map. World-owned DOM, drawn over the canvas in the pixel city.
// Opened by the Menu button, Esc, or (map only) the M key.
// Emits on the bus: hud:career {tab} (team | profile | wardrobe | save | overview), hud:menu (settings sheet), hud:learn, hud:reset, hud:save.
// Reads the city through world.city (lots, player, walkToLot) and the minimap base through the HUD.
import { bus } from '../bus.js';
import { world } from '../world/state.js';
import { store } from '../world/util.js';
import { sfx, isMuted, isMusicOn } from '../audio/audio.js';
import { icon, glyph, holdFocus, focusables, twoTap } from '../ui/ui.js';
import { PLAYER_SPEC, portraitURL } from '../art/people.js';
import { PROFILE, playerSpec } from '../core/profile.js';
import { PRO } from '../core/progress.js';
import { titleOf, nextUnlock } from '../core/career.js';
import { readDraft } from '../core/storage.js';
import index from '../data/index.json';
import { destinations, includesQuery, navigate } from '../world/destinations.js';
import './gamemenu.css';

const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const STATE_COLOR = { active: '#7ed08a', weekly: '#f2c14e', played: '#6fb7e8', open: '#f4f1e8', locked: '#8b8fb8', tram: '#a9dfce', area: '#f4c88a', hq: '#f08a4b', learn: '#8fd694' };
const hintsLabel = () => `${icon('bulb')}Hints: ${world.hints === 'hard' ? 'Hard' : 'Easy'}`;
const HINT_TIP = 'Hard: one hint a round. Easy: as many as you need.';
const STATE_TEXT = { active: 'Round open', weekly: 'This week', played: 'Played', open: 'Open', locked: 'Locked', hq: 'Home base', learn: 'Lessons' };
// what a place is, at a glance: a drawn icon, or a square in the colour it has on the map
const STATE_ICON = { active: 'run', weekly: 'flag', locked: 'lock', hq: 'home', learn: 'cap', tram: 'tram', area: 'world' };
const mark = (state) => icon(STATE_ICON[state]) || `<i class="dot" style="--c:${STATE_COLOR[state]}"></i>`;

// Last explicit or automatic save, for the menu's line.
export function lastSaved() { return store.get('fdeg2.world.savedAt', 0); }
const fmtTime = (t) => { try { return new Date(t).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' }); } catch (e) { return ''; } };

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
    };
    window.addEventListener('keydown', this.onKey, true);
  }
  get isOpen() { return !!this.view; }
  canOpen() { return (world.mode === 'city' || world.mode === 'zone' || (world.mode === 'transition' && !!world.city?.stuckInDoor?.())) && world.look !== 'calm' && !!world.city && !document.body.classList.contains('rd-sheet-open'); }
  toggle() { if (this.view) this.close(); else this.open(); }
  close() {
    if (!this.view) return;
    this.view = null; this.back.classList.add('hidden'); this.back.innerHTML = '';
    cancelAnimationFrame(this.raf); this.raf = 0;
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
    setTimeout(() => (world.touch ? win : win.querySelector(first))?.focus({ preventScroll: true }), 0);
  }
  // Arrow keys go to the nearest button that way, so the tiles work like a game menu.
  move(dir) {
    const all = focusables(this.back), at = document.activeElement;
    if (!all.includes(at)) { all[0]?.focus(); return; }
    const mid = (x) => { const r = x.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
    const [x, y] = mid(at); let best = null, bd = Infinity;
    for (const b of all) {
      if (b === at) continue;
      const [bx, by] = mid(b), dx = bx - x, dy = by - y;
      const [f, side] = dir === 'Left' ? [-dx, dy] : dir === 'Right' ? [dx, dy] : dir === 'Up' ? [-dy, dx] : [dy, dx];
      if (f < 6) continue;
      const d = f + Math.abs(side) * 2.2; if (d < bd) { bd = d; best = b; }
    }
    best?.focus();
  }
  // ---------------------------------------------------------------- pause menu
  open() {
    if (!this.canOpen()) { bus.emit('hud:menu', {}); return; }
    cancelAnimationFrame(this.raf);
    this.hud.hush();
    this.view = 'menu'; this.fromMenu = false; world.paused = true;
    world.city?.cancelPath?.();
    const p = el('div', 'gm-panel ui-win');
    const name = PROFILE.p?.name || 'You', up = nextUnlock();
    const draft = readDraft(), open = draft?.sid ? index.scenarios.find(x => x.id === draft.sid) : null;
    const wk = world.city?.weeklyCo, away = world.city?.weeklyAway, zone = world.mode === 'zone';
    const now = open ? { t: `Round open at ${open.company}`, d: 'Pick up where you left off.', a: 'round', b: 'Go back in' }
      : wk ? { t: `This week: ${wk.company}`, d: away ? 'In Harbor Park, by tram.' : `Tier ${wk.tier}. Your client until Sunday.`, a: 'weekly', b: zone ? 'Show me' : 'Walk there' } : null;
    const tile = (a, ic, t, d) => `<button type="button" class="ui-tile gm-item" data-a="${a}">${icon(ic)}<span>${t}</span><small>${d}</small></button>`;
    p.innerHTML = `<div class="ui-bar"><b class="ttl">Game menu</b><button type="button" class="ui-btn sm sq" data-a="close" aria-label="Close" data-tip="Close (Esc)">${glyph('close')}</button></div>
      <div class="ui-body gm-body">
        <div class="gm-side">
          <button type="button" class="gm-pass ui-doc" data-a="pass" aria-label="Your badge: ${esc(name)}, ${esc(titleOf(PRO.tier))}. Open your career">
            <span class="pic"><img src="${portraitURL(playerSpec(PLAYER_SPEC), 'happy')}" alt=""></span>
            <span class="nm">${esc(name)}</span><span class="ro">${esc(titleOf(PRO.tier))}, tier ${PRO.tier}</span>
            ${up ? `<span class="up"><span class="steps">${Array.from({ length: up.need }, (_, i) => `<i class="${i < up.have ? 'on' : ''}"></i>`).join('')}</span><span>${Math.max(0, up.need - up.have)} strong ${up.need - up.have === 1 ? 'round' : 'rounds'} to ${esc(up.title)}</span></span>` : ''}
          </button>
          ${now ? `<div class="gm-now ui-box"><b>${esc(now.t)}</b><p>${esc(now.d)}</p><button type="button" class="ui-btn sm" data-a="${now.a}">${icon(open ? 'door' : 'walk') || glyph('walk')}${now.b}</button></div>` : ''}
        </div>
        <div class="gm-main">
          <button type="button" class="ui-btn go gm-resume" data-a="resume">Resume</button>
          <div class="gm-grid">
            ${tile('map', 'map', 'City map', 'Tap a company to walk there')}
            ${tile('world', 'world', 'World map', 'Harbor Park and the places to learn')}
            ${tile('career', 'brief', 'Career', 'Skills, past rounds and drills')}
            ${tile('board', 'team_board', 'Leaderboard', "Your team's points")}
            ${tile('learn', 'cap', 'Learning Center', 'Lessons and a guided first round')}
            ${tile('wardrobe', 'shirt', 'Wardrobe', 'Outfits, emotes and effects')}
            ${tile('character', 'person', 'Character', 'Your name and look')}
            ${tile('settings', 'gear', 'Settings', 'Screen, sound, Claude and testing')}
          </div>
        </div>
      </div>
      <div class="ui-foot gm-foot">
        <button type="button" class="ui-btn sm" data-a="save">${icon('save')}<span>Save game</span></button>
        <p class="gm-sub" role="status">${this.savedLine()}</p>
        ${world.mode === 'city' ? `<span class="gm-zoom" role="group" aria-label="City zoom"><button type="button" class="ui-btn sm sq" data-camera="-1" aria-label="Zoom out" data-tip="See more of the street">${glyph('minus')}</button><button type="button" class="ui-btn sm" data-camera="0" aria-label="Reset zoom" data-tip="Back to normal">Zoom</button><button type="button" class="ui-btn sm sq" data-camera="1" aria-label="Zoom in" data-tip="Closer">${glyph('plus')}</button></span>` : ''}
        <button type="button" class="ui-btn sm sq" data-a="sound"></button>
        <button type="button" class="ui-btn sm sq" data-a="music"></button>
        <button type="button" class="ui-btn sm gm-item" data-a="hints" data-tip="${HINT_TIP}">${hintsLabel()}</button>
        <button type="button" class="ui-btn sm" data-a="hq">${icon('home')}Back to HQ</button>
        <button type="button" class="ui-btn flat sm" data-a="reset">Reset</button>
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
      world: () => leave('hud:worldmap'),
      board: () => leave('hud:career', { tab: 'team' }),
      wardrobe: () => leave('hud:career', { tab: 'wardrobe' }),
      character: () => leave('hud:career', { tab: 'profile' }),
      career: () => leave('hud:career', { tab: 'overview' }),
      pass: () => leave('hud:career', { tab: 'overview' }),
      settings: () => leave('hud:menu'),
      learn: () => leave('hud:learn'),
      round: () => { this.close(); bus.emit('hud:resumeround', {}); },
      weekly: () => { const id = wk.id; if (zone) { this.close(); bus.emit('hud:locate', {}); } else this.go(id); },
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
    twoTap($('reset'), 'Tap again to erase every round, drill and your place in the city', () => { this.close(); world.city?.forgetPosition?.(); bus.emit('hud:reset', {}); world.city?.backToHQ?.(); });
    this.show(p, 'Game menu', '[data-a="resume"]');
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
    const base = this.hud.miniBase;
    if (!base) return;
    cancelAnimationFrame(this.raf);
    this.hud.hush();
    this.view = 'map'; this.fromMenu = fromMenu; world.paused = true;
    city.cancelPath?.();
    const wrap = el('div', 'gm-map ui-win');
    const park = city.place === 'park';
    const head = el('div', 'ui-bar gm-maphead', `<span class="ttl">${park ? 'Harbor Park map' : 'City map'}</span>
      ${fromMenu ? `<button type="button" class="ui-btn sm gm-bk" data-a="back">${glyph('back')}<b>Menu</b></button>` : ''}
      <button type="button" class="ui-btn sm" data-a="world" aria-label="World map" data-tip="Every place on one map">${icon('world')}<span class="w">World map</span></button>
      <button type="button" class="ui-btn sm sq" data-a="close" aria-label="Close" data-tip="Close (Esc)">${glyph('close')}</button>`);
    const left = el('div', 'gm-mapwrap');
    const cv = document.createElement('canvas'); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Map. The list beside it has every place on it.');
    left.append(cv);
    left.append(el('div', 'gm-key', ['active', 'weekly', 'played', 'open', 'locked'].map(s => `<span>${mark(s)}${STATE_TEXT[s]}</span>`).join('') + `<span>${icon('tram')}Tram</span>`));
    const legend = el('div', 'gm-legend');
    const items = destinations(city, labels);
    const byId = new Map(items.map(item => [item.id, item]));
    const far = items.filter(l => l.away && l.tier);
    const groups = [
      [park ? 'Harbor Park' : 'The city', items.filter(l => !l.away && l.tier)],
      ['Landmarks and trams', items.filter(l => !l.tier)],
      [`${far.length} in ${park ? 'the city' : 'Harbor Park'}, by tram`, far],
    ];
    const say = l => [l.detail || (l.tier && (l.state === 'open' || l.state === 'locked') ? '' : STATE_TEXT[l.state]), l.tier ? `${l.detail || (l.state !== 'open' && l.state !== 'locked') ? 't' : 'T'}ier ${l.tier}` : ''].filter(Boolean).join(', ');
    const row = l => `<button type="button" class="ui-row gm-co st-${l.state}" data-id="${esc(l.id)}">${mark(l.state)}<span>${esc(l.name)}</span><em>${esc(say(l))}</em></button>`;
    legend.innerHTML = `<div class="gm-search"><input type="search" class="ui-in" aria-label="Find a destination" placeholder="Find a company or place" autocomplete="off"><span class="gm-count" role="status"></span></div>` +
      groups.map(([title, entries], i) => `<section><h4 class="ui-h${i === 2 ? ' gm-away' : ''}">${title}</h4>${
        entries.sort((a, b) => (b.state === 'active') - (a.state === 'active') || (b.state === 'weekly') - (a.state === 'weekly') || a.name.localeCompare(b.name)).map(row).join('')
      }</section>`).join('');
    const input = legend.querySelector('input');
    const rows = [...legend.querySelectorAll('[data-id]')];
    let selected = null;
    const choose = b => { selected = byId.get(b?.dataset.id); };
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
    // draw at a whole-number scale of the 2px-per-tile base, so pixels stay crisp
    const K = 6;
    cv.width = base.width * K; cv.height = base.height * K;
    const ctx = cv.getContext('2d');
    const layer = document.createElement('canvas'); layer.width = cv.width; layer.height = cv.height;
    const lc = layer.getContext('2d'); lc.imageSmoothingEnabled = false;
    lc.drawImage(base, 0, 0, layer.width, layer.height);
    const s = this.hud.miniScale * K;
    drawLabels(lc, labels.map(l => byId.get(l.id)), s, { size: 22, full: true });
    const frame = (t) => {
      if (this.view !== 'map') return;
      ctx.drawImage(layer, 0, 0);
      const target = selected?.point || selected;
      if (Number.isFinite(target?.x)) {
        ctx.strokeStyle = '#12272c'; ctx.lineWidth = 7;
        ctx.beginPath();
        if (target.w) {
          ctx.rect((target.x - target.w / 2) * s - 6, target.top * s - 6,
            target.w * s + 12, (target.bottom - target.top) * s + 12);
        } else ctx.arc(target.x * s, target.y * s, 29, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#ffcb62'; ctx.lineWidth = 4; ctx.stroke();
      }
      const tram = city.tram?.at(20);
      if (tram) {
        ctx.fillStyle = '#133f40'; ctx.fillRect(tram.x * s - 10, tram.y * s - 10, 20, 20);
        ctx.fillStyle = '#f7d680'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('T', tram.x * s, tram.y * s);
      }
      const pl = city.player;
      if (pl) {
        const x = pl.x * s, y = pl.y * s;
        ctx.fillStyle = '#0b0c14'; ctx.beginPath(); ctx.arc(x, y, 13, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = world.reducedMotion || (t % 700) < 450 ? '#ffffff' : '#6fb7e8'; ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fill();
      }
      this.raf = requestAnimationFrame(frame);
    };
    this.raf = requestAnimationFrame(frame);
    cv.addEventListener('click', (e) => {
      e.stopPropagation();
      const r = cv.getBoundingClientRect();
      // object-fit may letterbox the canvas on phones; map the click into canvas pixels
      const scale = Math.min(r.width / cv.width, r.height / cv.height);
      const ox = (r.width - cv.width * scale) / 2, oy = (r.height - cv.height * scale) / 2;
      const wx = (e.clientX - r.left - ox) / scale / s, wy = (e.clientY - r.top - oy) / scale / s;
      let best = null, bd = Infinity;
      for (const l of labels) { const d = Math.hypot(l.x - wx, l.y - wy); if (d < bd) { bd = d; best = l; } }
      if (best && bd < 5 * 16) this.go(best.id);
      else { this.close(); world.city?.tapMove?.(wx, wy); }
    });
  }
  go(id) {
    sfx('click');
    this.close();
    const ok = world.city?.walkToLot?.(id);
    const l = (this.hud.miniLabels || []).find(x => x.id === id);
    if (ok === true && l) this.hud.toast(`Walking to ${l.name}.`);
  }
}

export function pixelFont() {
  try { return getComputedStyle(document.body).getPropertyValue('--pixel').trim() || 'monospace'; } catch (e) { return 'monospace'; }
}

const SANS = "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif";
const RANK = { active: -1, weekly: 0, hq: 1, open: 2, played: 3, locked: 4 };
const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

// Company names on a map canvas, each on a small dark plate so it reads over any colour.
// s = canvas pixels per world pixel; opts.size = font size in canvas pixels.
// full: the whole name, wrapped to fit inside its own building (the full map).
// otherwise: the first word, placed above or below its building wherever it doesn't cover another name (the minimap).
// Labels: {name, short, x, y, w, top, bottom, state}. Busy spots go to this week's company first.
export function drawLabels(ctx, labels, s, opts) {
  const { size } = opts; const full = !!opts.full;
  const font = SANS;
  const CW = ctx.canvas.width, CH = ctx.canvas.height;
  const pad = Math.max(1, Math.round(size / 6));
  const placed = [];
  const order = labels.slice().sort((a, b) => (RANK[a.state] ?? 5) - (RANK[b.state] ?? 5));
  const measure = (lines, fs) => { ctx.font = `bold ${fs}px ${font}`; return Math.max(...lines.map(t => ctx.measureText(t).width)); };
  for (const l of order) {
    const cx = l.x * s, lw = (l.w || 48) * s;
    const top = (l.top ?? l.y - 16) * s, bottom = (l.bottom ?? l.y + 16) * s;
    const cands = [];
    if (full) {
      for (let fs = size; fs >= size * 0.6; fs -= Math.max(1, size / 12)) {
        ctx.font = `bold ${fs}px ${font}`;
        const lines = wrap(l.name, lw * 0.92, ctx, fs, font, 3);
        const w = measure(lines, fs);
        if (w <= lw * 0.98 || fs - Math.max(1, size / 12) < size * 0.6) {
          const h = lines.length * (fs + 1);
          cands.push({ lines, fs, w: Math.min(w, lw * 0.98), h, y: (top + bottom) / 2 - h / 2 });
          break;
        }
      }
    } else {
      const texts = [l.short, l.short.length > 6 ? l.short.slice(0, 5) + '.' : null].filter(Boolean);
      for (const t of texts) for (const fs of [size, Math.round(size * 0.85 * 2) / 2]) {
        const w = measure([t], fs), h = fs + 1;
        cands.push({ lines: [t], fs, w, h, y: top - h - pad * 2 - 1 });
        cands.push({ lines: [t], fs, w, h, y: bottom + pad + 2 });
      }
      // last resort before covering another name: over the building itself
      for (const t of texts) { const fs = Math.round(size * 0.85 * 2) / 2, w = measure([t], fs), h = fs + 1; cands.push({ lines: [t], fs, w, h, y: (top + bottom) / 2 - h / 2 }); }
    }
    let pick = null;
    for (const c of cands) {
      const x = Math.max(pad, Math.min(CW - c.w - pad, cx - c.w / 2));
      const y = Math.max(pad, Math.min(CH - c.h - pad, c.y));
      const r = { x: x - pad, y: y - pad, w: c.w + pad * 2, h: c.h + pad * 2 };
      const n = placed.reduce((a, p) => a + (hit(r, p) ? 1 : 0), 0);
      if (n === 0) { pick = { ...c, x, y, r }; break; }
      // Suppress a lower-priority label if every placement obscures another.
    }
    if (!pick) continue;
    placed.push(pick.r);
    ctx.fillStyle = full ? 'rgba(11,12,20,.66)' : 'rgba(11,12,20,.82)';
    ctx.fillRect(Math.round(pick.r.x), Math.round(pick.r.y), Math.round(pick.r.w), Math.round(pick.r.h));
    ctx.font = `bold ${pick.fs}px ${font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillStyle = l.state === 'locked' ? '#b9b6c6' : STATE_COLOR[l.state] || '#f4f1e8';
    pick.lines.forEach((t, i) => ctx.fillText(t, Math.round(pick.x + pick.w / 2), Math.round(pick.y + i * (pick.fs + 1) + 1), pick.w));
  }
}
function wrap(name, maxW, ctx, fs, font, most = 2) {
  ctx.font = `bold ${fs}px ${font}`;
  const words = name.split(/\s+/); const lines = []; let cur = '';
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w;
    if (cur && ctx.measureText(t).width > maxW) { lines.push(cur); cur = w; } else cur = t;
  }
  if (cur) lines.push(cur);
  if (lines.length > most) return [...lines.slice(0, most - 1), lines.slice(most - 1).join(' ')];
  return lines;
}
