// World owner. Boots Phaser (pixelArt, whole-number zoom, canvas sized by fitView in world/state.js), the DOM HUD, audio, and the round UI.
import './ui/scale.js'; // the interface's size, set before anything is measured
import { installUI } from './ui/ui.js'; // first, so every screen's own CSS comes after the shared style
import Phaser from 'phaser';
import './world/quicktex.js';
import { bus } from './bus.js';
import { world, applySettings, fitView, noCard, watchSpeed } from './world/state.js';
import { loadPeopleModule, allArt } from './world/assets.js';
import { initAudio } from './audio/audio.js';
import { Hud } from './hud/hud.js';
import { BootScene } from './scenes/Boot.js';
import { CityScene } from './scenes/City.js';
import { initDirector } from './world/director.js';
import { installHeldKeys } from './world/held.js';
import { SET } from './core/settings.js';
import { listCompanies } from './core/progress.js';
import { readConfig } from './core/backend.js';
import { aheadNow } from './world/ahead/index.js';
import { needScene, whenIdle } from './world/parts.js';
import { litContext, litModes } from './world/lit.js';

installUI();
installHeldKeys(); // before anything else listens, so no handler can hide a key release from the movement code

const ROUND = import.meta.glob('./round/index.js');
// What the round UI answers to. Pressed before it has loaded, these wait for it (bus.hold).
const FOR_ROUND = ['world:enter', 'round:rescue', 'hud:notes', 'hud:menu', 'hud:career', 'hud:resumeround', 'hud:reset', 'hud:learn', 'hud:tower', 'hud:worldmap', 'hud:yard', 'hud:docks', 'hud:works', 'hud:setting', 'hud:sound'];

const mark = (n) => { try { performance.mark('fde:' + n); } catch (e) { /* old browser */ } }; // read by tools/perf/speed.mjs
mark('code');
async function start() {
  await loadPeopleModule();
  bus.hold(FOR_ROUND);
  bus.on('settings', applySettings);
  applySettings({ ...SET });             // the season, the weather and the look are the player's from the first picture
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
    render: { powerPreference: 'high-performance', ...(noCard() ? { maxTextures: 2 } : {}) },
    // Phaser spends the first 120 frames after a start or a return to the tab at 1/60 s a frame, however long they really
    // took. At 10 frames a second that is 12 seconds of walking through treacle. Six frames is enough to skip the hitch.
    fps: { target: 60, smoothStep: true, panicMax: 6 },
    banner: false,
    audio: { noAudio: true },           // the sound is audio/audio.js's
    disablePreFX: true, disablePostFX: true, // no Phaser effects are used, and setting them up takes longer than a street
    callbacks: { preBoot: litContext, postBoot: litModes }, // light that stays behind people (world/lit.js)
    scene: [BootScene, CityScene], // the insides and the side areas join when they are needed (world/parts.js)
  });
  world.game = game; mark('game');
  window.__world = world; world.aheadNow = aheadNow;
  const fit = () => { try { fitView(game); } catch (e) { /* not ready */ } };
  game.events.once('ready', () => { fit(); watchSpeed(game); });
  window.addEventListener('resize', fit); window.addEventListener('orientationchange', fit);
  if (window.ResizeObserver) new ResizeObserver(fit).observe(document.getElementById('game'));
  initDirector(game, hud);
  // The start screen stays until the street is drawn, then fades. It never takes a tap, and never outstays 15 seconds.
  const street = new Promise((up) => {
    if (world.look === 'calm') { up(); return; }
    const off = bus.on('world:ready', () => { off(); requestAnimationFrame(() => setTimeout(up)); }); setTimeout(up, 15000); // once it is on screen
  });
  const boot = document.getElementById('boot-msg');
  if (boot) street.then(() => { boot.classList.add('gone'); setTimeout(() => boot.remove(), 160); });

  // Everything else loads behind the street, what is wanted soonest first.
  await street; mark('street');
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
  bus.release(); mark('round');
  world.roundLoaded = roundOk;
  await whenIdle(); hud.gameMenu?.warm?.();
  await whenIdle(); allArt(game.textures);
  import('./world/mapview.js').then(async (m) => { await allArt(game.textures); await whenIdle(3000); m.paintAhead(listCompanies()); }).catch(() => { /* it is painted when it is opened */ });
  for (const k of ['Office', 'Zone']) { await whenIdle(); await needScene(game, k).catch(() => { /* asked for again at the door */ }); }
  await allArt(game.textures); await whenIdle(3000);
  import('./world/ahead/scout.js').then((m) => m.scout()).catch(() => { /* places are painted when you enter them */ });
}
// Cloud saves (team server only): load a newer save from the server before anything reads the browser's copy.
async function cloud() {
  if (!readConfig(window)) return true;
  try {
    const { bootSync } = await import('./core/sync.js');
    const r = await bootSync();
    if (r.reload) { location.reload(); return false; }
  } catch (e) { console.warn('[world] cloud save check failed; playing from this browser', e); }
  return true;
}
cloud().then(ok => { if (ok) start(); });
