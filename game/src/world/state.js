// Shared world state: settings as the world reads them, zoom choice, device facts.
import { bus } from '../bus.js';
import { isTouchDevice, prefersReducedMotion, store } from './util.js';

export const world = {
  touch: isTouchDevice(),
  look: 'pixel',
  reducedMotion: prefersReducedMotion(),
  forceNight: null,      // null = local clock; number 0..1 = forced darkness (tests, debug)
  rain: null,            // null = decided by date; true/false forced (the R key)
  forceSeason: null,     // tests/debug: 'spring' | 'summer' | 'fall' | 'winter' beats the setting and the calendar
  forceWeather: null,    // tests/debug: 'clear' | 'rain' | 'snow' | 'fog' (forceHeavy for the heavy kind)
  seasonPref: 'auto',    // from Settings: auto | spring | summer | fall | winter
  weatherPref: 'auto',   // from Settings: auto | clear | rain | snow
  muted: store.get('fdeg2.world.mute', false),
  music: store.get('fdeg2.world.music', true),
  minimap: store.get('fdeg2.world.minimap', true),
  px: 1, zoom: 3,        // canvas pixels per CSS pixel, and the outdoor camera zoom in canvas pixels (fitView)
  forceDpr: null,        // tests: pretend the screen has this pixel ratio
  closeUp: null,         // inside, a room is drawn bigger than the street: (w, h) => CSS pixels to a world unit (the lite view asks)
  mode: 'city',          // city | transition | office
  game: null,
};

// The round owner sends the whole settings object. Accept a few spellings so either side can evolve.
export function applySettings(s = {}) {
  if (!s || typeof s !== 'object') return;
  if (typeof s.look === 'string') world.look = s.look === 'calm' ? 'calm' : 'pixel';
  const rm = s.reducedMotion ?? s.reduced_motion ?? s.reduceMotion ?? (s.motion ? s.motion === 'reduced' : undefined);
  if (typeof rm === 'boolean') world.reducedMotion = rm || prefersReducedMotion();
  const snd = s.sound ?? s.soundOn ?? s.audio;
  if (typeof snd === 'boolean') world.muted = !snd;
  else if (typeof snd === 'string') world.muted = snd === 'off';
  if (typeof s.muted === 'boolean') world.muted = s.muted;
  if (s.hints === 'easy' || s.hints === 'hard') world.hints = s.hints;
  const sp = typeof s.season === 'string' ? s.season : world.seasonPref, wp = typeof s.weather === 'string' ? s.weather : world.weatherPref;
  if (sp !== world.seasonPref || wp !== world.weatherPref) {
    if (wp !== world.weatherPref) world.rain = null; // a weather pick in Settings replaces an R-key toggle
    world.seasonPref = sp; world.weatherPref = wp;
    bus.emit('world:weather', { season: sp, weather: wp });
  }
  document.body.classList.toggle('look-calm', world.look === 'calm');
  bus.emit('world:settings', { look: world.look, reducedMotion: world.reducedMotion, muted: world.muted });
}

// How big a world unit is drawn outdoors, in CSS pixels, for a window of this size.
export function cssZoom(w, h) {
  const m = Math.min(w, h);
  return m < 520 ? 2 : m < 900 ? 3 : 4;
}
// Art has 2 pixels per world unit (docs/ART_CONTRACT.md), so the camera's zoom in canvas pixels has to be an even whole
// number for art pixels to stay square and equal. The canvas is therefore not the window's size but `px` canvas pixels
// per CSS pixel. On most screens that is the screen's own pixel ratio (one canvas pixel per screen pixel); where the
// wanted zoom has no even whole number near it (3 on a plain 100% display), the canvas is drawn a third larger and the
// browser scales it down smoothly.
// lite: a machine with no graphics chip (or one that can't keep up) gets one canvas pixel per art pixel, the fewest that
// still hold the whole picture; the browser makes it bigger.
export function viewScale(w, h, dpr = 1, lite = false, close = 0) {
  const want = (lite && close) || cssZoom(w, h), raw = want * dpr;
  if (lite) return { zoom: 2, px: 2 / want, smooth: want % 2 === 1 };
  const lo = Math.max(2, Math.floor(raw / 2) * 2), hi = Math.max(2, Math.ceil(raw / 2) * 2);
  const near = raw - lo <= hi - raw ? lo : hi;
  let zoom, px;
  if (Math.abs(near / raw - 1) <= 0.2 + 1e-9) { zoom = near; px = dpr; } else { zoom = hi; px = hi / want; }
  const size = () => w * h * px * px;
  let down = 1;
  while ((zoom / down) % 4 === 0 && size() / (down * down) > 6e6) down *= 2;                    // big, dense screens: whole-number upscale
  if (size() / (down * down) > 9e6) down = zoom / 2;
  return { zoom: zoom / down, px: px / down, smooth: down === 1 };
}
export function chooseZoom(w, h, kind = 'city') {
  return kind === 'city' ? world.zoom : 1;
}
// 'high' or 'lite' in localStorage fdeg2.world.quality decides for good; otherwise software rendering means lite, and
// watchSpeed() switches a slow machine over while it plays.
let lite = null;
const SOFT = /swiftshader|llvmpipe|software|basic render|^none$/i;
const cardOf = (gl) => { const x = gl && gl.getExtension('WEBGL_debug_renderer_info'); return gl ? String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)) : 'none'; };
// Known before the game starts, because the engine has to be told: with no graphics card, a shader that picks between
// sixteen pictures costs twice one that picks between two. Asked once, then remembered with the browser's name.
export function noCard() {
  const K = 'fdeg2.world.card', ua = navigator.userAgent, had = store.get(K, null); if (had && had.ua === ua) return had.soft;
  let soft = false; try { const gl = document.createElement('canvas').getContext('webgl'); soft = SOFT.test(cardOf(gl)); gl?.getExtension('WEBGL_lose_context')?.loseContext(); } catch (e) { /* hidden by the browser */ }
  store.set(K, { ua, soft }); return soft;
}
export function isLite(game) {
  if (lite === null) {
    const q = store.get('fdeg2.world.quality', null);
    if (q === 'high' || q === 'lite') lite = q === 'lite';
    else {
      let name = '';
      try { name = cardOf(game.renderer.gl); } catch (e) { /* hidden by the browser */ }
      lite = SOFT.test(name);
    }
  }
  return lite;
}
export function watchSpeed(game) {
  let n = 0, slow = 0;
  const t = setInterval(() => {
    if (lite || store.get('fdeg2.world.quality', null) || n > 40) { clearInterval(t); return; }
    if (document.hidden || (world.mode !== 'city' && world.mode !== 'zone')) return;
    n++;
    slow = game.loop.actualFps < 24 ? slow + 1 : 0;       // six bad seconds in a row
    if (slow >= 6) { lite = true; clearInterval(t); fitView(game); }
  }, 1000);
}
// Size the canvas to its box on the page. The only place that resizes the game.
export function fitView(game) {
  const el = document.getElementById('game'); if (!el || !game?.scale) return;
  const w = el.clientWidth, h = el.clientHeight; if (!(w > 0 && h > 0)) return;
  const v = viewScale(w, h, world.forceDpr || window.devicePixelRatio || 1, isLite(game), world.closeUp?.(w, h));
  const W = Math.round(w * v.px), H = Math.round(h * v.px), s = game.scale;
  world.lite = isLite(game);                              // a slow machine: scenes may leave out a layer (side-life.js)
  if (W === s.gameSize.width && H === s.gameSize.height && v.px === world.px && v.zoom === world.zoom && s.canvas.style.width === w + 'px') return;
  world.px = v.px; world.zoom = v.zoom;
  s.getParentBounds();
  s.zoom = 1 / v.px;
  s.resize(W, H);
  const st = s.canvas.style;
  st.width = w + 'px'; st.height = h + 'px'; st.imageRendering = v.smooth ? 'auto' : 'pixelated';
  s.updateBounds();
  s.displayScale.set(W / s.canvasBounds.width, H / s.canvasBounds.height);
}
