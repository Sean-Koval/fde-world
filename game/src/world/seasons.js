// Seasons and weather. The season comes from the local month (Dec-Feb winter, Mar-May spring, Jun-Aug summer,
// Sep-Nov fall) unless the player picks one in Settings; the weather is drawn once per day from that season's odds
// (deterministic per date, like the old rain roll) unless the player picks one.
// The art is seasonal through the atlases themselves: tiles, props and buildings are canvas textures, and a season
// swaps their pixels for a seasonal copy built once (seasons-art.js) and cached. Nothing runs per frame, and every
// scene that draws from the atlases (city, side zones) changes with them.
import { world } from './state.js';
import { hashStr } from './util.js';
import { seasonAtlas, CHANGES } from './seasons-art.js';
import { refreshArt } from './density.js';

export const SEASONS = ['spring', 'summer', 'fall', 'winter'];
export const SEASON_LABEL = { spring: 'Spring', summer: 'Summer', fall: 'Fall', winter: 'Winter' };
export const WEATHERS = ['clear', 'rain', 'snow', 'fog'];

export function seasonOfMonth(m) { return m === 11 || m <= 1 ? 'winter' : m <= 4 ? 'spring' : m <= 7 ? 'summer' : 'fall'; }
// world.forceSeason (tests, debug) > the Settings pick (world.seasonPref) > the calendar
export function currentSeason(d = new Date()) {
  if (SEASONS.includes(world.forceSeason)) return world.forceSeason;
  if (SEASONS.includes(world.seasonPref)) return world.seasonPref;
  return seasonOfMonth(d.getMonth());
}
// Odds of each kind of day, per season; whatever is left is a clear day.
const ODDS = {
  winter: [['snow', 0.38], ['fog', 0.08], ['rain', 0.05]],
  spring: [['rain', 0.3], ['fog', 0.08]],
  summer: [['rain', 0.1]],
  fall: [['rain', 0.25], ['fog', 0.1]],
};
export function autoWeather(season, d = new Date()) {
  const h = hashStr(d.toDateString());
  const r = (h % 1000) / 1000, r2 = ((h >>> 12) % 1000) / 1000;
  let acc = 0;
  for (const [kind, p] of ODDS[season] || []) {
    acc += p;
    if (r < acc) return { kind, heavy: r2 < (kind === 'snow' ? 0.3 : season === 'summer' ? 0.5 : 0.2) };
  }
  return { kind: 'clear', heavy: false };
}
// world.forceWeather (tests) > the R key (world.rain) > the Settings pick (world.weatherPref) > the day's roll
export function currentWeather(season = currentSeason(), d = new Date()) {
  if (WEATHERS.includes(world.forceWeather)) return { kind: world.forceWeather, heavy: !!world.forceHeavy };
  if (world.rain === true) return { kind: 'rain', heavy: false };
  const w = WEATHERS.includes(world.weatherPref) ? { kind: world.weatherPref, heavy: false } : autoWeather(season, d);
  return world.rain === false && w.kind === 'rain' ? { kind: 'clear', heavy: false } : w;
}
// a wreath on the lamp posts in December, when it is winter in the city
export const isHoliday = (season, d = new Date()) => season === 'winter' && d.getMonth() === 11 && !world.noHoliday;

// ------------------------------------------------------------------ atlas swapping
const base = {};   // kind -> { img: ImageData (summer), meta }
const cache = {};  // `${kind}:${variant}` -> ImageData
const shown = {};  // kind -> variant now in the texture

// Called once at boot, after the art atlases became canvas textures.
// frames: A.frames from assets.js; a frame's meta.px says whether it was drawn at 2x or is old 1x art enlarged.
export function initSeasons(textures, tilesJson, artFrames = {}) {
  for (const kind of ['tiles', 'props', 'buildings']) {
    const key = 'art_' + kind;
    if (!textures.exists(key)) continue;
    const tex = textures.get(key);
    const canvas = tex.customData.big || tex.getSourceImage(), density = tex.customData.density || 1;
    if (!canvas || !canvas.getContext) continue;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    let meta;
    if (kind === 'tiles') meta = { json: tilesJson || {}, cols: Math.floor(canvas.width / 16) };
    else {
      const frames = {};
      for (const name of tex.getFrameNames()) { const f = tex.get(name); frames[name] = { x: f.cutX, y: f.cutY, w: f.cutWidth, h: f.cutHeight, px: artFrames[kind]?.[name]?.meta?.px || 1 }; }
      meta = { frames, density };
    }
    base[kind] = { img: ctx.getImageData(0, 0, canvas.width, canvas.height), meta, tex, ctx };
    shown[kind] = 'summer';
  }
}
function variantOf(kind, season, holiday) {
  if (!CHANGES[kind].includes(season)) return 'summer';
  return kind === 'props' && holiday ? season + '_holiday' : season;
}
// Put the season's art in the atlases. Returns true if anything changed. Seasonal copies are built on first use.
export function applySeasonArt(season, holiday = false) {
  let changed = false;
  for (const kind of Object.keys(base)) {
    const b = base[kind];
    const v = variantOf(kind, season, holiday);
    if (shown[kind] === v) continue;
    let img = b.img;
    if (v !== 'summer') {
      const ck = kind + ':' + v;
      if (!cache[ck]) {
        const copy = new ImageData(new Uint8ClampedArray(b.img.data), b.img.width, b.img.height);
        try { cache[ck] = seasonAtlas(kind, copy, season, b.meta, { holiday }); } catch (e) { console.warn('[world] seasonal art failed', kind, season, e); cache[ck] = b.img; }
      }
      img = cache[ck];
    }
    b.ctx.putImageData(img, 0, 0);
    refreshArt(b.tex);
    shown[kind] = v; changed = true;
  }
  world.seasonArt = { ...shown };
  return changed;
}
