// World owner. Boots Phaser (pixelArt, integer zoom, Scale.RESIZE), the DOM HUD, audio, and the round UI.
import Phaser from 'phaser';
import { bus } from './bus.js';
import { world, applySettings } from './world/state.js';
import { loadPeopleModule } from './world/assets.js';
import { initAudio } from './audio/audio.js';
import { Hud } from './hud/hud.js';
import { BootScene } from './scenes/Boot.js';
import { CityScene } from './scenes/City.js';
import { OfficeScene } from './scenes/Office.js';
import { ZoneScene } from './scenes/Zone.js';
import { initDirector } from './world/director.js';
import { installHeldKeys } from './world/held.js';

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
    scale: { mode: Phaser.Scale.RESIZE, width: window.innerWidth, height: window.innerHeight, autoRound: true },
    physics: { default: 'arcade', arcade: { gravity: { x: 0, y: 0 }, debug: false } },
    input: { activePointers: 3 },
    render: { powerPreference: 'high-performance' },
    fps: { target: 60, smoothStep: true },
    banner: false,
    scene: [BootScene, CityScene, OfficeScene, ZoneScene],
  });
  world.game = game;
  window.__world = world;
  initDirector(game, hud);
  bus.on('settings', applySettings);
  document.getElementById('boot-msg')?.remove();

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
