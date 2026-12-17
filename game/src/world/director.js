// Moves the world between city and engagement (office band) modes in response to round events.
import { bus } from '../bus.js';
import { world } from './state.js';
import { setMusicMode } from '../audio/audio.js';

const nextFrame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));

export function initDirector(game, hud) {
  let lastOpen = null;
  const refresh = async () => {
    await nextFrame();
    try {
      const el = document.getElementById('game');
      const w = el.clientWidth, h = el.clientHeight;
      if (w > 0 && h > 0 && (w !== game.scale.gameSize.width || h !== game.scale.gameSize.height)) { game.scale.getParentBounds(); game.scale.resize(w, h); }
    } catch (e) { /* not ready */ }
  };

  bus.on('round:open', async (p) => {
    const again = world.mode === 'office' && lastOpen?.scenarioId === p?.scenarioId;
    lastOpen = p;
    world.mode = 'office';
    document.body.classList.add('in-round');
    setMusicMode('office');
    await refresh();
    if (game.scene.isActive('City')) game.scene.sleep('City');
    if (game.scene.isActive('Office') || game.scene.isPaused('Office')) game.scene.stop('Office');
    game.scene.start('Office', { ...p, noEntrance: again });
    await hud.iris('open');
  });

  bus.on('round:closed', async ({ scenarioId } = {}) => {
    if (world.mode !== 'office') return;
    if (world.look !== 'calm') await hud.iris('close', null, null, 380);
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
  });

  bus.on('world:settings', (s) => {
    const calm = s.look === 'calm';
    if (calm && !game.loop.sleeping) game.loop.sleep();
    if (!calm && game.loop.sleeping) { game.loop.wake(); refresh(); }
    setMusicMode(calm ? 'off' : world.mode === 'office' ? 'office' : 'city');
    for (const k of ['City', 'Office']) game.scene.getScene(k)?.applyMotion?.();
  });

  window.addEventListener('resize', () => refresh());
}
