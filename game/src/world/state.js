// Shared world state: settings as the world reads them, zoom choice, device facts.
import { bus } from '../bus.js';
import { isTouchDevice, prefersReducedMotion, store } from './util.js';

export const world = {
  touch: isTouchDevice(),
  look: 'pixel',
  reducedMotion: prefersReducedMotion(),
  forceNight: null,      // null = local clock; number 0..1 = forced darkness (tests, debug)
  rain: null,            // null = decided by date; true/false forced
  muted: store.get('fdeg2.world.mute', false),
  music: store.get('fdeg2.world.music', true),
  minimap: store.get('fdeg2.world.minimap', true),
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
  document.body.classList.toggle('look-calm', world.look === 'calm');
  bus.emit('world:settings', { look: world.look, reducedMotion: world.reducedMotion, muted: world.muted });
}

export function chooseZoom(w, h, kind = 'city') {
  const m = Math.min(w, h);
  if (kind === 'city') {
    if (m < 520) return 2;
    if (m < 1100) return 3;
    return 4;
  }
  return 1;
}
