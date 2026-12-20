// DOM HUD over the canvas: week marker, clock, buttons, minimap, door prompt, off-screen arrow, touch joystick,
// toasts and the iris transition. Emits `hud:notes`, `hud:menu`, `hud:sound`, `hud:music` on the bus. The game menu and
// full map live in gamemenu.js.
import { bus } from '../bus.js';
import { world } from '../world/state.js';
import { isoWeek, store } from '../world/util.js';
import { isMuted, setMuted, isMusicOn, setMusic, sfx } from '../audio/audio.js';
import { GameMenu, drawLabels } from './gamemenu.js';
import { speech, spriteAnchor, canvasBounds } from './speech.js';

const CSS = `
#hud { --u: 1px; }
#hud .bar { position: absolute; display: flex; gap: 6px; align-items: center; }
#hud .tl { top: max(8px, env(safe-area-inset-top)); left: max(8px, env(safe-area-inset-left)); flex-direction: column; align-items: flex-start; }
#hud .tr { top: max(8px, env(safe-area-inset-top)); right: max(8px, env(safe-area-inset-right)); flex-direction: column; align-items: flex-end; }
#hud .row { display: flex; gap: 6px; align-items: center; }
#hud .chip { background: rgba(20,21,31,.86); border: 2px solid #0b0c14; box-shadow: inset 0 0 0 2px #3a3c5c, 0 3px 0 rgba(0,0,0,.35);
  color: var(--ink); padding: 6px 9px; font-size: 11px; letter-spacing: .5px; line-height: 1.2; border-radius: 3px; white-space: nowrap; }
#hud .chip b { color: var(--accent); font-weight: 700; }
#hud .weekly { cursor: pointer; max-width: min(calc(100vw - 250px), 380px); overflow: hidden; text-overflow: ellipsis; }
#hud .weekly .lbl { color: var(--ink-dim); }
#hud .btn { width: 36px; height: 36px; display: grid; place-items: center; padding: 0; cursor: pointer; background: rgba(20,21,31,.86);
  border: 2px solid #0b0c14; box-shadow: inset 0 0 0 2px #3a3c5c, 0 3px 0 rgba(0,0,0,.35); border-radius: 3px; color: var(--ink); font-family: var(--pixel); font-size: 10px; }
#hud .btn:active { transform: translateY(2px); box-shadow: inset 0 0 0 2px #3a3c5c, 0 1px 0 rgba(0,0,0,.35); }
#hud .btn:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
#hud .btn img, #hud .btn canvas { width: 24px; height: 24px; image-rendering: pixelated; }
#hud .btn.off { opacity: .55; }
#hud .clock { display: flex; gap: 6px; align-items: center; }
#hud .clock i { width: 10px; height: 10px; display: inline-block; border-radius: 50%; background: #f2c14e; box-shadow: 0 0 0 2px #0b0c14; }
#hud .clock em { font-style: normal; color: var(--ink-dim); font-size: .9em; }
#hud .clock em:empty { display: none; }
#hud .clock i.moon { background: #dfe6ff; box-shadow: inset -3px -1px 0 #9aa4d0, 0 0 0 2px #0b0c14; }
#hud .minimap { position: relative; padding: 4px; cursor: pointer; }
#hud .minimap canvas { display: block; image-rendering: pixelated; width: 240px; height: 183px; }
#hud .minimap.hidden { display: none; }
#hud .zmini { position: relative; padding: 4px; cursor: pointer; display: none; }
body.in-zone #hud .zmini.ready:not(.hidden) { display: block; }
#hud .zmini canvas { display: block; width: 240px; height: 168px; }
#hud .zmini b { position: absolute; left: 8px; bottom: 6px; font-size: 9px; color: #fbf7ef; text-shadow: 0 1px 0 #0b0c14, 1px 0 0 #0b0c14, -1px 0 0 #0b0c14, 0 -1px 0 #0b0c14; pointer-events: none; }
@media (max-width: 520px) { #hud .minimap canvas { width: 144px; height: 110px; } #hud .zmini canvas { width: 144px; height: 101px; } #hud .zmini b { font-size: 8px; }
  #hud .btn { width: 34px; height: 34px; } #hud .chip { font-size: 10px; padding: 5px 7px; } }
#hud .prompt { position: absolute; transform: translate(-50%, -100%); min-width: 150px; max-width: 260px; text-align: center; cursor: pointer;
  background: #f4f1e8; color: #1d1a24; border: 2px solid #0b0c14; box-shadow: 0 4px 0 rgba(0,0,0,.35), inset 0 -3px 0 #d8d2c0;
  padding: 8px 10px 9px; border-radius: 4px; font-size: 11px; line-height: 1.35; transition: opacity .12s; }
#hud .prompt::after { content: ''; position: absolute; left: 50%; bottom: -8px; margin-left: -6px; border: 6px solid transparent; border-top-color: #0b0c14; border-bottom: 0; }
#hud .prompt .nm { font-weight: 700; font-size: 12px; }
#hud .prompt .st { margin-top: 3px; color: #4a4560; }
#hud .prompt .st.ok { color: #2f7a4f; } #hud .prompt .st.lock { color: #9a3a33; } #hud .prompt .st.done { color: #3a5fa8; }
#hud .prompt .key { display: inline-block; margin-top: 5px; padding: 2px 6px; background: #1d1a24; color: #f4f1e8; border-radius: 3px; font-size: 10px; }
#hud .prompt.hidden { opacity: 0; pointer-events: none; }
#hud .prompt:not(.hidden) { animation: hud-pop .18s steps(4) both; }
#hud .prompt.below { transform: translate(-50%, 0); }
#hud .prompt.below::after { bottom: auto; top: -8px; border-top-color: transparent; border-bottom: 6px solid #0b0c14; border-top: 0; }
#hud .prompt .key { animation: hud-blink 1.1s steps(2) infinite; }
@media (prefers-reduced-motion: reduce) { #hud .prompt, #hud .prompt .key, #hud .act.show { animation: none !important; } }
@keyframes hud-pop { from { opacity: 0; margin-top: 6px; } to { opacity: 1; margin-top: 0; } }
@keyframes hud-blink { 50% { background: #3a3446; } }
#hud .arrow { position: absolute; width: 34px; height: 34px; margin: -17px 0 0 -17px; pointer-events: none; display: grid; place-items: center; }
#hud .arrow .a { width: 0; height: 0; border-left: 10px solid transparent; border-right: 10px solid transparent; border-bottom: 16px solid #f2c14e;
  filter: drop-shadow(0 0 0 #0b0c14) drop-shadow(2px 0 0 #0b0c14) drop-shadow(-2px 0 0 #0b0c14) drop-shadow(0 2px 0 #0b0c14); }
#hud .arrow.hidden { display: none; }
#hud .joy { position: absolute; left: max(18px, env(safe-area-inset-left)); bottom: max(22px, env(safe-area-inset-bottom)); width: 124px; height: 124px;
  border-radius: 50%; touch-action: none;
  background: radial-gradient(circle, rgba(11,12,20,.10) 0 38%, rgba(11,12,20,.42) 39% 64%, rgba(11,12,20,.55) 65% 100%);
  border: 3px solid rgba(11,12,20,.75); box-shadow: inset 0 0 0 2px rgba(244,241,232,.22), 0 3px 0 rgba(0,0,0,.3); }
#hud .joy i { position: absolute; width: 0; height: 0; border: 6px solid transparent; opacity: .55; pointer-events: none; }
#hud .joy i.u { left: 50%; top: 9px; margin-left: -6px; border-bottom: 8px solid #f4f1e8; border-top: 0; }
#hud .joy i.d { left: 50%; bottom: 9px; margin-left: -6px; border-top: 8px solid #f4f1e8; border-bottom: 0; }
#hud .joy i.l { top: 50%; left: 9px; margin-top: -6px; border-right: 8px solid #f4f1e8; border-left: 0; }
#hud .joy i.r { top: 50%; right: 9px; margin-top: -6px; border-left: 8px solid #f4f1e8; border-right: 0; }
#hud .joy .knob { position: absolute; left: 50%; top: 50%; width: 54px; height: 54px; margin: -27px 0 0 -27px; border-radius: 50%;
  background: radial-gradient(circle at 38% 34%, #fffaf0 0 22%, #f4f1e8 23% 58%, #d8d2c0 59%);
  border: 3px solid #0b0c14; box-shadow: inset 0 -5px 0 rgba(0,0,0,.16), 0 4px 0 rgba(0,0,0,.35); transition: background .12s; }
#hud .joy.on .knob { box-shadow: inset 0 -3px 0 rgba(0,0,0,.16), 0 2px 0 rgba(0,0,0,.35); }
#hud .joy.run .knob { background: radial-gradient(circle at 38% 34%, #fff1c2 0 22%, #f2c14e 23% 58%, #c9952a 59%); }
#hud .joy.run { border-color: #f2c14e; }
#hud .joy.hidden { display: none; }
#hud .act { position: absolute; right: max(22px, env(safe-area-inset-right)); bottom: max(36px, env(safe-area-inset-bottom)); width: 70px; height: 70px; border-radius: 50%;
  background: radial-gradient(circle at 38% 32%, #fff1c2 0 18%, #f2c14e 19% 60%, #c9952a 61%); color: #1d1a24; border: 3px solid #0b0c14;
  box-shadow: 0 5px 0 rgba(0,0,0,.4), inset 0 -4px 0 rgba(0,0,0,.15); font-family: var(--pixel); font-size: 12px; display: none; place-items: center; }
#hud .act.show { display: grid; animation: hud-act 1.4s ease-in-out infinite; }
#hud .act:active { transform: translateY(3px); box-shadow: 0 2px 0 rgba(0,0,0,.4); animation: none; }
@keyframes hud-act { 50% { box-shadow: 0 5px 0 rgba(0,0,0,.4), inset 0 -4px 0 rgba(0,0,0,.15), 0 0 0 6px rgba(242,193,78,.28); } }
#hud .toast { position: absolute; left: 50%; bottom: max(24px, env(safe-area-inset-bottom)); transform: translateX(-50%); width: max-content; max-width: min(90vw, 480px);
  box-sizing: border-box; text-align: center; font-size: 12px; line-height: 1.45; white-space: normal; overflow-wrap: anywhere; padding: 8px 12px;
  opacity: 0; transition: opacity .2s, transform .2s; }
#hud .toast.show { opacity: 1; transform: translateX(-50%) translateY(-6px); }
#hud .iris { position: fixed; inset: 0; pointer-events: none; z-index: 50; background: transparent; }
#hud .iris.on { pointer-events: auto; }
#hud .tag { position: absolute; left: 8px; bottom: 6px; font-size: 9px; color: rgba(244,241,232,.55); }
#hud .hint { position: absolute; left: 50%; top: calc(96px + env(safe-area-inset-top)); max-width: calc(100% - 20px); text-align: center; white-space: normal; transform: translateX(-50%); font-size: 10px; opacity: 0; transition: opacity .6s; }
#hud .hint.show { opacity: 1; }
#hud .mood { cursor: pointer; display: inline-flex; gap: 6px; align-items: center; }
#hud .mood .lbl { color: var(--ink-dim); }
#hud .mood .mbar { display: inline-block; width: 46px; height: 7px; background: #2a2b40; box-shadow: 0 0 0 2px #0b0c14; position: relative; }
#hud .mood .mbar i { position: absolute; left: 0; top: 0; bottom: 0; width: 0; background: #c2453c; transition: width .6s steps(8), background .6s; }
#hud .mood.up { animation: hud-mood 1.2s steps(6) 2; }
@keyframes hud-mood { 50% { box-shadow: inset 0 0 0 2px #8fd694, 0 0 0 3px rgba(143,214,148,.45); } }
@media (prefers-reduced-motion: reduce) { #hud .mood.up { animation: none; } }
body.in-round #hud .tr { top: 6px; left: auto; right: 6px; transform: none; }
@media (min-aspect-ratio: 5/4) and (min-width: 820px) {
  body.in-round #hud .tr { top: calc(var(--top-h, 54px) + 8px); right: 10px; }
}
body.in-round #hud .tr .clock { display: none; }
body.in-round #hud .tag { display: none; }
`;

const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export class Hud {
  constructor(root) {
    this.root = root;
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    this.icons = {};
    // top-left
    this.tl = el('div', 'bar tl city-only');
    this.week = el('div', 'chip weekly hud-hit', '');
    this.week.title = "This week's engagement";
    this.week.addEventListener('click', () => { sfx('click'); bus.emit('hud:locate', {}); });
    this.tl.append(this.week);
    // top-right
    this.tr = el('div', 'bar tr');
    const row = el('div', 'row');
    this.clock = el('div', 'chip clock city-only', '<i></i><span>--:--</span><em class="season"></em>');
    this.bNotes = this.button('Notebook', 'icon_notes', () => bus.emit('hud:notes', {})); this.bNotes.classList?.add('city-only');
    this.bMenu = this.button('Game menu', 'icon_menu', () => this.gameMenu.toggle()); this.bMenu.classList?.add('city-only');
    this.bSound = this.button('Sound', 'icon_sound', () => this.toggleSound());
    this.bMusic = this.button('Music', null, () => this.toggleMusic(), 'MUS');
    this.bMap = this.button('Map', null, () => this.toggleMap(), 'MAP');
    this.bMap.classList.add('city-only');
    this.bFull = this.button('Fullscreen', null, () => this.toggleFull(), '[ ]');
    this.bNotes.classList.add('city-only'); this.bMenu.classList.add('city-only'); // the round UI has its own in a round
    this.mood = el('div', 'chip mood city-only hud-hit', '<span class="lbl">Town</span><b>...</b><span class="mbar"><i></i></span>');
    this.mood.addEventListener('click', (e) => { e.stopPropagation(); sfx('click'); if (this.moodInfo) this.toast(this.moodInfo, 4200); });
    this.mood.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.tl.append(this.mood);
    this.tl.append(this.clock); // under the week chip, so the button row never collides with it on phones
    row.append(this.bNotes, this.bMenu, this.bSound, this.bMusic, this.bMap);
    if (document.fullscreenEnabled && !world.touch) row.append(this.bFull);
    this.mini = el('div', 'chip minimap city-only hud-hit');
    this.miniCanvas = document.createElement('canvas');
    this.mini.append(this.miniCanvas);
    this.mini.title = 'Open the city map';
    this.mini.addEventListener('click', (e) => { e.stopPropagation(); sfx('click'); this.gameMenu.openMap(false); });
    this.mini.addEventListener('pointerdown', (e) => e.stopPropagation());
    // a side zone's own small map (Zone.js builds it): same corner, opens the World Map
    this.zmini = el('div', 'chip zmini city-only hud-hit');
    this.zminiCanvas = document.createElement('canvas');
    this.zminiTitle = document.createElement('b'); this.zminiTitle.className = 'pix';
    this.zmini.append(this.zminiCanvas, this.zminiTitle);
    this.zmini.title = 'Open the World Map';
    this.zmini.addEventListener('click', (e) => { e.stopPropagation(); sfx('click'); bus.emit('hud:worldmap', {}); });
    this.zmini.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.tr.append(row, this.mini, this.zmini);
    // prompt, arrow, joystick, action button, toast, iris, tag, hint
    this.prompt = el('div', 'prompt hidden hud-hit city-only');
    this.prompt.addEventListener('pointerdown', (e) => { e.stopPropagation(); bus.emit('hud:interact', {}); });
    this.arrow = el('div', 'arrow hidden city-only', '<div class="a"></div>');
    this.joy = el('div', 'joy hidden hud-hit city-only', '<i class="u"></i><i class="d"></i><i class="l"></i><i class="r"></i><div class="knob"></div>');
    this.act = el('button', 'act hud-hit city-only', 'ENTER');
    this.act.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); bus.emit('hud:interact', {}); });
    this.toastEl = el('div', 'chip toast');
    this.irisEl = el('div', 'iris');
    this.tagEl = el('div', 'tag canvas-only', '');
    this.hintEl = el('div', 'chip hint city-only', '');
    root.append(this.tl, this.tr, this.prompt, this.arrow, this.joy, this.act, this.toastEl, this.tagEl, this.hintEl, this.irisEl);
    this.joyState = { x: 0, y: 0, mag: 0, active: false };
    if (world.touch) this.setupJoystick();
    this.syncButtons();
    this.setMap(world.minimap);
    this.gameMenu = new GameMenu(this);
    this.miniLabels = [];
  }
  button(title, icon, fn, text = '') {
    const b = el('button', 'btn hud-hit', text);
    b.type = 'button'; b.title = title; b.setAttribute('aria-label', title);
    b.dataset.icon = icon || '';
    b.addEventListener('click', (e) => { e.stopPropagation(); sfx('click'); fn(); b.blur(); });
    b.addEventListener('pointerdown', (e) => e.stopPropagation());
    return b;
  }
  setIcons(map) {
    this.icons = map || {};
    for (const b of this.root.querySelectorAll('.btn')) {
      const n = b.dataset.icon;
      if (n && this.icons[n]) b.innerHTML = `<img alt="" src="${this.icons[n]}">`;
    }
    this.syncButtons();
  }
  syncButtons() {
    const m = isMuted();
    const ic = m ? 'icon_mute' : 'icon_sound';
    if (this.icons[ic]) this.bSound.innerHTML = `<img alt="" src="${this.icons[ic]}">`; else this.bSound.textContent = m ? 'OFF' : 'SND';
    this.bSound.classList.toggle('off', m);
    this.bSound.setAttribute('aria-pressed', String(!m));
    this.bMusic.classList.toggle('off', !isMusicOn());
    this.bMusic.setAttribute('aria-pressed', String(isMusicOn()));
  }
  toggleSound() { setMuted(!isMuted()); world.muted = isMuted(); this.syncButtons(); bus.emit('hud:sound', { on: !isMuted() }); }
  toggleMusic() { setMusic(!isMusicOn()); world.music = isMusicOn(); this.syncButtons(); bus.emit('hud:music', { on: isMusicOn() }); }
  setMap(on) { world.minimap = on; store.set('fdeg2.world.minimap', on); this.mini.classList.toggle('hidden', !on); this.zmini?.classList.toggle('hidden', !on); this.bMap.classList.toggle('off', !on); }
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
    const col = m.score >= 80 ? '#8fd694' : m.score >= 60 ? '#b8d66f' : m.score >= 40 ? '#f2c14e' : m.score >= 20 ? '#e8866b' : '#c2453c';
    this.mood.querySelector('b').textContent = m.label;
    const bar = this.mood.querySelector('.mbar i'); bar.style.width = m.score + '%'; bar.style.background = col;
    this.moodInfo = m.helped ? `Town mood ${m.score} of 100. You've helped ${m.helped} of ${m.total} businesses (${m.fixed} fixed). Finish engagements to cheer the town up.`
      : `Town mood ${m.score} of 100. People are unhappy with the businesses in town. Finish an engagement to start turning that around.`;
    this.mood.title = this.moodInfo;
    this.mood.dataset.score = String(m.score);
    if (rose) { this.mood.classList.remove('up'); void this.mood.offsetWidth; this.mood.classList.add('up'); }
  }
  // away: how to get there when this week's company stands in the other place (Harbor Park or the city)
  setWeekly(co, away = '') {
    const wk = isoWeek();
    this.week.innerHTML = co ? `<span class="lbl">WEEK ${wk} ·</span> <b>${esc(co.company)}</b>${away ? ' <span class="lbl away">· by tram</span>' : ''}` : `<span class="lbl">WEEK ${wk}</span>`;
    this.week.title = away || '';
  }
  setClock(d, dark, season = '') {
    const hh = d.getHours(), mm = d.getMinutes();
    let txt;
    try { txt = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); } catch (e) { txt = `${hh}:${String(mm).padStart(2, '0')}`; }
    const span = this.clock.querySelector('span'); if (span.textContent !== txt) span.textContent = txt;
    this.clock.querySelector('i').className = dark > 0.4 ? 'moon' : '';
    const em = this.clock.querySelector('em'); if (em && em.textContent !== season) em.textContent = season;
  }
  showPrompt(x, y, info, yBelow) {
    const key = info.key || (world.touch ? 'TAP TO ENTER' : 'E / ENTER');
    const html = `<div class="nm">${esc(info.title)}</div><div class="st ${info.cls || ''}">${esc(info.status)}</div>` + (info.locked ? '' : `<span class="key">${esc(key)}</span>`);
    if (this._ph !== html) { this.prompt.innerHTML = html; this._ph = html; }
    // keep the bubble on screen: below the HUD row and inside the side edges
    const pw = this.prompt.offsetWidth || 180, ph = this.prompt.offsetHeight || 60;
    const vw = this.root.clientWidth || window.innerWidth;
    x = Math.max(pw / 2 + 6, Math.min(vw - pw / 2 - 6, x));
    // no room above the sign: hang the bubble under the player instead of covering the sign
    const below = y < ph + 88 && yBelow != null;
    this.prompt.classList.toggle('below', below);
    if (below) y = Math.min((this.root.clientHeight || window.innerHeight) - 8, yBelow);
    else y = Math.max(ph + 88, y);
    this.prompt.style.left = Math.round(x) + 'px'; this.prompt.style.top = Math.round(y) + 'px';
    this.prompt.classList.remove('hidden');
    this.hintEl.classList.remove('show'); // the bubble says what to do; don't stack the two
    this.act.classList.toggle('show', world.touch && !info.locked);
  }
  hidePrompt() { this.prompt.classList.add('hidden'); this.act.classList.remove('show'); }
  setArrow(x, y, angle) {
    if (x == null) { this.arrow.classList.add('hidden'); return; }
    this.arrow.classList.remove('hidden');
    this.arrow.style.left = Math.round(x) + 'px'; this.arrow.style.top = Math.round(y) + 'px';
    this.arrow.style.transform = `rotate(${angle + Math.PI / 2}rad)`;
  }
  // A line someone in the world says: a speech bubble beside them (scene, sprite), not the bottom toast. The bottom
  // is for game information only.
  say(scene, sprite, { key, name, text, ms, topPad, tone } = {}) {
    return this.speech.say({ key: key || name, name, text, ms, tone, speaker: key, reduced: !!world.reducedMotion,
      anchor: spriteAnchor(scene, sprite), bounds: canvasBounds(scene, topPad ?? (document.body.classList.contains('in-round') ? 0 : 52)) });
  }
  get speech() { return speech(); }
  hush(key) { if (this.speech) { if (key) this.speech.close(key, true); else this.speech.clear(); } }
  toast(text, ms = 2600) {
    this.toastEl.textContent = text; this.toastEl.classList.add('show');
    clearTimeout(this._tt); this._tt = setTimeout(() => this.toastEl.classList.remove('show'), ms);
  }
  hint(text, ms = 5000) {
    this.hintEl.textContent = text; this.hintEl.classList.add('show');
    clearTimeout(this._ht); this._ht = setTimeout(() => this.hintEl.classList.remove('show'), ms);
  }
  // iris: close to a point (screen px) or open from it. Returns a promise.
  iris(mode, cx, cy, ms = 520) {
    const elx = this.irisEl;
    const W = window.innerWidth, H = window.innerHeight;
    cx = cx ?? W / 2; cy = cy ?? H / 2;
    const maxR = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) + 4;
    const fast = world.reducedMotion;
    if (mode === 'open' && !this.irisClosed) return Promise.resolve();
    this.irisClosed = mode === 'close';
    elx.classList.add('on');
    return new Promise((res) => {
      const t0 = performance.now();
      const dur = fast ? 160 : ms;
      const frame = (t) => {
        const k = Math.min(1, (t - t0) / dur);
        const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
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
  // The minimap is drawn at the screen's real pixel size (not the 2px-per-tile base), so names stay sharp.
  miniLayerFor(cw, ch, k) {
    if (this.miniLayer && this.miniLayer.width === cw && this.miniLayer.height === ch) return this.miniLayer;
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.miniBase, 0, 0, cw, ch);
    const css = this.miniCanvas.clientWidth || 200;
    const px = cw / css; // canvas pixels per CSS pixel
    if (this.miniLabels.length && css >= 120) drawLabels(ctx, this.miniLabels, this.miniScale * k, { size: (css >= 180 ? 9 : 7.5) * px, full: false });
    this.miniLayer = c;
    return c;
  }
  drawMinimap(scale, player, markers, t) {
    if (!this.miniBase || !world.minimap) return;
    if (scale) this.miniScale = scale;
    const css = this.miniCanvas.clientWidth, cssH = this.miniCanvas.clientHeight;
    if (!css) return;
    const dpr = Math.max(2, Math.min(3, window.devicePixelRatio || 1));
    const cw = Math.round(css * dpr), ch = Math.round(cssH * dpr);
    const c = this.miniCanvas;
    if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; }
    const k = cw / this.miniBase.width; // canvas pixels per base pixel
    const s = this.miniScale * k;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.miniLayerFor(cw, ch, k), 0, 0);
    const u = dpr; // one CSS pixel
    for (const m of markers) {
      const x = Math.round(m.x * s), y = Math.round(m.y * s);
      ctx.fillStyle = '#0b0c14'; ctx.fillRect(x - 3 * u, y - 3 * u, 6 * u, 6 * u);
      ctx.fillStyle = m.color; ctx.fillRect(x - 2 * u, y - 2 * u, 4 * u, 4 * u);
      if (m.weekly && (t % 800) < 500) { ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = u; ctx.strokeRect(x - 5.5 * u, y - 5.5 * u, 11 * u, 11 * u); }
    }
    const px = Math.round(player.x * s), py = Math.round(player.y * s);
    ctx.fillStyle = '#0b0c14'; ctx.fillRect(px - 3 * u, py - 3 * u, 6 * u, 6 * u);
    ctx.fillStyle = (t % 600) < 400 ? '#ffffff' : '#6fb7e8'; ctx.fillRect(px - 2 * u, py - 2 * u, 4 * u, 4 * u);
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
    const k = cw / this.zBase.width, s = this.zScale * k, u = cw / (this.zminiCanvas.clientWidth || 240);
    const font = (() => { try { return getComputedStyle(document.body).getPropertyValue('--pixel').trim() || 'monospace'; } catch (e) { return 'monospace'; } })();
    ctx.font = `${Math.round(8 * u)}px ${font}`; ctx.textBaseline = 'middle';
    for (const e of this.zExits) { // an arrow at the edge, and where it leads
      const x = e.x * s, y = e.y * s, a = 5 * u, dir = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] }[e.edge] || [0, -1];
      const tx = x - dir[0] * a * 1.6, ty = y - dir[1] * a * 1.6;
      ctx.fillStyle = '#0b0c14'; ctx.beginPath();
      ctx.moveTo(tx + dir[0] * a * 1.5, ty + dir[1] * a * 1.5); ctx.lineTo(tx - dir[1] * a - dir[0] * a * 0.3, ty + dir[0] * a - dir[1] * a * 0.3); ctx.lineTo(tx + dir[1] * a - dir[0] * a * 0.3, ty - dir[0] * a - dir[1] * a * 0.3); ctx.closePath(); ctx.fill();
      ctx.fillStyle = e.tram ? '#9fd0ea' : '#f2c14e'; ctx.beginPath();
      ctx.moveTo(tx + dir[0] * a, ty + dir[1] * a); ctx.lineTo(tx - dir[1] * a * 0.6, ty + dir[0] * a * 0.6); ctx.lineTo(tx + dir[1] * a * 0.6, ty - dir[0] * a * 0.6); ctx.closePath(); ctx.fill();
      const w = ctx.measureText(e.label).width, lx = Math.max(2 * u, Math.min(cw - w - 2 * u, tx - dir[0] * a * 2.4 - (dir[0] ? (dir[0] > 0 ? w : 0) : w / 2))), ly = Math.max(6 * u, Math.min(ch - 6 * u, ty - dir[1] * a * 2.4));
      ctx.lineWidth = 3 * u; ctx.strokeStyle = '#0b0c14'; ctx.strokeText(e.label, lx, ly);
      ctx.fillStyle = e.tram ? '#cfe9f7' : '#fbf7ef'; ctx.fillText(e.label, lx, ly);
    }
    this.zLayer = c;
    return c;
  }
  // player: in zone pixels; markers: [{ x, y, color }] in zone pixels (doors and people to talk to)
  drawZoneMap(player, markers, t) {
    if (!this.zBase || !world.minimap) return;
    const css = this.zminiCanvas.clientWidth, cssH = this.zminiCanvas.clientHeight;
    if (!css) return;
    const dpr = Math.max(2, Math.min(3, window.devicePixelRatio || 1));
    const cw = Math.round(css * dpr), ch = Math.round(cssH * dpr), c = this.zminiCanvas;
    if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; this.zLayer = null; }
    const s = this.zScale * (cw / this.zBase.width) / 16, u = dpr;
    const ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.zLayerFor(cw, ch), 0, 0);
    for (const m of markers) {
      const x = Math.round(m.x * s), y = Math.round(m.y * s);
      ctx.fillStyle = '#0b0c14'; ctx.fillRect(x - 3 * u, y - 3 * u, 6 * u, 6 * u);
      ctx.fillStyle = m.color; ctx.fillRect(x - 2 * u, y - 2 * u, 4 * u, 4 * u);
    }
    const px = Math.round(player.x * s), py = Math.round(player.y * s);
    ctx.fillStyle = '#0b0c14'; ctx.fillRect(px - 3 * u, py - 3 * u, 6 * u, 6 * u);
    ctx.fillStyle = (t % 600) < 400 ? '#ffffff' : '#6fb7e8'; ctx.fillRect(px - 2 * u, py - 2 * u, 4 * u, 4 * u);
  }
  // ---------------- joystick
  setupJoystick() {
    this.joy.classList.remove('hidden');
    const knob = this.joy.querySelector('.knob');
    let id = null, cx = 0, cy = 0;
    const R = 50;
    const move = (e) => {
      if (e.pointerId !== id) return;
      let dx = e.clientX - cx, dy = e.clientY - cy;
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
      const r = this.joy.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2;
      id = e.pointerId; try { this.joy.setPointerCapture(id); } catch (_) {}
      move(e);
    });
    this.joy.addEventListener('pointermove', move);
    this.joy.addEventListener('pointerup', end);
    this.joy.addEventListener('pointercancel', end);
    this.joy.addEventListener('lostpointercapture', end);
  }
}
