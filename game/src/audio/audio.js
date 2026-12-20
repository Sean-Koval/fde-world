// All sound is synthesized at runtime with WebAudio (no files). Audio starts only after a user gesture.
// Listens to the `sfx` bus event: {name, pitch?, speaker?}. Names: blip, door, step, stamp, paper, alert, success,
// fail, click, type, levelup (+ world extras: whoosh, pop, car).
import { bus } from '../bus.js';
import { hashStr, store } from '../world/util.js';

let ac = null, master = null, sfxBus = null, musicBus = null, noiseBuf = null;
let muted = store.get('fdeg2.world.mute', false);
let musicOn = store.get('fdeg2.world.music', true);
let musicMode = 'city';
let unlocked = false;

function ensure() {
  if (ac) return ac;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  try { ac = new AC(); } catch (e) { return null; }
  master = ac.createGain(); master.gain.value = muted ? 0 : 0.8; master.connect(ac.destination);
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 4; comp.connect(master);
  sfxBus = ac.createGain(); sfxBus.gain.value = 0.55; sfxBus.connect(comp);
  musicBus = ac.createGain(); musicBus.gain.value = 0; musicBus.connect(comp);
  noiseBuf = ac.createBuffer(1, ac.sampleRate * 1, ac.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return ac;
}
function unlock() {
  if (unlocked) return;
  if (!ensure()) return;
  unlocked = true;
  if (ac.state === 'suspended') ac.resume().catch(() => {});
  startMusic();
}
export function initAudio() {
  const once = () => { unlock(); };
  for (const ev of ['pointerdown', 'keydown', 'touchstart']) window.addEventListener(ev, once, { passive: true, capture: true });
  bus.on('sfx', (p) => sfx(p?.name, p));
  document.addEventListener('visibilitychange', () => {
    if (!ac) return;
    if (document.hidden) ac.suspend().catch(() => {}); else if (unlocked) ac.resume().catch(() => {});
  });
}
export function isMuted() { return muted; }
export function setMuted(m) {
  muted = !!m; store.set('fdeg2.world.mute', muted);
  if (master) master.gain.setTargetAtTime(muted ? 0 : 0.8, ac.currentTime, 0.05);
}
export function isMusicOn() { return musicOn; }
export function setMusic(on) {
  musicOn = !!on; store.set('fdeg2.world.music', musicOn);
  if (musicBus) musicBus.gain.setTargetAtTime(musicOn ? musicLevel() : 0, ac.currentTime, 0.4);
}
export function setMusicMode(mode) {
  musicMode = mode;
  if (musicBus) musicBus.gain.setTargetAtTime(musicOn ? musicLevel() : 0, ac.currentTime, 0.6);
}
const musicLevel = () => (musicMode === 'city' ? 0.11 : musicMode === 'office' ? 0.05 : 0);

// ------------------------------------------------------------ primitives
function env(g, t, a, peak, dur) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
}
function tone(f, dur, { type = 'square', vol = 0.2, slide = null, at = 0, attack = 0.005, dest = null } = {}) {
  const t = ac.currentTime + at;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
  env(g, t, attack, vol, dur);
  o.connect(g); g.connect(dest || sfxBus); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, { vol = 0.2, type = 'lowpass', freq = 1200, q = 1, sweep = null, at = 0, dest = null } = {}) {
  const t = ac.currentTime + at;
  const s = ac.createBufferSource(); s.buffer = noiseBuf; s.playbackRate.value = 0.8 + Math.random() * 0.4;
  const f = ac.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
  if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, t + dur);
  const g = ac.createGain(); env(g, t, 0.004, vol, dur);
  s.connect(f); f.connect(g); g.connect(dest || sfxBus); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
}

let lastStep = 0, stepAlt = 0;
export function sfx(name, opts = {}) {
  if (!name) return;
  if (!unlocked || !ac || muted) return;
  const p = opts.pitch || (opts.speaker ? 0.8 + (hashStr(String(opts.speaker)) % 9) / 12 : 1);
  switch (name) {
    case 'blip': tone(520 * p, 0.045, { type: 'square', vol: 0.07 }); break;
    case 'type': tone(1400 + Math.random() * 500, 0.018, { type: 'square', vol: 0.025 }); break;
    case 'click': tone(1100, 0.03, { type: 'square', vol: 0.06 }); tone(1650, 0.02, { type: 'square', vol: 0.03, at: 0.02 }); break;
    case 'step': {
      const now = ac.currentTime; if (now - lastStep < 0.12) return; lastStep = now; stepAlt ^= 1;
      noise(0.05, { vol: (opts.vol || 0.09), type: 'lowpass', freq: stepAlt ? 700 : 520, q: 2 });
      tone(stepAlt ? 95 : 85, 0.04, { type: 'sine', vol: 0.06 });
      break;
    }
    case 'door':
      tone(160, 0.35, { type: 'sawtooth', vol: 0.05, slide: 110, attack: 0.04 });
      noise(0.12, { vol: 0.16, freq: 400, at: 0.25 }); tone(70, 0.15, { type: 'sine', vol: 0.22, at: 0.26 });
      break;
    case 'stamp': tone(140 * p, 0.2, { type: 'sine', vol: 0.35, slide: 45 * p }); noise(0.06, { vol: 0.3, freq: 2500, type: 'bandpass' }); break;
    case 'paper': noise(0.22, { vol: 0.12, type: 'bandpass', freq: 1800, sweep: 5000, q: 0.8 }); break;
    case 'whoosh': noise(0.35, { vol: 0.1, type: 'bandpass', freq: 300, sweep: 2400, q: 0.7 }); break;
    case 'pop': tone(600, 0.08, { type: 'sine', vol: 0.12, slide: 1200 }); break;
    case 'car': noise(0.4, { vol: 0.04, type: 'lowpass', freq: 220 }); break;
    case 'bell': { // the tram's soft two-note bell
      const v = Math.max(0.15, Math.min(1, opts.vol ?? 1));
      tone(1318, 0.5, { type: 'sine', vol: 0.05 * v, attack: 0.004 }); tone(2637, 0.25, { type: 'sine', vol: 0.012 * v });
      tone(1046, 0.6, { type: 'sine', vol: 0.045 * v, at: 0.2, attack: 0.004 }); tone(2093, 0.3, { type: 'sine', vol: 0.01 * v, at: 0.2 });
      break;
    }
    case 'honk': tone(392, 0.12, { type: 'square', vol: 0.05 }); tone(392, 0.16, { type: 'square', vol: 0.05, at: 0.16 }); tone(494, 0.16, { type: 'square', vol: 0.03, at: 0.16 }); break;
    case 'alert': tone(880, 0.09, { vol: 0.08 }); tone(660, 0.12, { vol: 0.08, at: 0.1 }); tone(880, 0.12, { vol: 0.08, at: 0.22 }); break;
    case 'success': [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.14, { vol: 0.07, at: i * 0.07, type: i === 3 ? 'triangle' : 'square' })); break;
    case 'fail': [392, 330, 262].forEach((f, i) => tone(f, 0.18, { vol: 0.07, at: i * 0.11, type: 'triangle' })); tone(196, 0.3, { vol: 0.06, at: 0.33, type: 'square' }); break;
    case 'levelup':
      [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.12, { vol: 0.07, at: i * 0.06 }));
      [2093, 2637, 3136].forEach((f, i) => tone(f, 0.25, { vol: 0.03, at: 0.4 + i * 0.05, type: 'triangle' }));
      break;
    default: tone(440 * p, 0.05, { vol: 0.05 });
  }
}

// ------------------------------------------------------------ ambient chiptune (gentle, procedural)
const CHORDS = [ // C maj7, A min7, F maj7, G6 (as midi)
  [48, 55, 59, 64], [45, 52, 55, 60], [41, 48, 52, 57], [43, 50, 55, 59],
  [48, 52, 55, 62], [45, 52, 57, 60], [41, 48, 53, 57], [43, 47, 50, 55],
];
const PENTA = [60, 62, 64, 67, 69, 72, 74, 76];
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
let schedTimer = null, nextT = 0, step = 0, melodySeed = 7;
function rnd() { melodySeed = (melodySeed * 16807) % 2147483647; return melodySeed / 2147483647; }
function startMusic() {
  if (schedTimer || !ac) return;
  musicBus.gain.setTargetAtTime(musicOn ? musicLevel() : 0, ac.currentTime, 1.5);
  const filt = ac.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 2200; filt.connect(musicBus);
  const spb = 60 / 78 / 2; // eighth notes at 78 bpm
  nextT = ac.currentTime + 0.2;
  const tick = () => {
    if (!ac || ac.state !== 'running') return;
    while (nextT < ac.currentTime + 0.35) {
      const bar = Math.floor(step / 8) % CHORDS.length, beat = step % 8;
      const ch = CHORDS[bar];
      const t0 = nextT - ac.currentTime;
      if (beat === 0 || beat === 4) tone(mtof(ch[0] - 12 + (beat === 4 ? 7 : 0)), spb * 3.2, { type: 'triangle', vol: 0.5, at: t0, attack: 0.01, dest: filt });
      const arp = ch[[0, 1, 2, 3, 2, 1, 2, 3][beat]] + 12;
      tone(mtof(arp), spb * 0.9, { type: 'square', vol: 0.09, at: t0, attack: 0.01, dest: filt });
      if (beat % 2 === 0 && rnd() < 0.32) tone(mtof(PENTA[(rnd() * PENTA.length) | 0] + 12), spb * 1.8, { type: 'triangle', vol: 0.16, at: t0, attack: 0.02, dest: filt });
      if (beat === 2 || beat === 6) noise(0.03, { vol: 0.05, type: 'highpass', freq: 6000, at: t0, dest: filt });
      nextT += spb; step++;
    }
  };
  schedTimer = setInterval(tick, 90);
}
