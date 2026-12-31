// Wind: everything that grows leans with it. A gust crosses the map from the west every few seconds, so trees sway one
// after another, grass ripples, and between gusts it all just breathes. Done where sprites become triangles: the top
// corners of a plant's quad are pushed sideways and its feet stay put, so it costs no extra drawing and no extra frames.
import { world } from './state.js';
import { currentWeather, currentSeason } from './seasons.js';

let now = 0, force = 1;
// how far (world units) the top of a plant standing at x, y leans right now; reach: how bendy it is
export function lean(x, y, reach, t = now, f = force) {
  const g = t * 0.55 - x * 0.0085 - y * 0.0021, gust = Math.max(0, Math.sin(g)) ** 6 + 0.55 * Math.max(0, Math.sin(g * 0.41 + 2)) ** 8;
  return reach * f * (0.22 * Math.sin(t * 1.5 + x * 0.05 + y * 0.03) + gust * (0.95 + 0.35 * Math.sin(t * 5.1 + x * 0.11)));
}
// Patch the sprite batcher once per game (Phaser's own pipeline, so nothing else about drawing changes).
export function startWind(game) {
  const mp = game.renderer.pipelines?.get?.('MultiPipeline'); if (!mp || mp.windy) return;
  mp.windy = true;
  const quad = mp.batchQuad;
  mp.batchQuad = function (go, x0, y0, x1, y1, x2, y2, x3, y3, ...rest) {
    if (go && go.bend && !world.reducedMotion) {
      const k = lean(go.x, go.y, go.bend) * (go.scene?.cameras.main.zoom || 1);
      x0 += k; x3 += k;
    }
    return quad.call(this, go, x0, y0, x1, y1, x2, y2, x3, y3, ...rest);
  };
}
export function blow(time) {
  now = time / 1000;
  const w = currentWeather(currentSeason())?.kind;
  force += ((w === 'rain' ? 1.8 : w === 'snow' ? 1.2 : 1) - force) * 0.02;
}
export const BEND = { tree_round: 1.7, tree_pine: 1.2, bush: 0.7, flower_bed: 0.5, planter: 0.4, wild_grass: 2.4, wild_fern: 1.4, wild_reed: 2.6, wild_flowers: 1.8, wild_flowers_b: 1.8, wild_flowers_c: 1.8, wild_border_a: 0.8, wild_border_b: 0.8, wild_border_c: 0.8, tub_olive: 0.8, tub_ball: 0.3 };
// how bendy a frame or prop name is (0: not at all)
export const bendOf = (name) => BEND[name] ?? (name.startsWith('tree_round') ? BEND.tree_round : name.startsWith('tree_pine') ? BEND.tree_pine : 0);
