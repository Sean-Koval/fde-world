// Game menu (pause menu) and the full city map. World-owned DOM, drawn over the canvas in the pixel city.
// Opened by the Menu button, Esc, or (map only) the M key.
// Emits on the bus: hud:career {tab} (team | profile | wardrobe | save | overview), hud:menu (settings sheet), hud:learn, hud:reset, hud:save.
// Reads the city through world.city (lots, player, walkToLot) and the minimap base through the HUD.
import { bus } from '../bus.js';
import { world } from '../world/state.js';
import { store } from '../world/util.js';
import { sfx } from '../audio/audio.js';

const CSS = `
#hud .gm-back { position: fixed; inset: 0; z-index: 40; background: rgba(8,8,14,.72); display: grid; place-items: center; pointer-events: auto;
  padding: max(12px, env(safe-area-inset-top)) max(12px, env(safe-area-inset-right)) max(12px, env(safe-area-inset-bottom)) max(12px, env(safe-area-inset-left)); }
#hud .gm-back.hidden { display: none; }
#hud .gm-panel { background: #1b1c29; border: 3px solid #0b0c14; box-shadow: inset 0 0 0 3px #3a3c5c, 0 6px 0 rgba(0,0,0,.45); border-radius: 4px;
  color: var(--ink); width: min(420px, 100%); max-height: 100%; overflow: auto; padding: 16px 16px 14px; }
#hud .gm-title { font-size: 14px; letter-spacing: 1px; color: var(--accent); margin: 0 0 4px; text-align: center; }
#hud .gm-sub { font-size: 10px; color: var(--ink-dim); text-align: center; margin: 0 0 14px; line-height: 1.5; white-space: normal; }
#hud .gm-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
#hud .gm-item { display: flex; flex-direction: column; align-items: flex-start; gap: 3px; text-align: left; cursor: pointer; padding: 10px 11px; min-height: 58px;
  background: #24263a; border: 2px solid #0b0c14; box-shadow: inset 0 0 0 2px #3a3c5c, 0 3px 0 rgba(0,0,0,.35); border-radius: 3px;
  color: var(--ink); font-family: var(--pixel); font-size: 12px; }
#hud .gm-item small { font-size: 9px; color: var(--ink-dim); line-height: 1.35; white-space: normal; }
#hud .gm-item:hover, #hud .gm-item:focus-visible { box-shadow: inset 0 0 0 2px var(--accent), 0 3px 0 rgba(0,0,0,.35); outline: none; }
#hud .gm-item:active { transform: translateY(2px); box-shadow: inset 0 0 0 2px var(--accent), 0 1px 0 rgba(0,0,0,.35); }
#hud .gm-item.wide { grid-column: 1 / -1; align-items: center; text-align: center; min-height: 0; }
#hud .gm-item.primary { background: #f2c14e; color: #1d1a24; box-shadow: inset 0 0 0 2px #fff1c2, 0 3px 0 rgba(0,0,0,.35); }
#hud .gm-item.danger { box-shadow: inset 0 0 0 2px #c8574a, 0 3px 0 rgba(0,0,0,.35); }
#hud .gm-item.danger.armed { background: #c8574a; color: #fff; }
#hud .gm-foot { font-size: 9px; color: var(--ink-dim); text-align: center; margin: 12px 0 0; line-height: 1.5; white-space: normal; }
#hud .gm-row { display: flex; gap: 8px; margin-top: 8px; }
#hud .gm-row .gm-item { flex: 1; }
#hud .gm-map { width: min(1100px, 100%); max-height: 100%; display: flex; gap: 12px; align-items: stretch; }
#hud .gm-map .gm-panel { width: auto; padding: 10px; }
#hud .gm-mapwrap { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 8px; }
#hud .gm-mapwrap canvas { width: 100%; height: auto; image-rendering: pixelated; display: block; cursor: pointer; border-radius: 2px; }
#hud .gm-maphead { display: flex; justify-content: space-between; align-items: center; gap: 8px; font-size: 12px; color: var(--accent); }
#hud .gm-mapbtns { display: flex; gap: 6px; }
#hud .gm-close { font-family: var(--pixel); font-size: 11px; padding: 6px 10px; cursor: pointer; background: #24263a; color: var(--ink);
  border: 2px solid #0b0c14; box-shadow: inset 0 0 0 2px #3a3c5c; border-radius: 3px; }
#hud .gm-legend { flex: 0 0 250px; overflow: auto; font-size: 11px; }
#hud .gm-legend h4 { margin: 2px 0 8px; font-size: 11px; color: var(--ink-dim); font-weight: 400; }
#hud .gm-legend h4.gm-away { margin-top: 12px; }
#hud .gm-co { display: flex; align-items: center; gap: 8px; width: 100%; padding: 7px 8px; margin: 0 0 4px; cursor: pointer; text-align: left;
  background: #24263a; border: 2px solid #0b0c14; border-radius: 3px; color: var(--ink); font-family: var(--pixel); font-size: 11px; line-height: 1.3; }
#hud .gm-co:hover, #hud .gm-co:focus-visible { box-shadow: inset 0 0 0 2px var(--accent); outline: none; }
#hud .gm-co i { flex: 0 0 10px; height: 10px; border: 2px solid #0b0c14; border-radius: 2px; }
#hud .gm-co span { flex: 1; min-width: 0; white-space: normal; }
#hud .gm-co em { font-style: normal; font-size: 9px; color: var(--ink-dim); white-space: nowrap; }
#hud .gm-co.st-weekly em { color: var(--accent); }
#hud .gm-key { display: flex; flex-wrap: wrap; gap: 4px 12px; font-size: 9px; color: var(--ink-dim); }
#hud .gm-key b { display: inline-block; width: 9px; height: 9px; margin-right: 4px; vertical-align: -1px; border: 1px solid #0b0c14; }
@media (max-width: 760px) {
  #hud .gm-map { flex-direction: column; overflow: auto; }
  #hud .gm-legend, #hud .gm-mapwrap { flex: 0 0 auto; max-height: none; overflow: visible; }
  #hud .gm-mapwrap canvas { max-height: 62vh; object-fit: contain; }
}
`;

const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const STATE_COLOR = { weekly: '#f2c14e', played: '#6fb7e8', open: '#f4f1e8', locked: '#6a6878', hq: '#f08a4b', learn: '#8fd694' };
const hintsLabel = () => world.hints === 'hard'
  ? 'Hints: Hard<small>One hint a round. Tap for Easy: ask for as many as you need.</small>'
  : 'Hints: Easy<small>Ask for as many hints as you need. Tap for Hard: one hint a round.</small>';
const STATE_TEXT = { weekly: 'This week', played: 'Played', open: 'Open', locked: 'Locked', hq: 'Home base', learn: 'Lessons' };

// Last explicit or automatic save, for the menu's line.
export function lastSaved() { return store.get('fdeg2.world.savedAt', 0); }
const fmtTime = (t) => { try { return new Date(t).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' }); } catch (e) { return ''; } };

export class GameMenu {
  constructor(hud) {
    this.hud = hud;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    this.back = el('div', 'gm-back hidden hud-hit');
    this.back.setAttribute('role', 'dialog'); this.back.setAttribute('aria-modal', 'true');
    this.back.addEventListener('pointerdown', (e) => { e.stopPropagation(); if (e.target === this.back) this.close(); });
    this.back.addEventListener('click', (e) => e.stopPropagation());
    hud.root.append(this.back);
    this.view = null; // 'menu' | 'map' | null
    this.onKey = (e) => {
      if (!this.view) return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (this.view === 'map' && this.fromMenu) this.open(); else this.close(); }
      else if ((e.key === 'm' || e.key === 'M') && this.view === 'map' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); e.stopImmediatePropagation(); this.close(); }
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
    this.view = 'menu'; this.fromMenu = false; world.paused = true;
    world.city?.cancelPath?.();
    const saved = lastSaved();
    this.back.innerHTML = '';
    const p = el('div', 'gm-panel');
    p.innerHTML = `<h2 class="gm-title">GAME MENU</h2>
      <p class="gm-sub">${saved ? 'Last saved ' + esc(fmtTime(saved)) + '. ' : ''}Your rounds and drills save as you play.</p>
      <div class="gm-grid">
        <button class="gm-item wide primary" data-a="resume">Resume</button>
        <button class="gm-item wide" data-a="wardrobe">Wardrobe<small>Outfits, avatars, emotes and effects your badges unlock</small></button>
        <button class="gm-item" data-a="map">Map<small>The whole city, with every company</small></button>
        <button class="gm-item" data-a="world">World map<small>Every place on one map: the city, Harbor Park and the zones</small></button>
        <button class="gm-item" data-a="board">Leaderboard<small>Your team's points</small></button>
        <button class="gm-item" data-a="character">Character<small>Change your name and look</small></button>
        <button class="gm-item" data-a="save">Save game<small>Save now, or download a copy</small></button>
        <button class="gm-item" data-a="career">Career<small>Skills, past rounds, drills</small></button>
        <button class="gm-item" data-a="learn">Learning Center<small>Lessons and a guided first round</small></button>
        <button class="gm-item" data-a="settings">Settings<small>Look, sound, Claude, testing</small></button>
        <button class="gm-item wide gm-hints" data-a="hints">${hintsLabel()}</button>
      </div>
      <div class="gm-row">
        <button class="gm-item wide" data-a="hq">Back to HQ</button>
        <button class="gm-item wide danger" data-a="reset">Reset game</button>
      </div>
      <p class="gm-foot">Esc closes this menu. M opens the map.</p>`;
    this.back.append(p);
    this.back.classList.remove('hidden');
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
    this.view = 'map'; this.fromMenu = fromMenu; world.paused = true;
    city.cancelPath?.();
    this.back.innerHTML = '';
    const wrap = el('div', 'gm-map');
    const left = el('div', 'gm-panel gm-mapwrap');
    const park = city.place === 'park';
    left.innerHTML = `<div class="gm-maphead"><span>${park ? 'HARBOR PARK MAP' : 'CITY MAP'}</span><span class="gm-mapbtns"><button class="gm-close" data-a="world" title="Every place on one map">World map</button><button class="gm-close" data-a="close">${fromMenu ? 'Back' : 'Close'}</button></span></div>`;
    const cv = document.createElement('canvas');
    left.append(cv);
    left.append(el('div', 'gm-key', ['weekly', 'played', 'open', 'locked'].map(s => `<span><b style="background:${STATE_COLOR[s]}"></b>${STATE_TEXT[s]}</span>`).join('') + '<span>Tap a company to walk there</span>'));
    const legend = el('div', 'gm-panel gm-legend');
    const cos = labels.filter(l => l.state !== 'hq' && l.state !== 'learn').slice().sort((a, b) => (a.state === 'weekly' ? -1 : b.state === 'weekly' ? 1 : 0) || a.name.localeCompare(b.name));
    const learn = labels.find(l => l.state === 'learn');
    const row = l => `<button class="gm-co st-${l.state}" data-id="${esc(l.id)}"><i style="background:${STATE_COLOR[l.state]}"></i><span>${esc(l.name)}</span><em>${STATE_TEXT[l.state]}${l.tier ? ' · T' + l.tier : ''}</em></button>`;
    // the companies in the other place: tapping one walks you to the tram that goes there
    const away = (city.awayLabels?.() || []).slice().sort((a, b) => (a.state === 'weekly' ? -1 : b.state === 'weekly' ? 1 : 0) || a.name.localeCompare(b.name));
    legend.innerHTML = (learn ? `<button class="gm-co st-learn" data-id="learn"><i style="background:${STATE_COLOR.learn}"></i><span>Learning Center</span><em>Lessons</em></button>` : '') + `<h4>${cos.length} companies${park ? ' in Harbor Park' : ' in the city'}</h4>` + cos.map(row).join('')
      + (away.length ? `<h4 class="gm-away">${away.length} in ${park ? 'the city' : 'Harbor Park'} · by tram</h4>` + away.map(row).join('') : '');
    wrap.append(left, legend);
    this.back.append(wrap);
    this.back.classList.remove('hidden');
    left.querySelector('[data-a="close"]').addEventListener('click', (e) => { e.stopPropagation(); sfx('click'); if (fromMenu) this.open(); else this.close(); });
    // the World Map: the city, the park and the zones round them, on one map (round/worldmap.js)
    left.querySelector('[data-a="world"]').addEventListener('click', (e) => { e.stopPropagation(); sfx('click'); this.close(); bus.emit('hud:worldmap', {}); });
    legend.querySelectorAll('[data-id]').forEach(b => b.addEventListener('click', (e) => { e.stopPropagation(); this.go(b.dataset.id); }));
    // draw at a whole-number scale of the 2px-per-tile base, so pixels stay crisp
    const K = 6;
    cv.width = base.width * K; cv.height = base.height * K;
    const ctx = cv.getContext('2d');
    const layer = document.createElement('canvas'); layer.width = cv.width; layer.height = cv.height;
    const lc = layer.getContext('2d'); lc.imageSmoothingEnabled = false;
    lc.drawImage(base, 0, 0, layer.width, layer.height);
    const s = this.hud.miniScale * K;
    drawLabels(lc, labels, s, { size: 22, full: true });
    const frame = (t) => {
      if (this.view !== 'map') return;
      ctx.drawImage(layer, 0, 0);
      const pl = city.player;
      if (pl) {
        const x = pl.x * s, y = pl.y * s;
        ctx.fillStyle = '#0b0c14'; ctx.beginPath(); ctx.arc(x, y, 13, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = (t % 700) < 450 ? '#ffffff' : '#6fb7e8'; ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fill();
        ctx.font = `bold 20px ${pixelFont()}`; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
        ctx.lineWidth = 5; ctx.strokeStyle = '#0b0c14'; ctx.strokeText('YOU', x, y - 15); ctx.fillStyle = '#ffffff'; ctx.fillText('YOU', x, y - 15);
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
const RANK = { weekly: 0, hq: 1, open: 2, played: 3, locked: 4 };
const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

// Company names on a map canvas, each on a small dark plate so it reads over any colour.
// s = canvas pixels per world pixel; opts.size = font size in canvas pixels.
// full: the whole name, wrapped to fit inside its own building (the full map).
// otherwise: the first word, placed above or below its building wherever it doesn't cover another name (the minimap).
// Labels: {name, short, x, y, w, top, bottom, state}. Busy spots go to this week's company first.
export function drawLabels(ctx, labels, s, opts) {
  const { size } = opts; const full = !!opts.full;
  const font = full ? pixelFont() : SANS;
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
          cands.push({ lines, fs, w, h, y: (top + bottom) / 2 - h / 2 });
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
    let pick = null, least = Infinity;
    for (const c of cands) {
      const x = Math.max(pad, Math.min(CW - c.w - pad, cx - c.w / 2));
      const y = Math.max(pad, Math.min(CH - c.h - pad, c.y));
      const r = { x: x - pad, y: y - pad, w: c.w + pad * 2, h: c.h + pad * 2 };
      const n = placed.reduce((a, p) => a + (hit(r, p) ? 1 : 0), 0);
      if (n === 0) { pick = { ...c, x, y, r }; break; }
      if (n < least) { least = n; pick = { ...c, x, y, r }; }
    }
    if (!pick) continue;
    placed.push(pick.r);
    ctx.fillStyle = full ? 'rgba(11,12,20,.66)' : 'rgba(11,12,20,.82)';
    ctx.fillRect(Math.round(pick.r.x), Math.round(pick.r.y), Math.round(pick.r.w), Math.round(pick.r.h));
    ctx.font = `bold ${pick.fs}px ${font}`; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillStyle = l.state === 'locked' ? '#b9b6c6' : STATE_COLOR[l.state] || '#f4f1e8';
    pick.lines.forEach((t, i) => ctx.fillText(t, Math.round(pick.x + pick.w / 2), Math.round(pick.y + i * (pick.fs + 1) + 1)));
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
