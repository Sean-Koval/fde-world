// World owner. Boots Phaser (pixelArt, whole-number zoom, canvas sized by fitView in world/state.js), the DOM HUD, audio, and the round UI.
import './ui/scale.js'; // the interface's size, set before anything is measured
import { installUI } from './ui/ui.js'; // first, so every screen's own CSS comes after the shared style
import Phaser from 'phaser';
import { bus } from './bus.js';
import { world, applySettings, fitView, watchSpeed } from './world/state.js';
import { loadPeopleModule } from './world/assets.js';
import { initAudio } from './audio/audio.js';
import { Hud } from './hud/hud.js';
import { BootScene } from './scenes/Boot.js';
import { CityScene } from './scenes/City.js';
import { OfficeScene } from './scenes/Office.js';
import { ZoneScene } from './scenes/Zone.js';
import { initDirector } from './world/director.js';
import { installHeldKeys } from './world/held.js';
import { litContext, litModes } from './world/lit.js';

installUI();
installHeldKeys(); // before anything else listens, so no handler can hide a key release from the movement code

const ROUND = import.meta.glob('./round/index.js');

async function start() {
  await loadPeopleModule();
  initAudio();
  const hud = new Hud(document.getElementById('hud'));
  world.hud = hud;
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    backgroundColor: '#0f1018',
    pixelArt: true,
    roundPixels: true,
    antialias: false,
    scale: { mode: Phaser.Scale.NONE, width: window.innerWidth, height: window.innerHeight, autoRound: true }, // fitView sizes it
    physics: { default: 'arcade', arcade: { gravity: { x: 0, y: 0 }, debug: false } },
    input: { activePointers: 3 },
    render: { powerPreference: 'high-performance' },
    // Phaser spends the first 120 frames after a start or a return to the tab at 1/60 s a frame, however long they really
    // took. At 10 frames a second that is 12 seconds of walking through treacle. Six frames is enough to skip the hitch.
    fps: { target: 60, smoothStep: true, panicMax: 6 },
    banner: false,
    callbacks: { preBoot: litContext, postBoot: litModes }, // light that stays behind people (world/lit.js)
    scene: [BootScene, CityScene, OfficeScene, ZoneScene],
  });
  world.game = game;
  window.__world = world;
  const fit = () => { try { fitView(game); } catch (e) { /* not ready */ } };
  game.events.once('ready', () => { fit(); watchSpeed(game); });
  window.addEventListener('resize', fit); window.addEventListener('orientationchange', fit);
  if (window.ResizeObserver) new ResizeObserver(fit).observe(document.getElementById('game'));
  initDirector(game, hud);
  bus.on('settings', applySettings);
  // The start screen stays until the street is drawn, then fades. It never takes a tap, and never outstays 15 seconds.
  const boot = document.getElementById('boot-msg'), since = Date.now();
  const lift = () => {
    if (!world.city?.player && world.look !== 'calm' && Date.now() - since < 15000) { setTimeout(lift, 60); return; }
    boot.classList.add('gone'); setTimeout(() => boot.remove(), 320);
  };
  if (boot) lift();

  const root = document.getElementById('round');
  const loader = ROUND['./round/index.js'];
  let roundOk = false;
  if (loader) {
    try {
      const mod = await loader();
      if (typeof mod.initRound === 'function') { await mod.initRound({ root }); roundOk = true; }
    } catch (e) { console.warn('[world] round UI failed to start; using the world stub', e); }
  }
  if (!roundOk) {
    const { initStubRound } = await import('./world/stub-round.js');
    initStubRound({ root });
  }
  world.roundLoaded = roundOk;
}
// Cloud saves (team server only): load a newer save from the server before anything reads the browser's copy.
async function cloud() {
  try {
    const { bootSync } = await import('./core/sync.js');
    const r = await bootSync();
    if (r.reload) { location.reload(); return false; }
  } catch (e) { console.warn('[world] cloud save check failed; playing from this browser', e); }
  return true;
}
cloud().then(ok => { if (ok) start(); });
