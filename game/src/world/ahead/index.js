// Getting the next place ready while you are still in this one. A worker (sceneworker.js) paints the inside or side area you
// are likely to enter; its pictures wait here, and walking in puts them up (takeAhead) instead of painting them then.
// Where there is no worker (the one-file build, an old browser) or it failed, the scene paints its own, as it always did.
import makeWorker from 'virtual:fde-sceneworker';
import { artFiles } from '../assets.js';
import { setDensity } from '../density.js';
import { currentSeason } from '../seasons.js';
import { takeNotes } from '../notes.js';
import { world } from '../state.js';

const KEEP = 6;                                          // insides kept ready at a time; the four side areas always are
const STATE = ['darkness', 'forceSeason', 'seasonPref', 'weatherPref', 'forceWeather', 'forceHeavy', 'noHoliday', 'rain', 'forceNight', 'forceHour', 'px', 'zoom', 'reducedMotion', 'touch', 'look'];
const places = new Map();                                // name -> { season, state: 'wait' | 'work' | 'done', job, pictures }
let w = null, off = !makeWorker || typeof OffscreenCanvas === 'undefined', busy = null, n = 0, timer = 0;

const nameOf = (scene, d) => (scene === 'Office' ? `Office ${d.scenarioId}` : `Zone ${d.id} ${d.floor || 0} ${d.room || ''}`);
const saved = () => { const o = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('fdeg')) o[k] = localStorage.getItem(k); } } catch (e) { /* storage is blocked */ } return o; };
const quit = (why) => { off = true; console.warn('[world] places are painted when you enter them:', why); w?.terminate(); w = null; clearTimeout(timer); for (const p of places.values()) if (p.state !== 'done') p.ready(false); busy = null; };
function start() {
  w = makeWorker();
  w.onerror = (e) => { e.preventDefault?.(); quit(e.message || 'the worker did not start'); };
  w.onmessage = ({ data }) => {
    clearTimeout(timer); const p = busy; busy = null; if (!p || p.id !== data.id) return next();
    if (data.error) { console.warn('[world] could not get ready:', p.name, data.error); p.state = 'done'; p.pictures = []; p.ready(false); } else { p.state = 'done'; p.pictures = data.pictures; p.people = data.people || []; p.notes = data.notes; p.ms = data.ms; p.ready(true); }
    next();
  };
  w.postMessage({ art: Object.fromEntries(artFiles().map(([k, url]) => [k, new URL(url, location.href).href])), store: saved() });
}
function next() {
  if (off || busy) return;
  const p = [...places.values()].filter((q) => q.state === 'wait').sort((a, b) => b.want - a.want)[0]; if (!p) return;
  try {
    if (!w) start();
    busy = p; p.state = 'work'; p.id = ++n; p.season = currentSeason();
    const { cast, executive, teammate, ...data } = p.data; void cast; void executive; void teammate;
    w.postMessage({ id: p.id, scene: p.scene, data, store: saved(), world: Object.fromEntries(STATE.map((k) => [k, world[k]])) });
    timer = setTimeout(() => quit('it took too long'), 90000);
  } catch (e) { quit(e); }
}
// Ask for a place. want: the higher, the sooner (3: you are at the door; 1: somewhere you may go today).
export function ahead(scene, data, want = 1) {
  if (off) return Promise.resolve(false);
  const name = nameOf(scene, data); let p = places.get(name);
  if (p && p.state === 'done' && p.season !== currentSeason()) { drop(p); p = null; }
  if (p) { p.want = Math.max(p.want, want); places.delete(name); places.set(name, p); return p.promise; }
  p = { name, scene, data, want, state: 'wait', pictures: null }; p.promise = new Promise((r) => { p.ready = r; }); places.set(name, p);
  const inside = [...places.values()].filter((q) => q.scene === 'Office' || q.data.room || q.data.floor);
  for (const q of inside.slice(0, Math.max(0, inside.length - KEEP))) if (q !== p && q.state === 'done') drop(q);
  next(); return p.promise;
}
// A picture goes to the graphics card once: at the door (warmAhead, a few steps before it) or else as you walk in.
const put = (T, x) => {
  if (T.exists(x.key)) return false;
  const t = T.addImage(x.key, x.map); if (!t) return false;
  if (x.density > 1) setDensity(t, x.density); Object.assign(t.customData, x.custom, x.density > 1 ? { density: x.density } : null);
  for (const [name, fx, fy, fw, fh] of x.frames) t.add(name, 0, fx, fy, fw, fh);
  return true;
};
const drop = (p) => { places.delete(p.name); for (const x of p.pictures || []) if (!x.used) { if (x.up && x.up.manager && x.up === x.T.get(x.key)) x.T.remove(x.key); x.map.close(); } };
// You are standing at a door: hand over one more of that place's pictures, or draw one more of its people. Answers false
// when there is nothing left to do (or nothing to be done yet).
export function warmAhead(scene, kind, data, meet) {
  const T = scene.textures, p = places.get(nameOf(kind, data)); if (!p || p.state !== 'done' || p.season !== currentSeason()) return false;
  const x = p.pictures.find((q) => !q.used && !T.exists(q.key)); if (x) { if (put(T, x)) { x.T = T; x.up = T.get(x.key); } else x.used = true; return true; }
  const who = p.people?.find(([key]) => !T.exists(key)); if (who) { meet(scene, who[0], who[1], { warm: ['idle'], dirs: ['down'] }); return true; }
  return false;
}
// Put a place's pictures up, just before its scene starts. Answers how many it has.
export function takeAhead(T, scene, data) {
  const p = places.get(nameOf(scene, data)); if (!p || p.state !== 'done' || p.season !== currentSeason()) return 0;
  let k = 0; for (const x of p.pictures) if (put(T, x) || x.up) { x.used = true; k++; }
  if (p.notes) takeNotes(p.notes);
  return k;
}
export const aheadNow = () => [...places.values()].map((p) => ({ name: p.name, state: p.state, ms: p.ms, pictures: p.pictures?.length })); // tests, tools/perf
