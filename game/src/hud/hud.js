// DOM HUD over the canvas: week marker, clock, buttons, minimap, door prompt, off-screen arrow, touch joystick,
// toasts and the iris transition. Emits `hud:notes`, `hud:menu`, `hud:sound`, `hud:music` on the bus. The game menu and
// full map live in gamemenu.js.
import { uiK, uiW, uiH, rectOf } from '../ui/scale.js';
import { bus } from '../bus.js';
import { world } from '../world/state.js';
import { isoWeek, store } from '../world/util.js';
import { isMuted, setMuted, isMusicOn, setMusic, sfx } from '../audio/audio.js';
import { GameMenu } from './gamemenu.js';
import { cityMiniLater, drawExits, drawWay, drawYou } from '../world/minimap.js';
import { mapTint } from '../world/mood.js';
import { startJourney } from '../world/journey.js';
import { speech, spriteAnchor, canvasBounds } from './speech.js';
import { icon, glyph, readingTime } from '../ui/ui.js';
import './hud.css';

// the small map at this hour, before the marks and you go on top: by night it is not the brightest thing on the screen
function hourOn(ctx, w, h) { const d = world.darkness || 0; if (d < 0.02) return; ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = `rgb(${mapTint(d, world.sky)})`; ctx.fillRect(0, 0, w, h); ctx.globalCompositeOperation = 'source-over'; }
// 'E / ENTER TO RIDE' and 'TAP TO RIDE' are both Ride
const verbOf = (key) => { const v = String(key || '').replace(/^(E \/ ENTER|E|TAP)\b/, '').replace(/^ TO /, '').trim() || 'ENTER'; return v.charAt(0) + v.slice(1).toLowerCase(); };
const ACT_ICON = { talk: 'chat', read: 'eye', look: 'eye', ride: 'tram', leave: 'exit', wire: 'plug', sort: 'cards', load: 'cards', pick: 'cards', draw: 'pad', write: 'pad', play: 'play', try: 'play', practice: 'play' };
// 'E TO TALK' -> the E key and Talk; 'TAP TO TALK' -> Tap to talk
function keyHTML(key) {
  const say = (t) => t.charAt(0).toUpperCase() + t.slice(1).toLowerCase();
  const tap = /^TAP/.test(key), verb = verbOf(key);
  return tap ? esc(say(key)) : `<kbd class="ui-key">E</kbd>${esc(verb)}`;
}

const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// a div that acts as a button: reachable by keyboard, pressed with Enter or Space
function asButton(d, label) {
  d.tabIndex = 0; d.setAttribute('role', 'button'); d.setAttribute('aria-label', label);
  d.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); d.click(); } });
}

// a small picture that says what kind of message it is, before it is read
const TOAST_ICON = [[/^Walking /, 'walk'], [/^(Game saved|Saved)/, 'good'], [/is locked|opens at tier|still covered/, 'lock'], [/^Can't|not allowed|blocks saving|can't be saved/i, 'warn'], [/town is happier/, 'sun']];
const IRIS_SHUT = 70, IRIS_OPEN = 130; // the wipe between places, in ms: long enough to see, too short to wait for
export class Hud {
  constructor(root) {
    this.root = root;
    // top-left
    this.tl = el('div', 'bar tl city-only');
    this.panel = el('div', 'hud-panel hud-hit');
    this.week = el('button', 'weekly', ''); this.week.type = 'button';
    this.week.dataset.tip = 'Show me the way';
    this.week.addEventListener('click', () => { sfx('click'); if (world.mode === 'zone' && world.city?.weeklyCo) startJourney({ id: world.city.weeklyCo.id }); else bus.emit('hud:locate', {}); });
    this.week.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.panel.append(this.week);
    this.tl.append(this.panel);
    // top-right
    this.tr = el('div', 'bar tr');
    const row = el('div', 'row');
    this.clock = el('div', 'clock', `<span class="sky"></span><span class="t">--:--</span><em class="season"></em>`);
    // the notebook belongs to a round, and a round has its own bar; on the street N and this button open your career
    this.bNotes = this.button('Career', 'brief', () => bus.emit('hud:notes', {}), 'Career (N)');
    this.bMenu = this.button('Game menu', 'menu', () => this.gameMenu.toggle(), 'Menu (Esc)');
    this.bSound = this.button('Sound', 'sound', () => this.toggleSound());
    this.bMusic = this.button('Music', 'music', () => this.toggleMusic());
    this.bMap = this.button('Small map', 'map', () => this.toggleMap());
    this.bFull = this.button('Full screen', 'full', () => this.toggleFull());
    for (const b of [this.bMusic, this.bMap, this.bFull]) b.classList.add('lite');
    this.mood = el('button', 'mood', '<span class="lbl">Town</span><b>...</b><span class="mbar"><i></i></span>'); this.mood.type = 'button';
    this.mood.addEventListener('click', (e) => { e.stopPropagation(); sfx('click'); if (this.moodInfo) this.toast(this.moodInfo, 4200); });
    this.mood.addEventListener('pointerdown', (e) => e.stopPropagation());
    const now = el('div', 'hud-now'); now.append(this.clock, this.mood); this.panel.append(now);
    row.append(this.bNotes, this.bMenu, this.bSound, this.bMusic, this.bMap);
    if (document.fullscreenEnabled && !world.touch) row.append(this.bFull);
    this.mini = el('div', 'minimap city-only hud-hit');
    this.miniCanvas = document.createElement('canvas');
    this.mini.append(this.miniCanvas);
    this.mini.dataset.tip = 'City map (M)'; asButton(this.mini, 'Open the city map');
    this.mini.addEventListener('click', (e) => { e.stopPropagation(); sfx('click'); this.gameMenu.openMap(false); });
    this.mini.addEventListener('pointerdown', (e) => e.stopPropagation());
    // a side zone's own small map (Zone.js builds it): same corner, opens the World Map
    this.zmini = el('div', 'zmini city-only hud-hit');
    this.zminiCanvas = document.createElement('canvas');
    this.zminiTitle = document.createElement('b'); this.zminiTitle.className = 'pix';
    this.zmini.append(this.zminiCanvas, this.zminiTitle);
    this.zmini.dataset.tip = 'World map'; asButton(this.zmini, 'Open the world map');
    this.zmini.addEventListener('click', (e) => { e.stopPropagation(); sfx('click'); bus.emit('hud:worldmap', {}); });
    this.zmini.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.tr.append(row, this.mini, this.zmini);
    // prompt, arrow, joystick, action button, toast, iris, tag, hint
    this.prompt = el('div', 'prompt hidden hud-hit city-only');
    this.prompt.addEventListener('pointerdown', (e) => { e.stopPropagation(); bus.emit('hud:interact', {}); });
    this.arrow = el('div', 'arrow hidden city-only', '<div class="a"></div>'); this.arrowName = el('b', 'arrow-n hidden city-only');
    this.joy = el('div', 'joy hidden hud-hit city-only', '<i class="u"></i><i class="d"></i><i class="l"></i><i class="r"></i><div class="knob"></div>');
    this.act = el('button', 'act hud-hit city-only', `${icon('door')}<span>Enter</span>`); this.act.type = 'button';
    this.act.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); bus.emit('hud:interact', {}); });
    this.toastEl = el('div', 'toast'); this.toastEl.setAttribute('role', 'status');
    this.irisEl = el('div', 'iris');
    this.tagEl = el('div', 'tag canvas-only', '');
    this.hintEl = el('div', 'hint city-only', '');
    root.append(this.tl, this.tr, this.prompt, this.arrow, this.arrowName, this.joy, this.act, this.toastEl, this.tagEl, this.hintEl, this.irisEl);
    this.joyState = { x: 0, y: 0, mag: 0, active: false };
    if (world.touch) this.setupJoystick();
    this.syncButtons();
    this.setMap(world.minimap);
    this.gameMenu = new GameMenu(this);
    bus.on('hud:gamemenu', () => this.gameMenu.open());
    bus.on('hud:togglesound', () => this.toggleSound());
    bus.on('hud:togglemusic', () => this.toggleMusic());
    bus.on('hud:togglemap', () => this.toggleMap());
    bus.on('hud:togglefull', () => this.toggleFull());
    this.miniLabels = [];
  }
  button(title, ic, fn, tip = title) {
    const b = el('button', 'btn hud-hit', icon(ic) || glyph(ic, { size: 24 }));
    b.type = 'button'; b.setAttribute('aria-label', title); b.dataset.tip = tip;
    b.addEventListener('click', (e) => { e.stopPropagation(); sfx('click'); fn(); if (e.detail) b.blur(); }); // after a click the keys walk again; from the keyboard the button keeps its place
    b.addEventListener('pointerdown', (e) => e.stopPropagation());
    return b;
  }
  // the round button on a touch screen says what it will do
  setAct(verb) {
    if (this._act === verb) return; this._act = verb;
    const ic = ACT_ICON[verb.toLowerCase().split(' ')[0]] || 'door';
    this.act.innerHTML = `${icon(ic)}<span>${esc(verb.split(' ').slice(0, 2).join(' '))}</span>`;
  }
  setIcons() {} // the buttons carry the shared icon set (src/ui); kept for Boot.js
  syncButtons() {
    const m = isMuted(), mus = isMusicOn();
    this.bSound.innerHTML = icon(m ? 'mute' : 'sound'); this.bSound.classList.toggle('off', m);
    this.bSound.setAttribute('aria-pressed', String(!m)); this.bSound.dataset.tip = m ? 'Sound is off' : 'Sound is on';
    this.bMusic.innerHTML = icon(mus ? 'music' : 'music_off'); this.bMusic.classList.toggle('off', !mus);
    this.bMusic.setAttribute('aria-pressed', String(mus)); this.bMusic.dataset.tip = mus ? 'Music is on' : 'Music is off';
  }
  toggleSound() { setMuted(!isMuted()); world.muted = isMuted(); this.syncButtons(); bus.emit('hud:sound', { on: !isMuted() }); }
  toggleMusic() { setMusic(!isMusicOn()); world.music = isMusicOn(); this.syncButtons(); bus.emit('hud:music', { on: isMusicOn() }); }
  setMap(on) { world.minimap = on; store.set('fdeg2.world.minimap', on); this.mini.classList.toggle('hidden', !on); this.zmini?.classList.toggle('hidden', !on); this.bMap.classList.toggle('off', !on); this.bMap.setAttribute('aria-pressed', String(!!on)); this.bMap.dataset.tip = `Small map is ${on ? 'on' : 'off'}`; }
  toggleMap() { this.setMap(!world.minimap); }
  toggleFull() {
    try {
      if (document.fullscreenElement) document.exitFullscreen?.();
      else document.documentElement.requestFullscreen?.().catch(() => this.toast('Fullscreen is not allowed here.'));
    } catch (e) { this.toast('Fullscreen is not allowed here.'); }
  }
  setPlaceholderTag(text) { this.tagEl.textContent = text || ''; }
  // Town mood chip: m from core/town.js townMood(). rose: flash it once.
  setMood(m, rose = false) {
    if (!m || !this.mood) return;
    const col = m.score >= 80 ? '#7ed08a' : m.score >= 60 ? '#b8d66f' : m.score >= 40 ? '#f2c14e' : m.score >= 20 ? '#f0905f' : '#d9534a';
    this.mood.querySelector('b').textContent = m.label;
    const bar = this.mood.querySelector('.mbar i'); bar.style.width = m.score + '%'; bar.style.background = col;
    this.moodInfo = m.helped ? `Town mood ${m.score} of 100. You've helped ${m.helped} of ${m.total} businesses (${m.fixed} fixed). Finish engagements to cheer the town up.`
      : `Town mood ${m.score} of 100. People are unhappy with the businesses in town. Finish an engagement to start turning that around.`;
    this.mood.setAttribute('aria-label', this.moodInfo); this.mood.dataset.tip = this.moodInfo;
    this.mood.dataset.score = String(m.score);
    if (rose) { this.mood.classList.remove('up'); void this.mood.offsetWidth; this.mood.classList.add('up'); }
  }
  // away: how to get there when this week's company stands in the other place (Harbor Park or the city)
  setWeekly(co, away = '') {
    const wk = isoWeek();
    this.week.innerHTML = `${icon(co ? 'flag' : 'calendar')}<span class="lbl${away ? ' away' : ''}">Week ${wk}${away ? ', by tram' : co ? ', your client' : ''}</span><b>${co ? esc(co.company) : 'No client yet'}</b>`;
    this.week.dataset.tip = away || (co ? `${co.company}: show me the way` : '');
  }
  setClock(d, dark, season = '') {
    const hh = d.getHours(), mm = d.getMinutes();
    let txt;
    try { txt = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); } catch (e) { txt = `${hh}:${String(mm).padStart(2, '0')}`; }
    const span = this.clock.querySelector('.t'); if (span.textContent !== txt) span.textContent = txt;
    const sky = dark > 0.4 ? 'moon' : 'sun'; if (this._sky !== sky) { this._sky = sky; this.clock.querySelector('.sky').innerHTML = icon(sky); }
    const em = this.clock.querySelector('em'); if (em && em.textContent !== season) em.textContent = season;
  }
  showPrompt(x, y, info, yBelow) {
    const key = info.key || (world.touch ? 'TAP TO ENTER' : 'E / ENTER');
    const html = `<div class="nm">${esc(info.title)}</div><div class="st ${info.cls || ''}">${esc(info.status)}</div>` + (info.locked ? '' : `<span class="key">${keyHTML(key)}</span>`);
    if (this._ph !== html) { this.prompt.innerHTML = html; this._ph = html; }
    const K = uiK(); x /= K; y /= K; if (yBelow != null) yBelow /= K; // from the page to the interface's own pixels
    // keep the bubble on screen: below the HUD row and inside the side edges
    const pw = this.prompt.offsetWidth || 180, ph = this.prompt.offsetHeight || 60;
    const vw = this.root.clientWidth || window.innerWidth;
    x = Math.max(pw / 2 + 6, Math.min(vw - pw / 2 - 6, x));
    // no room above the sign: hang the bubble under the player instead of covering the sign
    // the same where the bubble would lie on the small map, the week panel or a button: those stay in reach of a tap
    const boxes = this.panelBoxes(), clear = (cx, top) => !boxes.some(b => cx - pw / 2 < b.right + 3 && cx + pw / 2 > b.left - 3 && top < b.bottom + 3 && top + ph > b.top - 3);
    const below = yBelow != null && (y < ph + 88 || !clear(x, y - ph));
    this.prompt.classList.toggle('below', below);
    if (below) y = Math.min((this.root.clientHeight || window.innerHeight) - ph - 8, yBelow); // and never past the bottom edge
    else y = Math.max(ph + 88, y);
    for (const x0 = x, n = below ? 0 : ph; !clear(x, y - n) && x > pw / 2 + 6 && x0 - x < 260;) x = Math.max(pw / 2 + 6, x - 6); // still under one: aside, towards the open middle
    this.prompt.style.left = Math.round(x) + 'px'; this.prompt.style.top = Math.round(y) + 'px';
    this.prompt.classList.remove('hidden');
    this.hintEl.classList.remove('show'); // the bubble says what to do; don't stack the two
    this.act.classList.toggle('show', world.touch && !info.locked);
    this.setAct(verbOf(key));
  }
  hidePrompt() { this.prompt.classList.add('hidden'); this.act.classList.remove('show'); }
  // Where the HUD's own boxes, and the round's offers at the foot of the street, are on the screen, looked up a few times a second.
  panelBoxes() {
    const t = performance.now(); if (this._boxes && t - this._boxT < 300) return this._boxes;
    this._boxT = t;
    return (this._boxes = [...this.root.querySelectorAll('.hud-panel, .btn, .minimap, .zmini'), ...document.querySelectorAll('#round .rd-float > *')].map(rectOf).filter(r => r.width && r.height));
  }
  // name: what it points at, on a small plate on the inner side of it (left out where that would lie on something)
  setArrow(x, y, angle, name = '') {
    if (x == null) { this.arrow.classList.add('hidden'); this.arrowName.classList.add('hidden'); return; }
    this.arrow.classList.remove('hidden'); x /= uiK(); y /= uiK();
    // never on top of a panel, a button, the small map or the door bubble: it slides in along its own line until clear
    const boxes = this.prompt.classList.contains('hidden') ? this.panelBoxes() : [...this.panelBoxes(), rectOf(this.prompt)];
    const on = () => boxes.some(b => x > b.left - 27 && x < b.right + 27 && y > b.top - 27 && y < b.bottom + 27);
    for (let i = 0; i < 90 && on(); i++) { x -= Math.cos(angle) * 5; y -= Math.sin(angle) * 5; }
    this.arrow.style.left = Math.round(x) + 'px'; this.arrow.style.top = Math.round(y) + 'px';
    this.arrow.style.transform = `rotate(${angle + Math.PI / 2}rad)`;
    const n = this.arrowName, c = Math.cos(angle), beside = Math.abs(c) > 0.5; if (this.arrowText !== name) { this.arrowText = name; n.textContent = name; this.arrowW = 0; }
    n.classList.toggle('hidden', !name); if (!name) return;
    this.arrowW ||= n.offsetWidth; const w = this.arrowW / 2, nx = x - (beside ? Math.sign(c) * (w + 19) : 0), ny = y - (beside ? 0 : Math.sign(Math.sin(angle)) * 27);
    n.style.transform = `translate(${Math.round(nx - w)}px, ${Math.round(ny - 11)}px)`; n.classList.toggle('off', boxes.some(b => nx + w > b.left - 4 && nx - w < b.right + 4 && ny + 11 > b.top - 4 && ny - 11 < b.bottom + 4));
  }
  // A line someone in the world says: a speech bubble beside them (scene, sprite), not the bottom toast. The bottom
  // is for game information only.
  say(scene, sprite, { key, name, text, ms, topPad, tone, near } = {}) {
    return this.speech.say({ key: key || name, name, text, ms, tone, near, speaker: key, reduced: !!world.reducedMotion,
      anchor: spriteAnchor(scene, sprite), bounds: canvasBounds(scene, topPad ?? (document.body.classList.contains('in-round') ? 0 : 52)) });
  }
  get speech() { return speech(); }
  hush(key) { if (this.speech) { if (key) this.speech.close(key, true); else this.speech.clear(); } }
  toast(text, ms = 2600) {
    const ic = TOAST_ICON.find(([re]) => re.test(text))?.[1];
    this.toastEl.innerHTML = `${ic ? icon(ic) || glyph(ic) : ''}<span>${esc(text)}</span>`; this.toastEl.classList.add('show');
    clearTimeout(this._tt); this._tt = setTimeout(() => this.toastEl.classList.remove('show'), Math.max(ms, readingTime(text)));
  }
  hint(text, ms = 5000) {
    this.hintEl.textContent = text; this.hintEl.classList.add('show');
    clearTimeout(this._ht); this._ht = setTimeout(() => this.hintEl.classList.remove('show'), ms);
  }
  // iris: close to a point (screen px) or open from it. Returns a promise.
  iris(mode, cx, cy, ms = mode === 'close' ? IRIS_SHUT : IRIS_OPEN) {
    const elx = this.irisEl;
    const K = uiK(), W = uiW(), H = uiH();
    cx = cx == null ? W / 2 : cx / K; cy = cy == null ? H / 2 : cy / K;
    const maxR = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) + 4;
    const fast = world.reducedMotion;
    if (mode === 'open' && !this.irisClosed) return Promise.resolve();
    this.irisClosed = mode === 'close';
    elx.classList.add('on');
    return new Promise((res) => {
      const t0 = performance.now();
      const dur = fast ? Math.min(ms, 80) : ms;
      const frame = (t) => {
        const k = Math.min(1, (t - t0) / dur);
        const e = mode === 'close' ? k * k : 1 - (1 - k) * (1 - k); // most of the picture shows most of the time
        const r = mode === 'close' ? maxR * (1 - e) : maxR * e;
        if (fast) elx.style.background = `rgba(8,8,14,${mode === 'close' ? e : 1 - e})`;
        else elx.style.background = `radial-gradient(circle at ${cx}px ${cy}px, transparent ${Math.max(0, r - 1)}px, #08080e ${r}px)`;
        if (k < 1) requestAnimationFrame(frame);
        else { if (mode === 'open') { elx.style.background = 'transparent'; elx.classList.remove('on'); } res(); }
      };
      requestAnimationFrame(frame);
    });
  }
  // ---------------- minimap
  initMinimap(baseCanvas, scale) {
    this.miniBase = baseCanvas;
    if (scale) this.miniScale = scale;
    this.miniLayer = null;
  }
  // Company names for the minimap and the full map: [{id, name, short, x, y, w, state, tier}] in world pixels.
  setMinimapLabels(labels) { this.miniLabels = labels || []; this.miniLayer = null; }
  // The painting (world/minimap.js) at the screen's real pixel size, so the little buildings and names stay sharp. It is
  // painted once the city is up and running; until then, and if it ever fails, the plain base map shows.
  miniLayerFor(cw, ch) {
    const L = this.miniLayer; if (L && L.width === cw && L.height === ch) return L;
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = false; ctx.drawImage(this.miniBase, 0, 0, cw, ch);
    this.miniLayer = c;
    const css = this.miniCanvas.clientWidth || 200, place = world.city?.place === 'park' ? 'park' : 'city';
    const idle = window.requestIdleCallback || ((f) => setTimeout(f, 60)), paint = async () => {
      if (world.mode === 'transition' && this.miniLayer === c) { setTimeout(() => idle(paint, { timeout: 350 }), 200); return; } // not while the tram pulls in
      if (this.miniLayer !== c) return; // the season or your progress changed meanwhile: a newer one is on its way
      try { const m = await cityMiniLater(place, cw, cw / css, css >= 120); if (this.miniLayer !== c) return; ctx.clearRect(0, 0, cw, ch); ctx.drawImage(m.cv, 0, 0, cw, ch); this.miniNames = m; } catch (e) { console.warn('[hud] minimap', e); }
    };
    idle(paint, { timeout: 350 });
    return c;
  }
  drawMinimap(scale, player, markers, t) {
    if (!this.miniBase || !world.minimap) return;
    if (scale) this.miniScale = scale;
    const css = this.miniCanvas.clientWidth, cssH = this.miniCanvas.clientHeight;
    if (!css) return;
    const dpr = Math.max(2, Math.min(4, (window.devicePixelRatio || 1) * uiK()));
    const cw = Math.round(css * dpr), ch = Math.round(cssH * dpr);
    const c = this.miniCanvas;
    if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; }
    const s = this.miniScale * (cw / this.miniBase.width), ctx = c.getContext('2d'), u = dpr; // u: one CSS pixel
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.miniLayerFor(cw, ch), 0, 0); hourOn(ctx, cw, ch);
    for (const m of markers) { // the buildings show the rest: only this week's door gets a mark, with a ring that blinks
      if (!m.weekly) continue;
      const x = Math.round(m.x * s), y = Math.round(m.y * s);
      ctx.fillStyle = '#1b1726'; ctx.fillRect(x - 3 * u, y - 4 * u, 6 * u, 6 * u); ctx.fillStyle = '#f2c14e'; ctx.fillRect(x - 2 * u, y - 3 * u, 4 * u, 4 * u);
      if (world.reducedMotion || t % 800 < 500) { ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = u; ctx.strokeRect(x - 5.5 * u, y - 6.5 * u, 11 * u, 11 * u); }
    }
    drawWay(ctx, player, world.city?.path, s, u);
    drawYou(ctx, Math.round(player.x * s), Math.round(player.y * s), u, world.city?.facing, t, world.reducedMotion);
  }
  // ---------------- a side zone's small map
  // base: the zone drawn at a few pixels a tile (or null when there is none: inside a business, up the Spire);
  // exits: [{ x, y, edge, label, tram }] in tiles, painted once with the base.
  initZoneMap(base, opts = {}) {
    this.zBase = base; this.zScale = opts.scale || 1; this.zExits = opts.exits || []; this.zLayer = null;
    this.zminiTitle.textContent = opts.title || '';
    this.zmini.classList.toggle('ready', !!base);
  }
  zLayerFor(cw, ch) {
    if (this.zLayer && this.zLayer.width === cw && this.zLayer.height === ch) return this.zLayer;
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.zBase, 0, 0, cw, ch);
    const u = cw / (this.zminiCanvas.clientWidth || 240);
    try { drawExits(ctx, world.zone?.zoneId, this.zExits, this.zScale * cw / this.zBase.width, u); } catch (e) { console.warn('[hud] zone map', e); }
    this.zLayer = c;
    return c;
  }
  // player: in zone pixels; markers: [{ x, y, color }] in zone pixels (doors and people to talk to)
  drawZoneMap(player, markers, t) {
    if (!this.zBase || !world.minimap) return;
    const css = this.zminiCanvas.clientWidth, cssH = this.zminiCanvas.clientHeight;
    if (!css) return;
    const dpr = Math.max(2, Math.min(4, (window.devicePixelRatio || 1) * uiK()));
    const cw = Math.round(css * dpr), ch = Math.round(cssH * dpr), c = this.zminiCanvas;
    if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; this.zLayer = null; }
    const s = this.zScale * (cw / this.zBase.width) / 16, u = dpr;
    const ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.zLayerFor(cw, ch), 0, 0); hourOn(ctx, cw, ch);
    for (const m of markers) {
      const x = Math.round(m.x * s), y = Math.round(m.y * s);
      ctx.fillStyle = '#0b0c14'; ctx.fillRect(x - 3 * u, y - 3 * u, 6 * u, 6 * u);
      ctx.fillStyle = m.color; ctx.fillRect(x - 2 * u, y - 2 * u, 4 * u, 4 * u);
    }
    drawYou(ctx, Math.round(player.x * s), Math.round(player.y * s), u, world.zone?.facing, t, world.reducedMotion);
  }
  // ---------------- joystick
  setupJoystick() {
    this.joy.classList.remove('hidden');
    const knob = this.joy.querySelector('.knob');
    let id = null, cx = 0, cy = 0;
    const R = 50;
    const move = (e) => {
      if (e.pointerId !== id) return;
      let dx = e.clientX / uiK() - cx, dy = e.clientY / uiK() - cy;
      const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      const mag = Math.min(1, d / R);
      this.joyState = { x: dx / R, y: dy / R, mag, active: true, run: mag > 0.92 };
      this.joy.classList.toggle('run', mag > 0.92); this.joy.classList.add('on');
    };
    const end = (e) => {
      if (e.pointerId !== id) return;
      this.resetJoy();
    };
    // let go whenever the drag can no longer end normally: capture lost (the stick was hidden mid-drag, a round
    // opened over it), the window lost focus or the page was hidden (world/held.js calls this too)
    this.resetJoy = () => {
      id = null;
      knob.style.transform = ''; this.joy.classList.remove('run', 'on');
      this.joyState = { x: 0, y: 0, mag: 0, active: false };
    };
    this.joy.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      const r = rectOf(this.joy); cx = r.left + r.width / 2; cy = r.top + r.height / 2;
      id = e.pointerId; try { this.joy.setPointerCapture(id); } catch (_) {}
      move(e);
    });
    this.joy.addEventListener('pointermove', move);
    this.joy.addEventListener('pointerup', end);
    this.joy.addEventListener('pointercancel', end);
    this.joy.addEventListener('lostpointercapture', end);
  }
}
