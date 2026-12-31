// A home or shop in Harbor Park you can walk into: a floor plan run by plan-room.js, with the real street outside its own
// windows. houseRoom(plan, def) gives the layout Zone.js asks for; the Zone scene is started with { id: the lot's id }.
// The floor and the ground round it are painted once for each hour and weather and kept, so going back in is instant.
import { Outside, surroundings, plantRound, weathered } from '../floors/outside.js';
import { GARDEN } from '../floors/round.js';
import { bakeFloor } from '../art/hd/bake.js';
import { hashStr } from '../world/util.js';
import { notes } from '../world/notes.js';
import { world } from '../world/state.js';
import { bus } from '../bus.js';
import { sfx } from '../audio/audio.js';
import { VISITS, loadVisits } from '../core/visits.js';
import { planRoom } from './plan-room.js';

const FACTS = notes('houses'), KEPT = 3;                 // where a floor's lamps and glass are, by picture; how many floors stay painted
export function scenery(id) {
  return (T, f, plan) => {
    const view = new Outside(T, id), sky = view.sky, night = Math.round((world.darkness || 0) * 4) / 4, key = `house_${id}_${night}_${sky.key}_${Math.round(sky.hour / 2)}_${plan.look || ''}`;
    return { view, night, key, bake() {
      if (T.exists(key) && FACTS[key]) return { ...FACTS[key], g: f.g };
      const env = { night, sky, view: true };
      try { Object.assign(env, { wear: cv => weathered(cv, sky), plant: (c, g, taken) => plantRound(T, c, g, taken, sky, hashStr(plan.id), plan), around: surroundings(T, view.st, sky, f), garden: GARDEN }); } catch (e) { console.warn('[world] street view', e); }
      const b = bakeFloor(plan, env), old = T.getTextureKeys().filter(k => k.startsWith('house_'));
      for (const k of old.slice(0, Math.max(0, old.length + 1 - KEPT))) { T.remove(k); delete FACTS[k]; }
      T.addCanvas(key, b.canvas); FACTS[key] = { lamps: b.lamps, screens: b.screens, glass: b.glass }; return b;
    } };
  };
}
export const houseRoom = (id, plan, def) => planRoom(plan, { ...def, id, scenery: scenery(id) });

// A shop: somebody behind the counter with a small problem for you (core/visits.js; the sheet is round/visit.js).
export function shopRoom(id, plan, { spots = [], notes: said = {}, hint }) {
  const v = VISITS[id], n = () => loadVisits()[id].length, all = v.cases.length;
  return houseRoom(id, plan, {
    outside: 'the street', host: { kind: 'keeper', id: v.who.id, title: v.who.role, seed: v.who.seed }, spots,
    hint: () => hint,
    info(z, s) {
      const tap = world.touch;
      if (s.kind === 'keeper') { const k = n(); return { title: `${v.who.name}, ${v.who.role.toLowerCase()}`, status: k === all ? 'You helped with everything. There\'s always more.' : k ? `Has another problem for you · ${k} of ${all} solved` : `Has a problem for you · ${v.skill}`, cls: k === all ? 'done' : 'ok', key: tap ? 'TAP TO TALK' : 'E TO TALK' }; }
      const q = said[s.kind]; return { title: q.title, status: q.status, cls: 'done', key: tap ? 'TAP TO LOOK' : 'E TO LOOK' };
    },
    interact(z, s) {
      if (s.kind === 'keeper') { sfx('blip', { speaker: v.who.id }); z.stopMoving(); bus.emit('hud:visit', { id }); return; }
      look(z, s, said[s.kind]);
    },
  });
}
// One line about a thing in the room, a new one each time you look.
export function look(z, s, q) {
  sfx(q.sound || 'paper'); const lines = typeof q.lines === 'function' ? q.lines() : q.lines, at = z.houseSaid ||= {}; at[s.kind] = ((at[s.kind] ?? -1) + 1) % lines.length;
  world.hud?.say(z, z.bizPieces?.[q.at || s.kind] || z.player, { key: 'biz-note', name: q.title, text: lines[at[s.kind]] });
}
