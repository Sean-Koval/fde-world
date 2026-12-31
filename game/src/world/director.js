// Moves the world between city and engagement (office band) modes in response to round events.
import { bus } from '../bus.js';
import { world, fitView } from './state.js';
import { needScene, whenIdle } from './parts.js';
import { forgetMet } from './people.js';
import { allArt } from './assets.js';
import { takeAhead } from './ahead/index.js';
import { setMusicMode } from '../audio/audio.js';
import Phaser from 'phaser';

const nextFrame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));

export function initDirector(game, hud) {
  let lastOpen = null;
  const refresh = () => {
    try {
      fitView(game);
    } catch (e) { /* not ready */ }
  };

  // Opening and closing run one at a time, in order, so a quick leave and re-enter can't interleave
  // (a close finishing after an open used to stop the new office and leave you with no way out).
  let chain = Promise.resolve();
  const queue = (f) => (p) => { chain = chain.then(() => f(p)).catch(e => console.warn('[world] director', e)); return chain; };

  bus.on('round:open', queue(async (p) => {
    world.hud?.gameMenu?.close?.();
    const again = world.mode === 'office' && lastOpen?.scenarioId === p?.scenarioId;
    lastOpen = p;
    world.mode = 'office';
    document.body.classList.add('in-round');
    setMusicMode('office');
    await Promise.all([refresh(), needScene(game, 'Office')]);
    if (game.scene.isActive('City')) game.scene.sleep('City');
    if (game.scene.isActive('Office') || game.scene.isPaused('Office')) game.scene.stop('Office');
    takeAhead(game.textures, 'Office', p);
    game.scene.start('Office', { ...p, noEntrance: again });
    await hud.iris('open');
  }));

  bus.on('round:closed', queue(async ({ scenarioId } = {}) => {
    if (world.mode !== 'office') return;
    if (world.look !== 'calm') await hud.iris('close');
    if (game.scene.isActive('Office') || game.scene.isPaused('Office')) game.scene.stop('Office');
    document.body.classList.remove('in-round');
    await refresh();
    world.mode = 'city';
    const city = game.scene.getScene('City');
    if (game.scene.isSleeping('City')) game.scene.wake('City');
    city?.returnToDoor?.(scenarioId || lastOpen?.scenarioId);
    setMusicMode('city');
    await nextFrame();
    await hud.iris('open');
    whenIdle().then(() => { forgetMet(game); forgetMet(game, 'ppl_x_', 40); }); // nobody on a stage goes, wherever you are by then
  }));

  // Side zones past the city's road ends. The city sleeps while you're out there, like it does for an office.
  const stopZone = () => {
    if (game.scene.isActive('Zone') || game.scene.isPaused('Zone') || game.scene.isSleeping('Zone')) game.scene.stop('Zone');
    document.body.classList.remove('in-zone');
  };
  bus.on('zone:enter', queue(async ({ id, from = null, y } = {}) => {
    world.hud?.gameMenu?.close?.();
    world.hud?.hidePrompt?.();
    await Promise.all([needScene(game, 'Zone'), allArt(game.textures), world.look !== 'calm' && hud.iris('close')]);
    if (game.scene.isActive('City')) game.scene.sleep('City');
    stopZone();
    document.body.classList.add('in-zone');
    world.mode = 'zone';
    await refresh();
    takeAhead(game.textures, 'Zone', { id });
    game.scene.start('Zone', { id, from, y });
    await nextFrame();
    await hud.iris('open');
  }));
  // opts.to: the place the zone lets you out into (the Docks' east path goes to Harbor Park); the city may rebuild.
  bus.on('zone:leave', queue(async ({ id, ...opts } = {}) => {
    if (world.mode !== 'zone') return;
    world.hud?.hidePrompt?.();
    if (world.look !== 'calm') await hud.iris('close');
    stopZone();
    world.mode = 'city';
    await refresh();
    const city = game.scene.getScene('City');
    if (game.scene.isSleeping('City') || game.scene.isPaused('City')) game.scene.wake('City');
    await city?.arriveFromZone?.(id, opts);
    await nextFrame();
    await hud.iris('open');
  }));

  // Into the Spire, between its floors and back out, or into a zone's business and out: the same Zone scene restarted
  // with another floor (0 = outside) or room (null = outside).
  bus.on('zone:goto', queue(async ({ id = 'spire', floor = 0, room = null, from = null } = {}) => {
    if (world.mode !== 'zone') return;
    world.hud?.hidePrompt?.();
    if (world.look !== 'calm') await hud.iris('close');
    stopZone();
    await Promise.all([nextFrame(), needScene(game, 'Zone')]);
    document.body.classList.add('in-zone');
    takeAhead(game.textures, 'Zone', { id, floor, room });
    game.scene.start('Zone', { id, floor, room, from });
    await nextFrame();
    await hud.iris('open');
  }));

  // Last-resort way out: whatever state the door, office or iris is in, put the player back in the city.
  bus.on('world:rescue', queue(async ({ scenarioId, placed } = {}) => {
    if (game.scene.isActive('Office') || game.scene.isPaused('Office')) game.scene.stop('Office');
    stopZone();
    document.body.classList.remove('in-round');
    world.paused = false;
    await refresh();
    world.mode = 'city';
    const city = game.scene.getScene('City');
    if (game.scene.isSleeping('City') || game.scene.isPaused('City')) game.scene.wake('City');
    if (!placed) city?.returnToDoor?.(scenarioId || lastOpen?.scenarioId);
    setMusicMode('city');
    await nextFrame();
    hud.irisClosed = true; // force it open even if a close was cut short
    await hud.iris('open');
  }));

  // While a document covers the room, the room behind it draws a few times a second, so typing, dragging and the board
  // stay quick on a slow computer. Everything in the room carries on at its usual pace.
  bus.on('world:hush', ({ on } = {}) => {
    const L = game.loop, fps = on ? (L.actualFps < 45 ? 3 : 12) : 0;
    if (!!on === !!L.hasFpsLimit) return;
    L.fpsLimit = fps; L.hasFpsLimit = fps > 0; L._limitRate = fps ? 1000 / fps : 0; L.delta = 0;
    if (L.raf) L.raf.callback = fps ? L.stepLimitFPS.bind(L) : L.step.bind(L);
  });

  bus.on('world:settings', (s) => {
    const calm = s.look === 'calm';
    // Phaser's TimeStep has no `sleeping` flag: `running` is the truth. (Reading `sleeping` meant Plain list
    // put the city to sleep and switching back to Pixel city never woke it, so the game looked frozen.)
    if (calm && game.loop.running) game.loop.sleep();
    if (!calm && !game.loop.running) { game.loop.wake(); refresh(); }
    setMusicMode(calm ? 'off' : world.mode === 'office' ? 'office' : 'city');
    // A scene that hasn't been built yet has nothing to apply to; one failing must not stop the other.
    for (const k of ['City', 'Office', 'Zone']) {
      const sc = game.scene.getScene(k);
      if (!sc || !sc.sys?.settings || sc.sys.settings.status < Phaser.Scenes.CREATING) continue;
      try { sc.applyMotion?.(); } catch (e) { console.warn('[world] applyMotion', k, e); }
    }
  });

  window.addEventListener('resize', () => refresh());
}
