// Pellham Wealth Partners: a townhouse. A hushed hall with a fire and a staircase, a garden court behind it, advisors on
// one side at partners' desks. Past the back hall the carpet stops, and operations works under strip lights.
export default {
  id: 'fs-wealth-01',
  outside: { wall: 'brick', ground: 'ash' }, doors: 'walnut',
  map: [
    '##############################################',
    '##############################################',
    '#aaaaaaaaaaaaaaaaaaa#ccccccccc#oooooooooooooo#',
    '#aaaaaaaaaaaaaaaaaaa#ccccccccc#oooooooooooooo#',
    '#aaaaaaaaaaaaaaaaaaa#ccccccccc#oooooooooooooo#',
    '#aaaaaaaaaaaaaaaaaaa#ccccccccc#oooooooooooooo#',
    '#aaaaaaaaaaaaaaaaaaa#ccccccccc#oooooooooooooo#',
    '#aaaaaaaaaaaaaaaaaaa#ccccccccc#oooooooooooooo#',
    '#aaaaaaaaaaaaaaaaaaa#ccccccccc#oooooooooooooo#',
    '#aaaaaaaaaaaaaaaaaaa#ccccccccc#oooooooooooooo#',
    '##################aa####cc##########oo########',
    '##################aa####cc##########oo########',
    '#mmmmmmmmmmmm#rrrrrrrrrrrrrbbbbbbbbbbbbbbbbbb#',
    '#mmmmmmmmmmmm#rrrrrrrrrrrrrbbbbbbbbbbbbbbbbbb#',
    '#mmmmmmmmmmmm#rrrrrrrrrrrrr####ww#######vv####',
    '#mmmmmmmmmmmm#rrrrrrrrrrrrr####ww#######vv####',
    '#mmmmmmmmmmmmmrrrrrrrrrrrrr#wwwwwwwww#vvvvvvv#',
    '#mmmmmmmmmmmmmrrrrrrrrrrrrr#wwwwwwwww#vvvvvvv#',
    '##############rrrrrrrrrrrrr#wwwwwwwww#vvvvvvv#',
    '##############rrrrrrrrrrrrr#wwwwwwwww#vvvvvvv#',
    '#llllllllllll#rrrrrrrrrrrrr#wwwwwwwww#vvvvvvv#',
    '#lllllllllllllrrrrrrrrrrrrr#wwwwwwwww#vvvvvvv#',
    '#lllllllllllllrrrrrrrrrrrrr###################',
    '#llllllllllll#rrrrrrrrrrrrr#                  ',
    '#llllllllllll#rrrrrrrrrrrrr#                  ',
    '###################rrr######                  ',
  ],
  rooms: { a: { name: "Advisors' room", floor: 'carpet_plum', wall: 'money_silk' }, c: { out: true, name: 'Garden court', floor: 'money_lawn', wall: 'money_garden' }, o: { name: 'Operations', floor: 'money_ops', wall: 'money_plain' }, m: { name: 'Client rooms', floor: 'walnut', wall: 'plum' }, r: { name: 'Reception', floor: 'herring', wall: 'money_silk' }, b: { name: 'Back hall', floor: 'money_ops', wall: 'money_plain' }, l: { name: 'Library', floor: 'herringdark', wall: 'law' }, w: { name: 'Project room', floor: 'oakdark', wall: 'library' }, v: { name: 'Compliance', floor: 'carpet_steel', wall: 'library' } },
  walls: [
    ['window_tall', 1.5, 0, { m: 'walnut', drape: 'plum' }], ['window_tall', 3.7, 0, { m: 'walnut', drape: 'plum', seed: 3 }], ['money_ticker', 6.2, 0, { id: 'ticker' }], ['window_tall', 13, 0, { m: 'walnut', drape: 'plum', seed: 5 }], ['window_tall', 15.2, 0, { m: 'walnut', drape: 'plum', seed: 6 }],
    ['money_lattice', 21.4, 0], ['money_lattice', 24.4, 0, { seed: 4 }], ['money_lattice', 27.6, 0, { seed: 7 }],
    ['window_wide', 32, 0, { blind: 1, seed: 8 }], ['board', 35.2, 0, { id: 'board', seed: 1 }], ['window', 41, 0, { blind: 1, seed: 9 }], ['pipes', 42.4, 0],
    ['money_oil', 1.8, 10], ['money_oil', 4.4, 10, { seed: 2 }], ['tv', 8.8, 10, { title: 'CLIENT CALL', art: 'doc', art2: 'table' }], ['sconce', 7.6, 10], ['sconce', 11.6, 10],
    ['fireplace', 20.6, 10], ['money_gardenview', 26.4, 10, { m: 'white' }], ['notice', 30.2, 10, { m: 'blue' }], ['corkboard', 32, 10, { id: 'notices' }], ['hooks', 34.4, 10, { id: 'coats' }], ['picture', 43, 10, { seed: 2 }], ['clock', 38.6, 10], ['extinguisher', 39.8, 10], ['calendar', 41, 10],
    ['picture', 28.5, 14, { seed: 1 }], ['cert', 38.7, 14, { m: 'walnut' }],
    ['money_oil', 7.6, 18, { seed: 1 }], ['money_oil', 9.6, 18, { seed: 3 }],
  ],
  items: [
    // advisors
    ...[[1.8, 1, 'chart'], [7.4, 4, 'table'], [13, 6, 'doc']].flatMap(([x, seed, art]) => [['money_partners', x, 4.2, { a: 'green', seed, art }], ['chair', x + 1.5, 3.2, { dir: 'down', m: 'green' }], ['chair', x + 1.5, 6.2, { m: 'green' }]]),
    ['files3', 17, 2, { m: 'walnut', on: 'none' }], ['plant_tall', 19, 3.6, { m: 'gold' }], ['armchair', 5, 8.6, { m: 'plum' }], ['coffee_table', 7.2, 8.8, { id: 'brochures' }], ['armchair', 9.4, 8.6, { m: 'plum' }], ['printer', 12.6, 8.6, { id: 'report' }], ['plant', 1, 8.7, { m: 'gold' }], ['lamp_floor', 19, 7.4],
    // the court
    ['money_path', 24, 6.4, { w: 2, h: 3.6 }], ['money_hedge', 21, 2, { w: 3, seed: 2, flowers: 1 }], ['money_hedge', 26.4, 2, { w: 3.6, seed: 4, flowers: 1 }], ['money_topiary', 24.7, 2], ['money_fountain', 23.6, 4.2], ['bench', 26.7, 5.2, { m: 'white' }], ['table_round', 27.2, 6.7, { m: 'white', on: 'coffee' }], ['stool', 26.4, 7.5, { m: 'green' }], ['money_topiary', 21, 8.6, { m: 'white' }], ['money_topiary', 29, 8.7, { m: 'white' }],
    // operations
    ['money_bench4', 31.6, 4.4, { m: 'ash', a: 'steel', seed: 3 }], ['chair', 32.6, 3.4, { dir: 'down', m: 'iron' }], ['chair', 35.6, 3.4, { dir: 'down', m: 'iron' }], ['chair', 32.6, 6.4, { m: 'iron' }], ['chair', 35.6, 6.4, { m: 'iron' }],
    ['desk', 40, 5, { id: 'log', m: 'ash', dual: 1, seed: 1 }], ['chair', 41, 4, { dir: 'down', m: 'coral' }], ['server', 44, 2, { seed: 5 }], ['files', 39.6, 2], ['files', 38.6, 2, { on: 'box' }], ['boxes', 31.2, 8.7], ['table', 41.8, 8.6, { on: 'coffee', m: 'ash' }], ['cooler', 44, 8.4], ['plant', 44, 11.9, { m: 'iron', seed: 3 }], ['bin', 38.8, 5.4], ['plant', 34, 8.7, { m: 'iron', seed: 6 }],
    // the back hall: one long runner
    ['rug', 27.4, 12.4, { w: 15.6, h: 1.2, m: 'plum', kind: 'plain' }],
    // client rooms
    ['rug', 1.3, 13.2, { w: 5.6, h: 4.2, m: 'red' }], ['money_wing', 1.9, 14.6, { m: 'green', dir: 'right' }], ['money_wing', 5.2, 14.6, { m: 'green', dir: 'left' }], ['table_round', 3, 14.2, { m: 'walnut', on: 'coffee' }], ['money_glassv', 7, 11, { m: 'gold' }], ['rug', 8, 13.6, { w: 4.8, h: 2.8, m: 'plum' }], ['money_wing', 8.3, 14.3, { m: 'coral' }], ['money_wing', 11.4, 14.3, { m: 'coral', dir: 'left' }], ['coffee_table', 9.4, 14.4, { m: 'walnut' }], ['shelf_low', 4.1, 11.9, { m: 'walnut', on: 'plant' }], ['plant_tall', 1, 12, { m: 'gold' }], ['plant', 1, 16.8, { m: 'gold', seed: 4 }],
    // reception
    ['money_stairs', 14.05, 12], ['rug', 19.6, 13.4, { w: 4.6, h: 2.9, m: 'plum' }], ['money_wing', 19.8, 14, { dir: 'right', m: 'plum' }], ['money_wing', 23, 14, { dir: 'left', m: 'plum' }], ['money_secretaire', 22.3, 18.4, { id: 'book' }], ['sofa', 14.6, 19.6, { m: 'green' }], ['coffee_table', 15.6, 21, { m: 'walnut' }], ['rug', 19, 16.6, { w: 3, h: 8.2, m: 'red' }], ['money_bust', 14.4, 23.2], ['money_bust', 25.6, 23.2, { m: 'char' }], ['plant_tall', 26, 14.6, { m: 'gold', seed: 3 }], ['lamp_floor', 26, 20.6],
    // the head of advisory
    ['bookshelf', 1, 20, { m: 'walnut', seed: 2 }], ['bookshelf', 4.05, 20, { m: 'walnut', seed: 6 }], ['money_tallclock', 11.9, 20], ['rug', 6.4, 21.2, { w: 5.6, h: 3.4, m: 'plum' }], ['desk', 7.6, 22, { m: 'walnut', lamp: 1, seed: 1 }], ['chair', 8.6, 21, { dir: 'down', m: 'plum' }], ['armchair', 2, 22.6, { m: 'red' }], ['lamp_floor', 4.4, 22.8],
    // project room
    ['whiteboard', 33.4, 16, { id: 'desk', seed: 2 }], ['rug', 28.4, 17.8, { w: 7.8, h: 3.7, m: 'green', kind: 'round' }], ['table_long', 29.3, 18.4, { m: 'oak', kind: 'oval', on: 'charts' }], ['shelf_low', 28.1, 16, { m: 'walnut', on: 'plant' }],
    // compliance
    ['files3', 42, 16, { id: 'cabinet', m: 'walnut' }], ['files', 38, 16, { m: 'walnut', on: 'plant' }], ['rug', 38.4, 18.2, { w: 6.2, h: 3, m: 'navy' }], ['desk', 39.4, 18.8, { m: 'walnut', lamp: 1, seed: 2 }], ['chair', 40.4, 17.8, { dir: 'down', m: 'navy' }], ['table', 42.9, 19.6, { id: 'queue', on: 'print', m: 'walnut' }],
    // the front garden
    ['money_pier', 27, 22, { m: 'brick' }], ['money_hedge', 28.6, 23.6, { w: 7, flowers: 1, seed: 6 }], ['money_topiary', 36.4, 23.6], ['money_hedge', 38, 23.6, { w: 7, flowers: 1, seed: 8 }],
  ],
  people: { michelle: { x: 9.1, y: 21.8, face: 'down' }, victor: { x: 40.9, y: 18.6, face: 'down' }, omar: { x: 15, y: 4, face: 'down' }, jess: { x: 41.5, y: 4.8, face: 'down' } },
  exec: { x: 36, y: 18.6, face: 'left' }, teammate: { x: 28.6, y: 18.6, face: 'right' }, desk: { x: 34.9, y: 17.7, face: 'up' },
  meet: [[30.6, 18.6, 'down'], [32.8, 18.6, 'down'], [28.6, 20.2, 'right'], [36, 20.2, 'left']],
  staff: [
    { id: 'staff1', x: 3.8, y: 7.1, face: 'up', sit: 1, work: 'type' }, { id: 'staff2', x: 9.4, y: 7.1, face: 'up', sit: 1, work: 'type' }, { id: 'staff3', x: 33.1, y: 7.3, face: 'up', sit: 1, work: 'type' }, { id: 'staff4', x: 36.1, y: 7.3, face: 'up', sit: 1, work: 'type' },
    { id: 'staff5', x: 24.3, y: 18.3, face: 'down', work: 'type' },
    { id: 'staff6', x: 18, y: 8, face: 'left', walk: [[13.6, 8.4, 'down', 4200], [11.4, 7.6, 'up', 3600], [18.9, 9, 'down', 900], [19, 17, 'right', 3200], [8.4, 16.9, 'up', 4800]] },
    { id: 'staff7', x: 37, y: 13.2, face: 'up', walk: [[38.6, 7.6, 'right', 4200], [36.9, 9, 'down', 900], [33, 12.9, 'up', 4600], [41.2, 16.9, 'down', 2600], [42.2, 7.8, 'down', 3800]] },
  ],
  extras: [
    // clients and the people who look after them
    { x: 2.55, y: 15.35, face: 'right', do: 'sittalk', role: 'account manager', z: 15.65 }, { x: 5.65, y: 15.35, face: 'left', do: 'sit', role: '', z: 15.65 }, { x: 11.85, y: 15.05, face: 'left', do: 'sittalk', role: '', z: 15.35 }, { x: 20.45, y: 14.75, face: 'right', do: 'sit', role: '', z: 15.05 }, { x: 16.1, y: 20.4, face: 'down', do: 'sit', role: '', z: 20.7 },
    // advisors, the court at elevenses, operations
    [3.8, 4, 'down', 'type', 'account manager'], { x: 6, y: 9.4, face: 'down', do: 'sittalk', role: '', z: 9.7 }, [28.2, 6.1, 'down', 'sit', ''], [26.9, 8.4, 'right', 'eat', ''],
    [33.1, 4.2, 'down', 'sittalk', ''], [36.1, 4.2, 'down', 'type', ''], [39.4, 3.6, 'up', 'read', 'clerk'], [38.8, 17.6, 'up', 'read', 'auditor'],
  ],
};
