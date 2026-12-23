// Inside the side zones' three businesses: the Harbour Master's office (Decomposition Docks), the Drafting Hall
// (Blueprint Works) and the Switch House (Integration Yard). You walk in from the building's door; the same Zone scene as
// the outside serves it (data { id, room: 'inside' }). The floors are plans, like the companies' (floors/side, drawn by
// scenes/plan-room.js). Here is what each one's people and furniture do:
//   Harbour Master's office: Captain Ines Vale at her desk, the sailings board (Load the Ship), the chart table
//     (First Crate) and the harbour log (how many jobs have sailed).
//   Drafting Hall: Teo Halden at the lead's desk, the big drafting board (Draft and Test), the incident wall
//     (Find the Break) and the plan chest (stars per level).
//   Switch House: Juno Okafor by the lever frame, the levers (the Yard and your rank), the patch panel (Wire It Up), the
//     teleprinter (Log Detective) and the service record cards.
// Everyone else at work in there has a line or two of their own (plan.staff).
import { bus } from '../bus.js';
import { world } from '../world/state.js';
import { sfx } from '../audio/audio.js';
import { hash2 } from '../world/util.js';
import { planRoom, talkTo } from './plan-room.js';
import docksPlan from '../floors/side/docks.js';
import worksPlan from '../floors/side/works.js';
import yardPlan from '../floors/side/yard.js';
import { SIGNALS } from '../art/hd/sets/side.js';
import { MOUNTS } from '../art/hd/mounts.js';
import { PUZZLES, DOCKS, DRILL_N, loadDocks, docksLine, totalStars as docksStars, maxStars as docksMax, clearedCount } from '../core/docks.js';
import { LEVELS as WORK_LEVELS, BRIEFS, loadWorks, worksLine, levelOpen as worksOpen, starsOf, WORKS, BREAK_N } from '../core/works.js';
import { SYSTEMS, YARD, loadYard, yardLine, rankOf, metCount, WIRE_N, LOG_N } from '../core/yard.js';

const stop = (z) => z.stopMoving();

/* ------------------------------------------------------------------ the Harbour Master's office */

const HM_NAME = 'Captain Ines Vale, harbour master';
function harbourLines() {
  const n = clearedCount(), sailed = n ? `${n} of ${PUZZLES.length} jobs have sailed with two stars or more. ` : '';
  return [
    'Welcome aboard. Every ship out of this harbour carries the first slice of somebody\'s job, and nothing more.',
    'The manifest board has every job waiting. Load the crates that belong in the first sailing and leave the rest on the dock.',
    'A crate that needs another one goes in after it. Load it first and the whole plan sinks, however urgent it looks.',
    'The decoys are the clever part: nice-to-haves, gold plating, the thing somebody senior mentioned in passing. Leave them.',
    'When the hold shrinks at the gangway, the customer has moved the deadline. Re-plan the load. Don\'t cram.',
    `${sailed}The chart table runs First Crate: two crates from one job, which goes first. Quick practice between sailings.`,
  ];
}
const HARBOUR = {
  id: 'docks', outside: 'the quay', view: 'quay', setup: () => loadDocks(),
  host: { kind: 'harbourmaster', id: 'docks-master', title: 'Harbour master', seed: 61 },
  spots: [{ kind: 'board', at: 'board' }, { kind: 'chart', at: 'chart' }, { kind: 'log', at: 'log' }],
  hint: touch => `The Harbour Master's office. ${touch ? 'Tap' : 'Walk up to'} the manifest board for Load the Ship, or the chart table for First Crate. ${touch ? 'Walk out the door' : 'Walk out the door at the bottom'} to go back.`,
  info(z, spot) {
    const tap = world.touch;
    if (spot.kind === 'harbourmaster') return { title: HM_NAME, status: 'Runs the harbour and every sailing.', cls: 'done', key: tap ? 'TAP TO TALK' : 'E TO TALK' };
    if (spot.kind === 'board') return { title: 'Manifest board', status: `Load the Ship · ${docksStars()} of ${docksMax()} stars`, cls: 'ok', key: tap ? 'TAP TO PICK A JOB' : 'E TO PICK A JOB' };
    if (spot.kind === 'chart') { const d = DOCKS.drill; return { title: 'Chart table', status: d.tries ? `First Crate · best ${d.best} of ${DRILL_N}` : 'First Crate: which crate loads first?', cls: 'ok', key: tap ? 'TAP TO PLAY' : 'E TO PLAY' }; }
    return { title: 'Harbour log', status: docksLine(), cls: 'done', key: tap ? 'TAP TO READ' : 'E TO READ' };
  },
  interact(z, spot) {
    if (spot.kind === 'harbourmaster') { talkTo(z, z.bizHost, harbourLines(), 'docks-master', HM_NAME); return; }
    if (spot.kind === 'board') { sfx('paper'); stop(z); bus.emit('hud:docks', { view: 'jobs' }); return; }
    if (spot.kind === 'chart') { sfx('paper'); stop(z); bus.emit('hud:docks', { view: 'drill' }); return; }
    sfx('paper');
    const n = clearedCount();
    world.hud?.say(z, z.bizPieces.log, { key: 'biz-note', name: 'Harbour log', text: n ? `${n} of ${PUZZLES.length} jobs sailed with two stars or more, ${docksStars()} of ${docksMax()} stars in all. ${DOCKS.drill.tries ? `Best First Crate run: ${DOCKS.drill.best} of ${DRILL_N}.` : 'No First Crate runs logged yet.'}` : 'No sailings logged yet. The first job on the manifest board is a gentle one.' });
  },
};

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

/* ------------------------------------------------------------------ the Switch House */

const SH_NAME = 'Juno Okafor, switch operator';
function switchLines() {
  const r = rankOf();
  return [
    'Switch House. Every system in the Yard is wired through this room, and every one of them has a quirk.',
    `The patch panel is Wire It Up: ${WIRE_N} systems, ${WIRE_N} jobs and only two questions for the customer. Spend them where the quirk hides.`,
    'The printer is Log Detective. Find the line where the job first broke, not the loudest error after it.',
    'Rate limits, pagination, time zones, webhooks that arrive twice. Ask before you wire anything the obvious way.',
    'The cabinet keeps your service log: every system you have met, and how well you know it.',
    r.next ? `You're ${r.name} right now. ${r.need} more point${r.need === 1 ? '' : 's'} to ${r.next}.` : `You're ${r.name}. Nobody in the Yard knows these systems better.`,
  ];
}
const SWITCH = {
  id: 'yard', outside: 'the yard', view: 'yard', setup: () => loadYard(),
  host: { kind: 'operator', id: 'yard-operator', title: 'Switch operator', seed: 83 },
  spots: [{ kind: 'console', at: 'console' }, { kind: 'patch', at: 'patch' }, { kind: 'printer', at: 'printer' }, { kind: 'cabinet', at: 'cabinet' }],
  furnish(z, at) { // the lamps on the signal board, one for every circuit
    const [, x, y, o = {}] = yardPlan.walls.find(w => w[0] === 'side_signals'), p = at({ x: x * 16, y: y * 16 + (o.y ?? MOUNTS.side_signals.y) / 2 });
    z.bizLampAt = p; z.bizLamps = z.add.graphics().setDepth(-19); z.bizLampT = 0; z.bizLampN = 0;
  },
  update(z, dt) {
    if (!z.bizLamps || (z.bizLampT -= dt) > 0) return;
    z.bizLampT = world.reducedMotion ? 99 : 0.4; z.bizLampN++;
    const g = z.bizLamps, S = SIGNALS, cols = [0x6cc48a, 0xf2c14e, 0xe06e5a, 0x4fb0c6]; g.clear();
    for (let r = 0; r < S.rows; r++) for (let c = 0; c < S.cols; c++) {
      const h = hash2(c * 7 + ((z.bizLampN + c * 3 + r) >> 2), r * 13); if (h % 5 < 2) continue; // a few change at a time, never the whole board
      g.fillStyle(cols[h % 23 === 0 ? 2 : h % 7 === 0 ? 1 : h % 11 === 0 ? 3 : 0], 1).fillRect(z.bizLampAt.x + (S.x + Math.floor(c * S.dx) - (S.x % 1)) / 2 + 0.5, z.bizLampAt.y + (S.y + r * S.dy) / 2 + 0.5, 2, 1.5);
    }
  },
  hint: touch => `The Switch House. ${touch ? 'Tap' : 'Walk up to'} the patch panel for Wire It Up, the printer for Log Detective, or the console for your rank. Walk out the door at the bottom to go back.`,
  info(z, spot) {
    const tap = world.touch;
    if (spot.kind === 'operator') return { title: SH_NAME, status: 'Keeps every circuit in the Yard switched right.', cls: 'done', key: tap ? 'TAP TO TALK' : 'E TO TALK' };
    if (spot.kind === 'console') { const r = rankOf(); return { title: 'Switch console', status: `Yard rank: ${r.name} · ${yardLine()}`, cls: 'ok', key: tap ? 'TAP TO OPEN' : 'E TO OPEN' }; }
    if (spot.kind === 'patch') { const w = YARD.wire; return { title: 'Patch panel', status: w.tries ? `Wire It Up · best ${w.best} of ${WIRE_N}` : 'Wire It Up: connect four systems.', cls: 'ok', key: tap ? 'TAP TO WIRE' : 'E TO WIRE' }; }
    if (spot.kind === 'printer') { const l = YARD.logs; return { title: 'Log printer', status: l.tries ? `Log Detective · best ${l.best} of ${LOG_N}` : 'Log Detective: where did the job first break?', cls: 'ok', key: tap ? 'TAP TO READ' : 'E TO READ' }; }
    return { title: 'Service log', status: `${metCount()} of ${SYSTEMS.length} systems met.`, cls: 'done', key: tap ? 'TAP TO OPEN' : 'E TO OPEN' };
  },
  interact(z, spot) {
    if (spot.kind === 'operator') { talkTo(z, z.bizHost, switchLines(), 'yard-operator', SH_NAME); return; }
    if (spot.kind === 'console') { sfx('click'); stop(z); bus.emit('hud:yard', {}); return; }
    if (spot.kind === 'patch') { sfx('click'); stop(z); bus.emit('hud:yard', { game: 'wire' }); return; }
    if (spot.kind === 'printer') { sfx('paper'); stop(z); bus.emit('hud:yard', { game: 'logs' }); return; }
    sfx('paper'); stop(z); bus.emit('hud:career', { tab: 'systems' });
  },
};

export const ROOM_LAYOUTS = { docks: planRoom(docksPlan, HARBOUR), works: planRoom(worksPlan, WORKS_ROOM), yard: planRoom(yardPlan, SWITCH) };
// Speech keys of the people inside, so the prompt hides while they talk.
export const ROOM_GUIDE_KEYS = { harbourmaster: 'docks-master', lead: 'works-lead', operator: 'yard-operator', log: 'biz-note', plans: 'biz-note', worker: 'side-worker' };
