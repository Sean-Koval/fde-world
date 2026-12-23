// Paints an inside or a side area before you get there. It builds the very scene you will walk into (scenes/Office.js,
// scenes/Zone.js) on an empty stage (stage.js) and sends back every picture that was painted, so entering only has to show
// them. Nothing here has to be kept in step with the scenes: what they paint is what comes back.
//   in:  { art: { key: url }, store }                              once: the sheets, and the page's saved values
//        { id, scene: 'Office' | 'Zone', data, store, world, ground }  world: the season, the weather, the hour (ahead/index.js);
//                                                                 ground: { key, url } the street's own painted paving
//   out: { id, pictures: [{ key, map, density, frames, custom }], notes, ms } or { id, error }
import './plain.js';
import { hole, FakeTextures, rehearse } from './stage.js';
import Phaser from 'phaser';

self.Phaser = Phaser;
const saved = {};
const shim = () => {
  const el = (t) => (t === 'canvas' ? new OffscreenCanvas(1, 1) : { style: hole(), classList: list, dataset: {}, append() {}, appendChild() {}, remove() {}, addEventListener() {}, removeEventListener() {}, setAttribute() {}, querySelector: () => null, querySelectorAll: () => [], getContext: () => null });
  const list = { contains: () => false, add() {}, remove() {}, toggle() {} };
  const body = el('body');
  self.window ??= self; self.localStorage ??= { getItem: (k) => (k in saved ? saved[k] : null), setItem(k, v) { saved[k] = String(v); }, removeItem(k) { delete saved[k]; }, key: (i) => Object.keys(saved)[i] ?? null, get length() { return Object.keys(saved).length; }, clear() {} };
  self.document ??= { createElement: el, createElementNS: (n, t) => el(t), body, head: el('head'), documentElement: body, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, removeEventListener() {}, hidden: false };
  self.innerWidth ??= 1280; self.innerHeight ??= 800; self.Image ??= class { set src(v) { void v; } };
  self.matchMedia ??= () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {} });
};
const keepStore = (o) => { for (const k of Object.keys(saved)) delete saved[k]; Object.assign(saved, o); };

let ready = null, M = null, T = null, base = null;
async function init({ art, store }) {
  shim(); keepStore(store);
  const [pics, density, assets, seasons, state, note, office, zone] = await Promise.all([
    Promise.all(Object.entries(art).map(async ([key, url]) => { const r = await fetch(url); if (!r.ok) throw new Error(url); return [key, await createImageBitmap(await r.blob())]; })),
    import('../density.js'), import('../assets.js'), import('../seasons.js'), import('../state.js'), import('../notes.js'), import('../../scenes/Office.js'), import('../../scenes/Zone.js')]);
  M = { ...density, ...seasons, world: state.world, ...note, Office: office.OfficeScene, Zone: zone.ZoneScene };
  T = new FakeTextures(); for (const [k, p] of pics) T.addImage(k, p);
  assets.buildTextures({ textures: T }); base = new Set(T.getTextureKeys());
}
self.onmessage = async ({ data: m }) => {
  if (m.art) { ready = init(m); ready.catch(() => {}); return; }
  const t0 = performance.now();
  try {
    await ready; keepStore(m.store); Object.assign(M.world, m.world);
    if (m.ground && !T.exists(m.ground.key)) {
      for (const k of base) if (k.startsWith('ground_')) { T.remove(k); base.delete(k); }
      const r = await fetch(m.ground.url); if (r.ok) { M.setDensity(T.addImage(m.ground.key, await createImageBitmap(await r.blob())), 2); base.add(m.ground.key); }
    }
    const season = M.currentSeason(); M.applySeasonArt(season, M.isHoliday(season));
    for (const k of T.getTextureKeys()) if (!base.has(k)) T.remove(k);
    const old = {}; for (const [n, o] of Object.entries(M.allNotes())) old[n] = new Set(Object.keys(o));
    rehearse(M[m.scene], m.data, T);
    const pictures = [];
    for (const k of T.getTextureKeys()) {
      if (base.has(k) || /^(ppl_|fx_|lightmap|night|floor_view|side_view)/.test(k)) continue;
      const t = T.get(k), c = t.getSourceImage(); if (!c.getContext || !c.width || !c.height) continue;
      const { density = 1, ...custom } = t.customData; let extra; try { extra = structuredClone(custom); } catch (e) { extra = {}; }
      pictures.push({ key: k, map: await createImageBitmap(c, { premultiplyAlpha: 'premultiply' }), density, frames: t.added, custom: extra });
    }
    const notes = {}; for (const [n, o] of Object.entries(M.allNotes())) { const l = Object.entries(o).filter(([k]) => !old[n]?.has(k) || pictures.some((p) => p.key === k)); if (l.length) notes[n] = Object.fromEntries(l); }
    for (const k of T.getTextureKeys()) if (!base.has(k)) T.remove(k);
    self.postMessage({ id: m.id, pictures, notes, ms: Math.round(performance.now() - t0) }, pictures.map((p) => p.map));
  } catch (e) { self.postMessage({ id: m.id, error: String((e && e.stack) || e) }); }
};
