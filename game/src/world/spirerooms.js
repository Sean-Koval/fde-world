// The rooms inside the Spire, pure (no Phaser, no canvas) so tests can walk all sixty in node. planOf(n) says where
// everything on floor n is, in world units (a room is 384 x 256): the lift, the stairs, the master and their desk, the
// resident, the two notes, the floor's own object, windows and what hangs on the back wall, the room's shape, its rug
// and its furniture. scenes/zone-spire.js builds a floor from it; scenes/art-spire-rooms.js draws it.
//
// Three ways to set out a room (the master in the middle, to one side, or out on the floor), mirrored on every other
// floor, times the wing's own shape, times each floor's furniture (KIT, by the floor's name). Every fourth floor is a
// landing: a control room, its wall board live, consoles either side of the boss's desk.
// Furniture is placed by rule, the same way each time: never on or in front of a spot, never hiding a person or a note,
// never touching other furniture, and only where you can still walk to everything.
import { hash2 } from './util.js';

export const ROOM = { w: 24, h: 16 };                    // tiles
export const RW = 384, RH = 256, WALL = 64, SIDE = 12, FRONT = RH - 12, CX = RW / 2;
export const wingNo = n => Math.min(5, Math.ceil(n / 12));
export const isLanding = n => n % 4 === 0;
export const styleOf = n => n <= 4 ? 'basics' : n <= 8 ? 'evals' : n <= 12 ? 'safety' : ['scoping', 'design', 'cloud', 'summit'][wingNo(n) - 2];

// name: [picture w, h, base w, h, zone]. Zones: B against the back wall, S a side wall, F the front wall, M out on the
// floor, C the far corner, W hung on the back wall. lit: a light on it [dx, dy up, scale, cool].
export const ITEMS = {
  bookcase: [34, 46, 32, 8, 'B'], shelf: [34, 27, 32, 8, 'BSF'], plant: [18, 30, 10, 6, 'CSF'], palm: [26, 46, 12, 7, 'CSF'], lampstand: [14, 44, 8, 5, 'CS', { lit: [0, 38, 0.5] }],
  armchair: [24, 26, 20, 10, 'MS'], sofa: [44, 28, 40, 11, 'FBM'], settle: [38, 20, 34, 8, 'FBM'], stool: [12, 14, 9, 6, 'M'], crate: [22, 24, 18, 9, 'SFC'], barrel: [16, 22, 13, 8, 'SFC'],
  clock: [16, 52, 13, 7, 'BS'], globe: [20, 32, 13, 7, 'MSB'], column: [18, 78, 14, 9, 'M'], bust: [16, 38, 12, 7, 'SB'], roundtable: [44, 30, 34, 13, 'M'],
  // the old tower
  directory: [26, 42, 20, 6, 'SBM'], umbrellas: [14, 26, 9, 6, 'FSC'], suitcase: [22, 20, 18, 7, 'FMS'],
  pigeonholes: [76, 46, 0, 0, 'W'], sorttable: [50, 30, 46, 12, 'M'], sacks: [32, 24, 27, 9, 'SFC'], mailcart: [30, 30, 25, 10, 'M'],
  archive: [48, 50, 46, 9, 'BM'], ledgers: [44, 30, 38, 11, 'M'], cardfile: [28, 30, 26, 8, 'BSF'],
  countdesk: [40, 32, 34, 11, 'M'], safe: [28, 34, 25, 10, 'BSC'], coinchest: [26, 22, 22, 9, 'FSC'], tally: [58, 36, 0, 0, 'W'],
  examdesk: [28, 28, 22, 11, 'M'], chalkboard: [76, 38, 0, 0, 'W'],
  orrery: [46, 50, 24, 12, 'M'], charttable: [48, 30, 42, 13, 'M'], starglobe: [22, 36, 14, 8, 'SMB'], skymap: [58, 38, 0, 0, 'W'],
  portcullis: [50, 50, 0, 0, 'W'], brazier: [20, 36, 12, 7, 'SMC', { lit: [0, 28, 0.7] }], armor: [20, 48, 13, 7, 'SB'], halberds: [30, 46, 24, 7, 'BS'],
  juryrail: [66, 26, 60, 10, 'M'], flags: [26, 58, 15, 7, 'BS'], lawshelf: [40, 48, 38, 8, 'B'], gavel: [24, 24, 18, 8, 'M'],
  bell: [30, 54, 22, 9, 'MBS'], maptable: [54, 30, 48, 14, 'M'], lanterns: [32, 36, 26, 8, 'BSF', { lit: [0, 20, 0.6] }],
  fireplace: [54, 50, 0, 0, 'W', { lit: [0, 12, 0.9] }],
  // Scoping
  queue: [52, 22, 46, 5, 'M'], tickets: [16, 36, 11, 6, 'MS'], seats: [50, 24, 46, 9, 'FM'], trays: [36, 28, 32, 9, 'BSM'],
  easel: [28, 40, 20, 8, 'MSB'], corkwall: [76, 38, 0, 0, 'W'], scopetable: [58, 34, 50, 16, 'M'],
  booth: [42, 46, 38, 15, 'MB', { lit: [0, 32, 0.35] }], whitewall: [84, 42, 0, 0, 'W'], notesboard: [40, 40, 34, 7, 'MB'],
  workbench: [58, 36, 52, 12, 'BM'], pegboard: [70, 38, 0, 0, 'W'], sawhorse: [36, 24, 30, 9, 'M'], toolchest: [28, 28, 25, 9, 'SFC'],
  lighttable: [46, 30, 40, 12, 'M', { lit: [0, 20, 0.6, 1] }], cutter: [32, 28, 27, 11, 'M'], strips: [70, 36, 0, 0, 'W'],
  conveyor: [104, 32, 98, 14, 'M'], robotarm: [30, 48, 19, 10, 'MB'], parts: [32, 24, 28, 9, 'SFC'],
  gantt: [84, 40, 0, 0, 'W'], citymodel: [54, 34, 46, 15, 'M'], coffeetable: [34, 20, 28, 11, 'M'], coffeebar: [48, 40, 44, 10, 'BS'], painting: [44, 32, 0, 0, 'W'],
  // Design
  drafting: [38, 38, 30, 11, 'M'], planrolls: [20, 32, 14, 7, 'SFC'], vault: [58, 54, 0, 0, 'W'], plandrawers: [42, 32, 38, 10, 'BSF'], tubes: [32, 30, 28, 8, 'SFB'],
  meters: [78, 42, 0, 0, 'W'], boiler: [32, 54, 26, 11, 'SBC'], rack: [22, 50, 20, 9, 'BMS', { lit: [0, 26, 0.35, 1] }], cooling: [32, 30, 27, 10, 'SFC'],
  switchboard: [84, 48, 0, 0, 'W', { lit: [0, 30, 0.5] }], opchair: [16, 22, 11, 7, 'M'],
  bigabacus: [58, 46, 52, 9, 'BM'], adder: [32, 32, 26, 10, 'MS'], dummyrig: [36, 44, 27, 10, 'M'], target: [30, 40, 20, 7, 'MB'], weights: [28, 24, 23, 9, 'SFM'],
  reviewtable: [82, 34, 74, 17, 'M'], projector: [70, 38, 0, 0, 'W', { lit: [0, 18, 0.7, 1] }], rulerwall: [80, 34, 0, 0, 'W'], balance: [34, 40, 22, 9, 'MB'], calipers: [30, 38, 18, 8, 'MS'],
  // Cloud
  gatearch: [58, 56, 0, 0, 'W', { lit: [0, 24, 0.7, 1] }], turnstile: [32, 24, 27, 9, 'M'], guardpost: [30, 46, 25, 12, 'SMB', { lit: [0, 26, 0.4] }],
  lockers: [50, 48, 46, 8, 'B'], toolcart: [30, 30, 25, 10, 'M'], glassbox: [56, 48, 50, 18, 'M', { lit: [0, 24, 0.8, 1] }], hazard: [40, 24, 34, 6, 'M'], terminal: [24, 36, 18, 9, 'SMB', { lit: [0, 26, 0.35, 1] }],
  mirror: [26, 54, 20, 7, 'BM'], courtbench: [66, 40, 60, 12, 'BM'], weathermast: [30, 62, 15, 8, 'M'], weathermap: [66, 38, 0, 0, 'W', { lit: [0, 18, 0.5, 1] }], barometer: [24, 48, 16, 7, 'BS'],
  wartable: [92, 36, 84, 19, 'M'], worldclocks: [80, 26, 0, 0, 'W'], calendar: [64, 40, 0, 0, 'W'], hourglass: [30, 46, 20, 9, 'MS'], countdown: [72, 28, 0, 0, 'W', { lit: [0, 14, 0.6] }],
  coil: [34, 60, 23, 11, 'M', { lit: [0, 50, 0.7, 1] }], sandbags: [38, 22, 33, 9, 'FSC'], stormwindow: [70, 42, 0, 0, 'W', { lit: [0, 20, 0.6, 1] }],
  // Summit
  tent: [66, 50, 56, 16, 'MB', { lit: [0, 14, 0.6] }], campstove: [22, 24, 15, 8, 'M', { lit: [0, 10, 0.5] }], backpack: [20, 26, 14, 7, 'SFM'], ropes: [24, 20, 19, 8, 'SFC'],
  icecrystal: [32, 44, 23, 9, 'MSBC', { lit: [0, 20, 0.5, 1] }], sled: [40, 24, 34, 9, 'FM'], oxygen: [28, 38, 23, 8, 'BSM'], altimeter: [40, 40, 0, 0, 'W'], chimes: [34, 40, 0, 0, 'W'], kite: [50, 42, 0, 0, 'W'],
  starchart: [84, 42, 0, 0, 'W', { lit: [0, 20, 0.6, 1] }], cot: [56, 26, 50, 13, 'SFM'], greatscope: [76, 74, 38, 18, 'M'], telescope: [36, 44, 20, 9, 'MB'],
  statue: [26, 66, 18, 9, 'BM'], monument: [56, 46, 48, 17, 'M'], goldgate: [66, 58, 0, 0, 'W', { lit: [0, 24, 0.9] }], trophy: [22, 34, 14, 7, 'SBM'], banner: [22, 56, 12, 6, 'BS'], firebowl: [26, 40, 16, 8, 'MS', { lit: [0, 32, 0.9] }],
  // landings: control rooms
  console: [48, 38, 42, 12, 'M', { lit: [0, 26, 0.45, 1] }], statuslamp: [14, 44, 9, 6, 'SB', { lit: [0, 36, 0.4, 1] }],
};
// What each floor holds, by its name: what hangs on the wall, then furniture in order of importance.
export const KIT = {
  1: ['', 'directory settle umbrellas suitcase shelf sofa palm clock lampstand'], 2: ['pigeonholes', 'sorttable mailcart sacks sacks cardfile crate lampstand parts'], 3: ['', 'archive archive ledgers cardfile cardfile stool lampstand crate'],
  5: ['tally', 'countdesk countdesk safe coinchest coinchest bookcase lampstand plant'], 6: ['chalkboard', 'examdesk examdesk examdesk examdesk bookcase clock lampstand plant'], 7: ['skymap', 'orrery charttable starglobe bookcase stool lampstand cardfile'],
  9: ['portcullis', 'cardfile brazier armor halberds brazier settle barrel crate'], 10: ['fireplace', 'juryrail lawshelf flags flags gavel settle lampstand bust'], 11: ['', 'bell maptable lanterns brazier barrel stool halberds crate'],
  13: ['', 'queue tickets seats trays trays plant lampstand palm'], 14: ['corkwall', 'scopetable easel stool stool shelf plant lampstand easel'], 15: ['calendar', 'booth booth booth plant settle lampstand shelf palm'],
  17: ['whitewall', 'notesboard stool stool easel notesboard plant shelf'], 18: ['pegboard', 'workbench sawhorse toolchest crate parts toolchest lampstand barrel'], 19: ['strips', 'lighttable cutter stool shelf bookcase lampstand plant trays'],
  21: ['', 'conveyor robotarm parts parts crate toolchest lampstand crate'], 22: ['gantt', 'citymodel easel stool shelf plant lampstand planrolls palm'], 23: ['painting', 'armchair armchair coffeetable coffeebar sofa palm lampstand plant'],
  25: ['', 'drafting drafting drafting planrolls planrolls plandrawers stool lampstand'], 26: ['vault', 'plandrawers plandrawers tubes tubes maptable lampstand planrolls'], 27: ['meters', 'boiler boiler adder barrel crate lampstand cooling'],
  29: ['', 'rack rack rack rack rack rack cooling terminal cooling'], 30: ['switchboard', 'opchair opchair trays plant lampstand cardfile'], 31: ['tally', 'bigabacus adder countdesk safe coinchest lampstand clock'],
  33: ['', 'dummyrig target target weights weights toolchest lampstand crate'], 34: ['projector', 'reviewtable bookcase opchair plant lampstand palm shelf'], 35: ['rulerwall', 'balance calipers clock weights cardfile stool lampstand calipers'],
  37: ['gatearch', 'turnstile turnstile guardpost statuslamp plant palm seats'], 38: ['pegboard', 'workbench toolcart toolchest sawhorse crate parts toolchest crate'], 39: ['', 'glassbox hazard terminal statuslamp statuslamp hazard terminal'],
  41: ['', 'mirror mirror mirror mirror mirror mirror palm settle'], 42: ['', 'courtbench juryrail column balance flags bust palm'], 43: ['weathermap', 'weathermast barometer globe telescope shelf palm stool'],
  45: ['worldclocks', 'wartable flags flags opchair statuslamp trays palm'], 46: ['countdown', 'hourglass drafting trays seats hourglass clock palm'], 47: ['stormwindow', 'coil sandbags sandbags weathermast barometer terminal crate'],
  49: ['', 'tent campstove backpack ropes crate backpack barrel stool'], 50: ['', 'icecrystal icecrystal icecrystal sled ropes icecrystal icecrystal lampstand'], 51: ['altimeter', 'oxygen oxygen backpack settle ropes weathermast lampstand'],
  53: ['starchart', 'charttable starglobe orrery bookcase stool lampstand telescope'], 54: ['chimes', 'cot lanterns firebowl clock lanterns barrel stool'], 55: ['', 'greatscope starglobe charttable stool bookcase lampstand'],
  57: ['kite', 'roundtable telescope telescope settle globe trophy lampstand plant'], 58: ['', 'monument statue statue statue firebowl firebowl banner'], 59: ['goldgate', 'statue statue firebowl firebowl banner armor trophy'],
};
const FILL = { basics: 'plant shelf stool settle', evals: 'globe bookcase plant stool', safety: 'column column stool crate', scoping: 'plant shelf crate stool', design: 'plant shelf planrolls stool', cloud: 'column column palm settle', summit: 'column column banner stool' };
const LAND = { 1: 'bookcase flags lampstand settle bust', 2: 'easel shelf lampstand plant seats', 3: 'rack rack plandrawers opchair plant', 4: 'rack terminal palm opchair barometer', 5: 'firebowl telescope starglobe trophy banner' };
// The wall board on each landing: what it watches (drawn live by scenes/zone-spire.js).
export const BOARD = { 4: 'intake', 8: 'evals', 12: 'gate', 16: 'intake', 20: 'plan', 24: 'plan', 28: 'cost', 32: 'latency', 36: 'evals', 40: 'gate', 44: 'evals', 48: 'incident', 52: 'latency', 56: 'incident', 60: 'all' };

// the three ways to set out a room, and a landing: feet positions, unmirrored (lift on the left, stairs up on the right)
const SETS = {
  A: { m: [192, 104], piece: [262, 94], res: [296, 192], a: [312, 112], b: [92, 150] },
  B: { m: [136, 110], piece: [242, 96], res: [250, 196], a: [320, 116], b: [100, 206] },
  C: { m: [238, 124], piece: [150, 96], res: [128, 184], a: [100, 116], b: [286, 214] },
  L: { m: [192, 122], piece: [306, 108], res: [104, 172], a: [342, 150], b: [274, 216] },
};
const LANDSETS = [[0, 0], [0, 4], [6, -4]];               // small shifts so landings differ too

const cache = new Map();
export function planOf(n) { if (!cache.has(n)) cache.set(n, build(n)); return cache.get(n); }

function build(n) {
  const wing = wingNo(n), land = isLanding(n), kit = KIT[n], wide = kit && kit[0] && ITEMS[kit[0]][0] > 46;
  const mirror = n > 1 && n % 2 === 0 !== (Math.floor(n / 4) % 2 === 1);
  const set = land ? 'L' : n === 1 ? 'A' : wide ? 'BC'[(n + wing) % 2] : 'ABC'[(n + (n >> 2)) % 3], S = SETS[set];
  const fx = x => mirror ? RW - x : x, at = ([x, y]) => ({ x: fx(x), y });
  const shift = land ? LANDSETS[(n / 4) % 3] : [0, 0];
  const master = at([S.m[0] + shift[0], S.m[1] + shift[1]]), plan = {
    n, wing, set, mirror, landing: land, style: styleOf(n), master, resident: at(S.res), piece: at(S.piece), notes: { a: at(S.a), b: at(S.b) },
    lift: { x: fx(44), y: WALL + 2, x0: Math.min(fx(22), fx(66)), x1: Math.max(fx(22), fx(66)) },
    up: { x: fx(336), y: WALL + 2, x0: Math.min(fx(312), fx(360)), x1: Math.max(fx(312), fx(360)), y0: 10 },
    down: { x: fx(44), y: 170 }, well: { x0: Math.min(fx(20), fx(68)), x1: Math.max(fx(20), fx(68)), y0: 196 },
    door: { x: CX, y: FRONT - 18 }, gap: { x0: CX - 16, x1: CX + 16 },
  };
  plan.spots = { lift: { x: plan.lift.x, y: plan.lift.y }, up: { x: plan.up.x, y: plan.up.y }, down: { x: plan.down.x, y: plan.down.y }, master: { x: master.x, y: master.y + 14 }, door: plan.door };
  const boss = land ? [58, 20] : [34, 18];
  plan.desk = { x: master.x, y: master.y + 14, w: boss[0], h: boss[1] - 1 };
  // the back wall between the lift and the stairs: windows, the name plate, what hangs there
  const wall = [], put = (kind, x, w, extra) => wall.push({ kind, x: Math.round(mirror ? RW - x - w : x), w, ...extra });
  if (land) { put('window', 76, 32); put('board', 118, 148); put('window', 276, 30); }
  else {
    const hung = kit[0] ? { w: ITEMS[kit[0]][0], name: kit[0] } : null;
    if (set === 'A') { put('window', 78, 46); put('plate', 147, 90); if (hung) put('item', 278 - hung.w / 2, hung.w, { name: hung.name }); else put('window', 256, 46); }
    else {
      const x0 = set === 'B' ? 184 : 74, px = set === 'B' ? 86 : 214;                 // the long stretch beside the plate
      put('plate', px, 90);
      if (!hung) { put('window', x0 + 2, 54); put('window', x0 + 64, 54); }
      else if (hung.w <= 76) { const first = set === 'B'; put('item', first ? x0 : x0 + 122 - hung.w, hung.w, { name: hung.name }); put('window', first ? x0 + hung.w + 6 : x0 + 2, 114 - hung.w); }
      else { put('item', set === 'B' ? x0 : x0 + 122 - hung.w, hung.w, { name: hung.name }); put('window', set === 'B' ? x0 + hung.w + 5 : x0 + 2, 116 - hung.w); }
    }
  }
  plan.wall = wall;
  const pl = wall.find(w => w.kind === 'plate' || w.kind === 'board');
  plan.plate = { x: pl.x + pl.w / 2, w: pl.w };
  plan.sconces = land ? [{ x: fx(112), y: 26 }, { x: fx(271), y: 26 }] : [{ x: pl.x - 6, y: 26 }, { x: pl.x + pl.w + 6, y: 26 }];
  // the room's shape: the wing's way of closing the far front corner (the stairs down fill the near one)
  const far = !mirror, v = (n + wing) % 3, mass = [];
  const corner = (sx, sy, round) => {
    const X = far ? RW - SIDE : SIDE, d = far ? -1 : 1, pts = [], rects = [], K = round ? 7 : 5;
    for (let i = 0; i <= K; i++) { const t = i / K, u = round ? 1 - Math.sin(t * Math.PI / 2) : 1 - t, w = round ? 1 - Math.cos(t * Math.PI / 2) : t; pts.push([X + d * sx * (1 - (round ? 1 - u : 1 - u)), FRONT - sy * (round ? w : w)]); }
    // pts run from (far along the front wall) to (up the side wall)
    for (let i = 0; i < K; i++) { const [ax, ay] = pts[i], [bx, by] = pts[i + 1], xx = (ax + bx) / 2; rects.push({ x: Math.min(X, xx), y: by, w: Math.abs(X - xx), h: FRONT - by }); void ay; }
    mass.push({ pts: [...pts, [X, FRONT]], rects });
  };
  const inset = (w, h) => { const x = far ? RW - SIDE - w : SIDE; mass.push({ pts: [[x, FRONT - h], [x + w, FRONT - h], [x + w, FRONT], [x, FRONT]], rects: [{ x, y: FRONT - h, w, h }], box: true }); };
  if (n > 1) {
    if (wing === 1) corner([44, 58, 34][v], [38, 44, 30][v]);
    else if (wing === 2) { if (v === 0) inset(46, 52); else if (v === 1) corner(30, 26); else inset(70, 26); }
    else if (wing === 3) { if (v === 0) corner(48, 34); else if (v === 1) inset(34, 62); else inset(56, 34); }
    else if (wing === 4) corner([78, 92, 64][v], [58, 50, 66][v], true);
    else corner([60, 72, 50][v], [52, 44, 60][v]);
  }
  plan.mass = mass;
  // rug: what is under the master and the way to them
  const R = land ? { kind: 'seal', x: master.x, y: master.y + 40, w: 132, h: 84 } : [{ kind: 'round', w: 104, h: 74 }, { kind: 'rect', w: 98, h: 84 }, { kind: 'runner', w: 52, h: 116 }, { kind: 'oval', w: 128, h: 66 }][(n * 3 + wing) % 4];
  plan.rug = { x: master.x, y: master.y + 44, ...R }; if (plan.rug.y + plan.rug.h / 2 > FRONT - 4) plan.rug.y = FRONT - 4 - plan.rug.h / 2;
  place(plan, [...(land ? ['console', 'console', 'statuslamp', ...LAND[wing].split(' ')] : kit[1].split(' ')), ...FILL[plan.style].split(' ')]);
  return plan;
}

// ------------------------------------------------------------------ what blocks you
const box = (x, y, w, h) => ({ x: x - w / 2, y: y - h, w, h });
export function solidsOf(plan, { gate = false } = {}) {
  const { n, well, up } = plan, out = [
    { x: 0, y: 0, w: RW, h: WALL - 2 }, { x: 0, y: 0, w: SIDE, h: RH }, { x: RW - SIDE, y: 0, w: SIDE, h: RH },
    ...(n === 1 ? [{ x: 0, y: FRONT + 2, w: plan.gap.x0, h: RH - FRONT }, { x: plan.gap.x1, y: FRONT + 2, w: RW - plan.gap.x1, h: RH - FRONT }]
      : [{ x: 0, y: FRONT + 2, w: RW, h: RH - FRONT }, { x: well.x0 - 4, y: well.y0 - 4, w: well.x1 - well.x0 + 8, h: FRONT - well.y0 + 6 }]),
    ...plan.mass.flatMap(m => m.rects),
    { x: plan.desk.x - plan.desk.w / 2, y: plan.master.y - 4, w: plan.desk.w, h: plan.desk.y - plan.master.y + 4 },
    box(plan.resident.x, plan.resident.y, 12, 6), box(plan.piece.x, plan.piece.y, 22, 8),
    ...(plan.items || []).map(i => i.box),
  ];
  if (gate) out.push({ x: up.x0, y: WALL - 2, w: up.x1 - up.x0, h: 4 });
  return out;
}
// Every place you interact with, as { id, x, y }: you stand within 18 to either side and up to 30 below.
export function spotList(plan) {
  const s = plan.spots, out = [{ id: 'master', ...s.master }, { id: 'lift', ...s.lift }, { id: 'piece', ...plan.piece }, { id: 'resident', ...plan.resident }, { id: 'note a', ...plan.notes.a }, { id: 'note b', ...plan.notes.b }, { id: 'up', ...s.up }];
  out.push(plan.n > 1 ? { id: 'down', ...s.down } : { id: 'door', ...s.door });
  return out;
}
// Where you can stand (your feet are a 10 x 6 box), from the lift, on a grid of G units.
export const G = 6;
export function walkGrid(plan, extra = []) {
  const W = Math.floor(RW / G), H = Math.floor(RH / G), sol = [...solidsOf(plan), ...extra], open = new Uint8Array(W * H);
  for (let gy = 0; gy < H; gy++) for (let gx = 0; gx < W; gx++) { const x = gx * G + G / 2, y = gy * G + G / 2; open[gy * W + gx] = sol.some(r => r.x < x + 6 && r.x + r.w > x - 6 && r.y < y && r.y + r.h > y - 8) ? 0 : 1; }
  const seen = new Uint8Array(W * H), sx = Math.floor(plan.lift.x / G), sy = Math.floor((WALL + 20) / G), q = [[sx, sy]];
  if (open[sy * W + sx]) seen[sy * W + sx] = 1; else q.length = 0;
  while (q.length) { const [x, y] = q.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy, i = Y * W + X; if (X < 0 || Y < 0 || X >= W || Y >= H || seen[i] || !open[i]) continue; seen[i] = 1; q.push([X, Y]); } }
  let shut = 0, all = 0; for (let i = 0; i < W * H; i++) { all += open[i]; if (open[i] && !seen[i]) shut++; }
  const near = s => { for (let y = s.y; y < s.y + 28; y += 3) for (let x = s.x - 15; x <= s.x + 15; x += 3) { const i = Math.floor(y / G) * W + Math.floor(x / G); if (seen[i]) return true; } return false; };
  return { W, H, open, seen, shut, all, near };
}

// ------------------------------------------------------------------ furniture, by rule
const hit = (a, b, g = 0) => a.x < b.x + b.w + g && a.x + a.w + g > b.x && a.y < b.y + b.h + g && a.y + a.h + g > b.y;
const OFFRUG = /^(column|statue|firebowl|rack|turnstile|booth|icecrystal|coil|glassbox|telescope|weathermast|robotarm|tent|target|hazard|notesboard|brazier|dummyrig|hourglass|conveyor)$/;
const rugHit = (r, b) => { const round = /round|oval|seal/.test(r.kind), dx = Math.max(b.x - r.x, 0, r.x - b.x - b.w), dy = Math.max(b.y - r.y, 0, r.y - b.y - b.h); return round ? (dx / (r.w / 2)) ** 2 + (dy / (r.h / 2)) ** 2 < 1 : dx < r.w / 2 && dy < r.h / 2; };
function place(plan, names) {
  const { n } = plan; plan.items = [];
  const spots = spotList(plan), people = [plan.master, plan.resident], keep = spots.map(s => ({ x: s.x - 20, y: s.y - 4, w: 40, h: 35 }));
  const views = [...people.map(p => ({ x: p.x - 9, y: p.y - 32, w: 18, h: 34, y1: p.y })), ...Object.values(plan.notes).map(p => ({ x: p.x - 8, y: p.y - 14, w: 16, h: 16, y1: p.y })), { x: plan.piece.x - 15, y: plan.piece.y - 32, w: 30, h: 34, y1: plan.piece.y }, { x: plan.desk.x - plan.desk.w / 2, y: plan.desk.y - 20, w: plan.desk.w, h: 22, y1: plan.desk.y }];
  if (n === 1) keep.push({ x: CX - 20, y: FRONT - 40, w: 40, h: 60 });
  names.forEach((name, k) => {
    const [w, h, bw, bh, zones, more] = ITEMS[name], cands = [];
    const cols = (x0, x1, y, step = 4) => { const o = []; for (let x = x0; x <= x1; x += step) o.push([x, y]); return o; };
    for (const zone of zones) {
      let c = [];
      if (zone === 'B') c = cols(74 + bw / 2, 310 - bw / 2, WALL + bh + 3);
      if (zone === 'S') for (let y = 104; y < FRONT - 4; y += 6) c.push([SIDE + bw / 2 + 2, y], [RW - SIDE - bw / 2 - 2, y]);
      if (zone === 'F') c = cols(SIDE + bw / 2 + 4, RW - SIDE - bw / 2 - 4, FRONT - 3);
      if (zone === 'C') { const x = plan.mirror ? SIDE : RW - SIDE, d = plan.mirror ? 1 : -1; for (let i = 0; i < 70; i++) c.push([x + d * (bw / 2 + 3 + (i % 10) * 9), FRONT - 6 - Math.floor(i / 10) * 9]); }
      if (zone === 'M') for (let y = 108; y <= FRONT - 12; y += 8) for (let x = 84; x <= 300; x += 8) c.push([x, y]);
      c = c.map(p => [p, hash2(p[0] * 7 + n * 131, p[1] * 13 + k * 17)]).sort((p, q) => p[1] - q[1]).map(p => p[0]);
      // two of a kind out on the floor line up with the first
      const twin = zone === 'M' && plan.items.find(i => i.name === name && i.zone === 'M');
      if (twin && /^(column|firebowl|statue)$/.test(name)) c = [[2 * plan.master.x - twin.x, twin.y], ...c];
      else if (twin) c = [[1, 0], [-1, 0], [0, 1], [2, 0], [-2, 0], [0, -1], [1, 1], [-1, 1]].map(([i, j]) => [twin.x + i * (w + 8), twin.y + j * (h + 6)]).concat(c);
      if (name === 'console') c = [[plan.master.x - 80, plan.master.y + 32], [plan.master.x + 80, plan.master.y + 32], ...c];   // either side of the boss
      cands.push(...c.map(p => [...p, zone]));
    }
    const sol = solidsOf(plan);
    for (const [x, y, zone] of cands) {
      const b = box(x, y, bw, bh), pic = { x: x - w / 2, y: y - h, w, h };
      if (b.x < SIDE || b.x + b.w > RW - SIDE || b.y < WALL || b.y + b.h > FRONT + 1) continue;
      if (keep.some(s => hit(b, s)) || sol.some(s => hit(b, s, zone === 'M' ? 13 : 3) && !(s.y === 0) && !(zone !== 'M' && s.w === RW))) continue;
      if (OFFRUG.test(name) && rugHit(plan.rug, pic)) continue;                                   // heavy things stand beside the rug, not on it
      if (views.some(p => y > p.y1 && hit(pic, p))) continue;                                   // it would stand in front of someone, or something to read
      if (plan.items.some(i => (i.y > y ? hit(i.pic, { ...b, y: b.y - 6, h: b.h + 6 }) && i.pic.h > 34 : hit(pic, { ...i.box, y: i.box.y - 6, h: i.box.h + 6 }) && (h > 34 || zone === 'F')))) continue;
      if (y - h < 50 && plan.wall.some(s => { const o = Math.min(pic.x + w, s.x + s.w) - Math.max(pic.x, s.x); return o > (s.kind === 'window' ? s.w * (/^(banner|mirror|statue|flags)$/.test(name) ? 0.08 : 0.24) : 3); })) continue;  // hides what is on the wall
      if (zone === 'M' && [plan.lift, plan.up].some(d => Math.abs(d.x - x) < 26 + bw / 2 && y < 130)) continue;
      const g = walkGrid(plan, [b]); if (g.shut > g.all * 0.02 || !spots.every(g.near)) continue;
      plan.items.push({ name, x, y, w, h, zone, box: b, pic, lit: more && more.lit, k });
      break;
    }
  });
}
