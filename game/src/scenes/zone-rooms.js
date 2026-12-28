// Inside the side zones' three businesses: the Harbour Master's office (Decomposition Docks), the Drafting Hall
// (Blueprint Works) and the Switch House (Integration Yard). Each is a room you walk into from the building's door,
// served by the same Zone scene as the outside (data { id, room: 'inside' }), the way the Spire's floors are.
// The office and the Switch House are drawn in room-harbour.js and room-switch.js (what they share: room-kit.js). The
// Drafting Hall is a floor plan like the companies' (floors/side/works.js, drawn by plan-room.js). In them:
//   Harbour Master's office: Captain Ines Vale at her desk, the manifest board (Load the Ship), the chart table
//     (First Crate) and the harbour log (how many jobs have sailed).
//   Drafting Hall: Teo Halden at the lead's desk, the big drafting board (Draft and Test), the incident wall
//     (Find the Break) and the plan chest (stars per level).
//   Switch House: Juno Okafor by the levers, the switch console (the Yard and your rank), the patch panel
//     (Map the Fields), the night clock (Night Run), the log printer (Log Detective) and the service log cabinet.
// Everyone else at work in there has a line or two of their own.
import { bus } from '../bus.js';
import { world } from '../world/state.js';
import { sfx } from '../audio/audio.js';
import { planRoom, talkTo } from './plan-room.js';
import worksPlan from '../floors/side/works.js';
import { LEVELS as WORK_LEVELS, BRIEFS, loadWorks, worksLine, levelOpen as worksOpen, starsOf, WORKS, BREAK_N } from '../core/works.js';
import { HARBOUR_ROOM } from './room-harbour.js';
import { SWITCH_ROOM } from './room-switch.js';
import { SHOPS } from './room-shops.js';
import { HOME } from './room-home.js';

const stop = (z) => z.stopMoving();

/* ------------------------------------------------------------------ the Drafting Hall */

const DH_NAME = 'Teo Halden, design lead';
const DH_LINES = [
  'This is where the Works draws a system before anyone builds it. Draw it here, break it on the rig, then build it.',
  'The big board runs Draft and Test: lay the request path out in order and put the watching parts on the rail.',
  'Every design here meets a bad day: a spike, an injected instruction, a slow model, a write that needs a person\'s OK.',
  'The incident wall is Find the Break. A finished design and an incident: point at the part that fails first. It\'s rarely the one that\'s missing.',
  'Put the cheap, certain checks before the model. Deterministic first, the model where you need judgement.',
  'Evals go on the rail, not the path. They watch every request without standing in the way of one.',
];
const WORKS_ROOM = {
  id: 'works', outside: 'the works', view: 'works', setup: () => loadWorks(),
  host: { kind: 'lead', id: 'works-lead', title: 'Design lead', seed: 71 },
  spots: [{ kind: 'drafting', at: 'board' }, { kind: 'incidents', at: 'wall' }, { kind: 'plans', at: 'chest' }],
  hint: touch => `The Drafting Hall. ${touch ? 'Tap' : 'Walk up to'} the big drafting board for Draft and Test, or the incident wall for Find the Break. Walk out the door at the bottom to go back.`,
  info(z, spot) {
    const tap = world.touch;
    if (spot.kind === 'lead') return { title: DH_NAME, status: 'Signs off every design that leaves the hall.', cls: 'done', key: tap ? 'TAP TO TALK' : 'E TO TALK' };
    if (spot.kind === 'drafting') return { title: 'Drafting board', status: `Draft and Test · ${worksLine()}`, cls: 'ok', key: tap ? 'TAP TO DRAW' : 'E TO DRAW' };
    if (spot.kind === 'incidents') { const b = WORKS.breaks; return { title: 'Incident wall', status: b.tries ? `Find the Break · best ${b.best} of ${BREAK_N}` : 'Find the Break: which part fails first?', cls: 'ok', key: tap ? 'TAP TO PLAY' : 'E TO PLAY' }; }
    return { title: 'Plan chest', status: 'Your stars, level by level.', cls: 'done', key: tap ? 'TAP TO LOOK' : 'E TO LOOK' };
  },
  interact(z, spot) {
    if (spot.kind === 'lead') { talkTo(z, z.bizHost, DH_LINES, 'works-lead', DH_NAME); return; }
    if (spot.kind === 'drafting') { sfx('paper'); stop(z); bus.emit('hud:works', {}); return; }
    if (spot.kind === 'incidents') { sfx('click'); stop(z); bus.emit('hud:works', { game: 'breaks' }); return; }
    sfx('paper');
    const rows = WORK_LEVELS.map(L => {
      const bs = BRIEFS.filter(b => b.level === L.n), got = bs.reduce((n, b) => n + starsOf(b.id), 0);
      return worksOpen(L.n) ? `${L.name} ${got} of ${bs.length * 3}` : `${L.name} locked`;
    });
    world.hud?.say(z, z.bizPieces.chest, { key: 'biz-note', name: 'Plan chest', text: `${rows.join('. ')}.` });
  },
};

// Homes and shops of Harbor Park, by lot: straight in from the street and back out to it (world/housedoor.js).
const made = {};
export const houseRoomOf = (id) => made[id] ||= (SHOPS[id] || HOME[id])?.();
export const ROOM_LAYOUTS = { docks: HARBOUR_ROOM, works: planRoom(worksPlan, WORKS_ROOM), yard: SWITCH_ROOM };
// Speech keys of the people inside, so the prompt hides while they talk.
export const ROOM_GUIDE_KEYS = { harbourmaster: 'docks-master', lead: 'works-lead', operator: 'yard-operator', log: 'biz-note', plans: 'biz-note', worker: 'side-worker', cat: 'biz-note', bed: 'biz-note', keeps: 'biz-note', wobbly: 'biz-note', menu: 'biz-note', oven: 'biz-note', racks: 'biz-note', unfinished: 'biz-note', stacks: 'biz-note', buckets: 'biz-note', board: 'biz-note' };
