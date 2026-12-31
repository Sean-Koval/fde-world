// Which movement keys are held right now, read straight from the browser's key events.
//
// The scenes used to read Phaser's own key state, which only turns a key off when its release reaches Phaser.
// A release that never arrives (the window or the app loses focus mid-step, the page is hidden, some other
// handler cancels the key-up, a Cmd or Windows-key shortcut swallows it) left that key "down" for good, and the
// player kept walking that way. So we listen in the capture phase, before anything else can cancel the event,
// and we drop everything we think is held whenever a release could be missed or the game changes mode.
// The touch joystick is let go at the same moments (hud.resetJoy).
import { bus } from '../bus.js';
import { world } from './state.js';

const BY_CODE = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  ShiftLeft: 'shift', ShiftRight: 'shift',
};
const BY_KEY = { arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down', arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right', shift: 'shift' };
const isTyping = (t) => t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable || t.tagName === 'SELECT');
const idOf = (e) => e.code || `key:${(e.key || '').toLowerCase()}`;
const dirOf = (e) => BY_CODE[e.code] || BY_KEY[(e.key || '').toLowerCase()] || null;

// A sheet (the World Map, the Learning Center, the notes) or the game menu is open: the keys are its own.
export const keysTaken = () => (typeof document !== 'undefined' && document.body.classList.contains('rd-sheet-open')) || !!world.hud?.gameMenu?.isOpen;
// Enter or Space on a button or link of a sheet, a dialog or a floating note presses that, not the door behind it.
export const onControl = (e) => !!e.target?.closest?.('#round button, #round a, #round summary, #round [role="button"], [role="dialog"], [role="alertdialog"]');

const down = new Map(); // id -> direction name
const taken = new Set(); // keys first pressed while something was open: they never become steps, however long they are held
let installed = false;

export const held = {
  isDown(name) { for (const v of down.values()) if (v === name) return true; return false; },
  // unit-ish direction from the keys alone: { x, y, run }
  read() {
    let x = 0, y = 0;
    if (held.isDown('left')) x -= 1;
    if (held.isDown('right')) x += 1;
    if (held.isDown('up')) y -= 1;
    if (held.isDown('down')) y += 1;
    return { x, y, run: held.isDown('shift') };
  },
  // forget every key and let go of the joystick
  releaseAll(why = '') {
    down.clear();
    try { world.hud?.resetJoy?.(); } catch (e) { /* the HUD may not be up yet */ }
    held.lastRelease = why;
  },
  size() { return down.size; },
  lastRelease: '',
};

export function installHeldKeys(target = typeof window !== 'undefined' ? window : null) {
  if (installed || !target) return held;
  installed = true;
  target.addEventListener('keydown', (e) => {
    // with a modifier held this is a shortcut, not a step; on a Mac the key-up never comes while Cmd is down
    if (e.metaKey || e.ctrlKey || e.altKey) { if (e.key === 'Meta' || e.key === 'OS') held.releaseAll('meta'); return; }
    const dir = dirOf(e);
    if (!dir || isTyping(e.target)) return;
    if (!e.repeat) taken.delete(idOf(e));
    if (keysTaken() && !down.has(idOf(e))) taken.add(idOf(e));
    if (taken.has(idOf(e))) return;
    down.set(idOf(e), dir);
  }, true);
  target.addEventListener('keyup', (e) => {
    down.delete(idOf(e)); taken.delete(idOf(e));
    // some layouts and IMEs report a different code on the way up; drop that direction too
    const dir = dirOf(e); if (dir) for (const [k, v] of [...down]) if (v === dir) down.delete(k);
    if (e.key === 'Meta' || e.key === 'OS') held.releaseAll('meta');
  }, true);
  target.addEventListener('blur', () => held.releaseAll('blur'));
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => { if (document.hidden) held.releaseAll('hidden'); });
  }
  target.addEventListener('pagehide', () => held.releaseAll('pagehide'));
  target.addEventListener('contextmenu', () => held.releaseAll('contextmenu'));
  for (const evt of ['round:open', 'round:closed', 'zone:enter', 'zone:leave', 'zone:goto', 'world:rescue', 'world:enter']) {
    bus.on(evt, () => held.releaseAll(evt));
  }
  if (typeof window !== 'undefined') window.__held = held;
  return held;
}
