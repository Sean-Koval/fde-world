// Game menu (pause menu) and the full city map. World-owned DOM, drawn over the canvas in the pixel city.
// Opened by the Menu button, Esc, or (map only) the M key.
// Emits on the bus: hud:career {tab} (team | profile | wardrobe | save | overview), hud:menu (settings sheet), hud:learn, hud:reset, hud:save.
// Reads the city through world.city (lots, player, walkToLot) and the minimap base through the HUD.
import { bus } from '../bus.js';
import { world } from '../world/state.js';
import { store } from '../world/util.js';
import { sfx } from '../audio/audio.js';

import { destinations, includesQuery, navigate } from '../world/destinations.js';
import './gamemenu.css';

const SYMBOL = { active: '▶', weekly: '★', played: '✓', locked: '◆', open: '○', hq: '⌂', learn: '✦', tram: 'T', area: '↗' };

const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const STATE_COLOR = { active: '#a2f6da', weekly: '#f2c14e', played: '#6fb7e8', open: '#f4f1e8', locked: '#b5c6c4', tram: '#a9dfce', area: '#f4c88a', hq: '#f08a4b', learn: '#8fd694' };
const hintsLabel = () => world.hints === 'hard'
  ? 'Hints: Hard<small>One hint a round. Tap for Easy: ask for as many as you need.</small>'
  : 'Hints: Easy<small>Ask for as many hints as you need. Tap for Hard: one hint a round.</small>';
const STATE_TEXT = { active: 'Active', weekly: 'This week', played: 'Completed', open: 'Open', locked: 'Locked', hq: 'Home base', learn: 'Lessons' };

// Last explicit or automatic save, for the menu's line.
export function lastSaved() { return store.get('fdeg2.world.savedAt', 0); }
const fmtTime = (t) => { try { return new Date(t).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' }); } catch (e) { return ''; } };

export class GameMenu {
  constructor(hud) {
    this.hud = hud;
    this.back = el('div', 'gm-back hidden hud-hit');
    this.back.setAttribute('role', 'dialog'); this.back.setAttribute('aria-modal', 'true');
    this.back.addEventListener('pointerdown', (e) => { e.stopPropagation(); if (e.target === this.back) this.close(); });
    this.back.addEventListener('click', (e) => e.stopPropagation());
    hud.root.append(this.back);
    this.view = null; // 'menu' | 'map' | null
    this.onKey = (e) => {
      if (!this.view) return;
      if (e.key === 'Tab') {
        const controls = [...this.back.querySelectorAll('button:enabled,input')].filter(b => b.offsetHeight);
        if (!controls.length) return;
        const first = controls[0], last = controls.at(-1);
        if (document.activeElement === (e.shiftKey ? first : last)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
      }
      if (e.key !== 'Escape' && e.target.tagName === 'INPUT') return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (this.view === 'map' && this.fromMenu) this.open(); else this.close(); }
      else if (e.key.toLowerCase() === 'm' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault(); e.stopImmediatePropagation();
        if (this.view === 'map') this.close(); else this.openMap(true);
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
    cancelAnimationFrame(this.raf); this.raf = 0;
    world.paused = false;
  }
  // ---------------------------------------------------------------- pause menu
  open() {
    if (!this.canOpen()) { bus.emit('hud:menu', {}); return; }
    cancelAnimationFrame(this.raf);
    this.hud.hush();
    this.back.setAttribute('aria-label', 'Game menu');
    this.view = 'menu'; this.fromMenu = false; world.paused = true;
    world.city?.cancelPath?.();
    const saved = lastSaved();
    this.back.innerHTML = '';
    const p = el('div', 'gm-panel');
    p.innerHTML = `<h2 class="gm-title">Game menu<small>${world.mode === 'zone' ? 'Exploring' : world.city.place === 'park' ? 'Harbor Park' : 'The city'}</small></h2>
      <p class="gm-sub">${saved ? 'Last saved ' + esc(fmtTime(saved)) + '. ' : ''}Your rounds and drills save as you play.</p>
      <div class="gm-grid">
        <button class="gm-item wide primary" data-a="resume">Resume</button>
        <button class="gm-item" data-a="wardrobe">Wardrobe<small>Outfits and earned gear</small></button>
        <button class="gm-item" data-a="map">Map<small>Find a destination</small></button>
        <button class="gm-item" data-a="world">World map<small>Regions and connections</small></button>
        <button class="gm-item" data-a="board">Leaderboard<small>Your team's points</small></button>
        <button class="gm-item" data-a="character">Character<small>Change your name and look</small></button>
        <button class="gm-item" data-a="save">Save game<small>Save now, or download a copy</small></button>
        <button class="gm-item" data-a="career">Career<small>Skills, past rounds, drills</small></button>
        <button class="gm-item" data-a="learn">Learning Center<small>Lessons and a guided first round</small></button>
        <button class="gm-item" data-a="settings">Settings<small>Appearance and sound</small></button>
        <button class="gm-item gm-hints" data-a="hints">${hintsLabel()}</button>
      </div>
      ${world.mode === 'city' ? `<div class="gm-camera" role="group" aria-label="City zoom"><span>Camera zoom</span>
        <button data-camera="-1" aria-label="Zoom out">−</button><button data-camera="0">Reset</button><button data-camera="1" aria-label="Zoom in">+</button></div>` : ''}
      <div class="gm-row">
        <button class="gm-item wide" data-a="hq">Back to HQ</button>
        <button class="gm-item wide danger" data-a="reset">Reset game</button>
      </div>
      <p class="gm-foot">Esc closes this menu. M opens the map.</p>`;
    this.back.append(p);
    this.back.classList.remove('hidden');
    const camera = p.querySelectorAll('[data-camera]');
    const syncZoom = () => camera.forEach(b => { b.disabled = +b.dataset.camera !== 0 && world.city.zoomSteps === +b.dataset.camera; });
    syncZoom();
    camera.forEach(b => b.onclick = () => {
      const step = +b.dataset.camera, city = world.city;
      city.zoomSteps = step ? Math.max(-1, Math.min(1, (city.zoomSteps || 0) + step)) : 0;
      city.onResize();
      syncZoom();
      if (b.disabled) p.querySelector('[data-camera="0"]').focus();
    });
    let armed = false;
    p.querySelectorAll('[data-a]').forEach(b => b.addEventListener('click', (e) => {
      e.stopPropagation(); sfx('click');
      const a = b.dataset.a;
      if (a === 'resume') return this.close();
      if (a === 'map') return this.openMap(true);
      if (a === 'world') { this.close(); return bus.emit('hud:worldmap', {}); }
      if (a === 'board') { this.close(); return bus.emit('hud:career', { tab: 'team' }); }
      if (a === 'wardrobe') { this.close(); return bus.emit('hud:career', { tab: 'wardrobe' }); }
      if (a === 'character') { this.close(); return bus.emit('hud:career', { tab: 'profile' }); }
      if (a === 'career') { this.close(); return bus.emit('hud:career', { tab: 'overview' }); }
      if (a === 'settings') { this.close(); return bus.emit('hud:menu', {}); }
      if (a === 'learn') { this.close(); return bus.emit('hud:learn', {}); }
      if (a === 'save') return this.saveNow(b);
      if (a === 'hints') { const v = world.hints === 'hard' ? 'easy' : 'hard'; world.hints = v; bus.emit('hud:setting', { k: 'hints', v }); b.innerHTML = hintsLabel(); return; }
      if (a === 'hq') { this.close(); world.city?.backToHQ?.(); return; }
      if (a === 'reset') {
        if (!armed) { armed = true; b.classList.add('armed'); b.textContent = 'Tap again to erase every round, drill and your place in the city'; return; }
        this.close(); world.city?.forgetPosition?.(); bus.emit('hud:reset', {}); world.city?.backToHQ?.(); return;
      }
    }));
    setTimeout(() => p.querySelector('[data-a="resume"]')?.focus(), 0);
  }
  saveNow(btn) {
    const ok = world.city?.savePosition?.() !== false;
    bus.emit('hud:save', {});
    const t = Date.now(); store.set('fdeg2.world.savedAt', t);
    if (!ok) { this.hud.toast('This browser blocks saving, so progress lasts only until you close the page.', 3800); return; }
    if (btn) {
      btn.innerHTML = `Saved ${esc(fmtTime(t))}<small>Want a copy? <u data-dl>Download a save file</u></small>`;
      btn.querySelector('[data-dl]')?.addEventListener('click', (e) => { e.stopPropagation(); this.close(); bus.emit('hud:career', { tab: 'save' }); });
      const sub = this.back.querySelector('.gm-sub'); if (sub) sub.textContent = `Last saved ${fmtTime(t)}. Your rounds and drills save as you play.`;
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
    this.hud.hush();
    this.view = 'map'; this.fromMenu = fromMenu; world.paused = true;
    city.cancelPath?.();
    this.back.innerHTML = '';
    this.back.setAttribute('aria-label', 'Destination map');
    const wrap = el('div', 'gm-map');
    const left = el('div', 'gm-panel gm-mapwrap');
    const park = city.place === 'park';
    left.innerHTML = `<div class="gm-maphead"><span>${park ? 'HARBOR PARK MAP' : 'CITY MAP'}</span><span class="gm-mapbtns"><button class="gm-close" data-a="world" title="Every place on one map">World map</button><button class="gm-close" data-a="close">${fromMenu ? 'Back' : 'Close'}</button></span></div>`;
    const cv = document.createElement('canvas');
    left.append(cv);
    left.append(el('div', 'gm-key', ['active', 'weekly', 'played', 'open', 'locked'].map(s => `<span><b style="color:${STATE_COLOR[s]}">${SYMBOL[s]}</b>${STATE_TEXT[s]}</span>`).join('') + '<span>T · Tram</span><span>● You</span>'));
    const legend = el('div', 'gm-panel gm-legend');
    const items = destinations(city, labels);
    const byId = new Map(items.map(item => [item.id, item]));
    const groups = [
      [park ? 'Harbor Park' : 'The city', items.filter(l => !l.away && l.tier)],
      ['Landmarks and routes', items.filter(l => !l.tier)],
      [`${items.filter(l => l.away && l.tier).length} in ${park ? 'the city' : 'Harbor Park'} · by tram`, items.filter(l => l.away && l.tier)],
    ];
    const row = l => `<button class="gm-co st-${l.state}" data-id="${esc(l.id)}"><i aria-hidden="true" style="color:${STATE_COLOR[l.state]}">${SYMBOL[l.state]}</i><span>${esc(l.name)}</span><em>${esc(l.detail || STATE_TEXT[l.state])}${l.tier ? ' · T' + l.tier : ''}</em></button>`;
    legend.innerHTML = `<div class="gm-search"><input type="search" aria-label="Find a destination" placeholder="Find a company or place" autocomplete="off"><span class="gm-count" role="status"></span></div>` +
      groups.map(([title, entries], i) => `<section><h4 class="${i === 2 ? 'gm-away' : ''}">${title}</h4>${
        entries.sort((a, b) => (b.state === 'active') - (a.state === 'active') || (b.state === 'weekly') - (a.state === 'weekly') || a.name.localeCompare(b.name)).map(row).join('')
      }</section>`).join('');
    const input = legend.querySelector('input');
    const rows = [...legend.querySelectorAll('[data-id]')];
    let selected = null;
    const choose = b => {
      selected = byId.get(b?.dataset.id);
    };
    const filter = () => {
      let count = 0;
      for (const b of rows) {
        const item = byId.get(b.dataset.id);
        b.hidden = !includesQuery(item, input.value);
        if (!b.hidden) count++;
      }
      for (const group of legend.querySelectorAll('section')) group.hidden = !group.querySelector('button:not([hidden])');
      legend.querySelector('.gm-count').textContent = count ? `${count} destination${count === 1 ? '' : 's'} · Select to walk` : 'No matches. Try a district or station.';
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
    wrap.append(left, legend);
    this.back.append(wrap);
    this.back.classList.remove('hidden');
    left.querySelector('[data-a="close"]').addEventListener('click', (e) => { e.stopPropagation(); sfx('click'); if (fromMenu) this.open(); else this.close(); });
    // the World Map: the city, the park and the zones round them, on one map (round/worldmap.js)
    left.querySelector('[data-a="world"]').addEventListener('click', (e) => { e.stopPropagation(); sfx('click'); this.close(); bus.emit('hud:worldmap', {}); });
    left.querySelector('[data-a="close"]').focus({ preventScroll: true });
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
