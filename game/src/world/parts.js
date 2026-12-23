// The parts of the game that load after the street is up: the insides of businesses, the side areas and the round UI.
// In the published page each is a file of its own (vite.config.js, FDE_WEB); in the one-file build they are all there
// from the start and the same calls answer at once.
const SCENES = {
  Office: () => import('../scenes/Office.js').then((m) => m.OfficeScene),
  Zone: () => import('../scenes/Zone.js').then((m) => m.ZoneScene),
};
const got = {};
// Loads a scene's code ahead of time, so the door that needs it opens at once. A failed load is tried again next time.
export const fetchScene = (key) => (got[key] ||= SCENES[key]().catch((e) => { got[key] = null; throw e; }));
// The scene is in the game and can be started.
export async function needScene(game, key) {
  if (game.scene.getScene(key)) return;
  const S = await fetchScene(key);
  if (!game.scene.getScene(key)) game.scene.add(key, S, false);
}
// Runs f when the page has a moment to spare, and in any case within ms.
export const whenIdle = (ms = 1500) => new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(() => r(), { timeout: ms }) : setTimeout(r, 60)));
