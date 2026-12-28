// Tessellate Industrial: a tile works. The accounts payable office looks through a glass wall onto the plant floor;
// goods-in has a lorry on its dock, and the post comes through the mailroom next to it.
export default {
  id: 'fs-ap-01',
  outside: { wall: 'steel', ground: 'steel', pat: 'corr' }, doors: 'steel',
  map: [
    '##############################################',
    '##############################################',
    '#pppppppppppppppppppppppppppppp#ggggggggggggg#',
    '#pppppppppppppppppppppppppppppp#ggggggggggggg#',
    '#pppppppppppppppppppppppppppppp#ggggggggggggg#',
    '#ppppppppppppppppppppppppppppppgggggggggggggg#',
    '#ppppppppppppppppppppppppppppppgggggggggggggg#',
    '#ppppppppppppppppppppppppppppppgggggggggggggg#',
    '#pppppppppppppppppppppppppppppp#ggggggggggggg#',
    '#pppppppppppppppppppppppppppppp#ggggggggggggg#',
    '###########################aa##########gggg###',
    '###########################aa#######          ',
    '#aaaaaaaaaaaaaaaaaaaaaaaaaaaa#mmmmm#          ',
    '#aaaaaaaaaaaaaaaaaaaaaaaaaaaa#mmmmm#          ',
    '#aaaaaaaaaaaaaaaaaaaaaaaaaaaaammmmm#          ',
    '#aaaaaaaaaaaaaaaaaaaaaaaaaaaaammmmm#          ',
    '#########aaaaaaaaaaaaaaaaaaaa#mmmmm#          ',
    '#########aaaaaaaaaaaaaaaaaaaa#mmmmm#          ',
    '#fffffff####ll#############ii#######          ',
    '#fffffff####ll#############ii#######          ',
    '#fffffff#llllllll#wwwwwwww#iiiiiiii#          ',
    '#fffffff#llllllll#wwwwwwww#iiiiiiii#          ',
    '#ffffffflllllllll#wwwwwwww#iiiiiiii#          ',
    '#ffffffflllllllll#wwwwwwww#iiiiiiii#          ',
    '#fffffff#lllllllllwwwwwwww#iiiiiiii#          ',
    '#fffffff#lllllllllwwwwwwww#iiiiiiii#          ',
    '############ll######################          ',
  ],
  rooms: { p: { name: 'Plant floor', floor: 'money_works', wall: 'money_works' }, g: { name: 'Goods-in', floor: 'concrete_dark', wall: 'whitebrick' }, a: { name: 'Accounts payable', floor: 'carpet_sand', wall: 'office' }, m: { name: 'Mailroom', floor: 'rubber', wall: 'whitebrick' }, f: { name: "CFO's office", floor: 'walnut', wall: 'teal' }, l: { name: 'Front office', floor: 'money_cubes', wall: 'teal' }, w: { name: 'Project room', floor: 'ash', wall: 'whitebrick' }, i: { name: 'IT security', floor: 'carpet_grey', wall: 'control' } },
  walls: [
    ['window_wide', 5.1, 0], ['window_wide', 22.7, 0, { seed: 4 }], ['money_andon', 20.2, 0, { id: 'line' }], ['window', 29.5, 0, { seed: 7 }],
    ['money_shutter', 41.6, 0], ['window', 31.6, 0, { seed: 9 }],
    ['money_glasswall', 1.2, 10], ['money_glasswall', 8.7, 10, { seed: 1 }], ['money_glasswall', 15.2, 10, { seed: 2 }], ['clock', 21.7, 10], ['corkboard', 22.9, 10, { id: 'board' }], ['calendar', 25.7, 10], ['poster', 33.7, 10, { seed: 1 }],
    ['notice', 29.4, 10, { m: 'blue' }],
    ['map', 4, 16], ['picture', 1.9, 16, { seed: 2 }], ['cert', 6.7, 16],
    ['sign_big', 14.1, 18, { text: 'TESSELLATE', m: 'teal' }],
    ['money_mural', 18.3, 18],
    ['tv', 29.6, 18, { id: 'log', title: 'SIGN-INS', art: 'code', art2: 'bars' }], ['keys', 32.1, 18],
  ],
  items: [
    // the plant
    ['money_lane', 1, 4.7, { w: 23, h: 1.6, open: 'y', walk: 1 }], ['money_lane', 24, 6.3, { w: 3, h: 3.5, dash: 1 }],
    ['money_press', 1.6, 2], ['money_press', 8, 2, { m: 'coral', t: 'teal' }], ['money_kiln', 12.2, 2], ['money_vending', 17.7, 2, { m: 'red' }], ['money_vending', 18.75, 2, { m: 'blue' }], ['table_round', 21, 2.3, { on: 'coffee', m: 'white' }], ['stool', 20.3, 2.9, { m: 'teal' }], ['stool', 23, 2.9, { m: 'teal' }],
    ['money_booth', 25.2, 3.5], ['money_conveyor', 2.4, 6.7, { w: 17 }], ['money_pallet', 20.4, 6.6, { m: 'teal' }], ['money_pallet', 20.4, 8, { m: 'coral', n: 3 }], ['money_pallet', 24.5, 7, { m: 'gold', n: 3 }], ['money_pallet', 24.5, 8.5, { m: 'coral' }], ['bin', 1, 8.8], ['money_tilecar', 5.4, 2.4, { t: 'teal', seed: 1 }], ['money_glaze', 13.2, 8.9], ['money_tilecar', 17.6, 8.8, { seed: 3 }],
    // goods-in and the yard
    ['money_yard', 36, 11, { w: 10, h: 16 }], ['money_lane', 38.4, 11, { w: 5.2, h: 8, white: 1, open: 'x' }], ['money_lane', 37, 21, { w: 8, h: 4, hatch: 1, white: 1 }], ['money_lane', 38.8, 8.3, { w: 4.4, h: 1.7, hatch: 1 }],
    ['money_lorry', 39, 10.95], ['money_rack', 33, 2, { seed: 1 }], ['money_rack', 37.05, 2, { seed: 5 }], ['money_forklift', 34.6, 4.6], ['money_pallet', 38.4, 5.6, { m: 'teal', n: 3 }], ['table', 43, 5.2, { id: 'deliveries', on: 'print', m: 'steel' }], ['money_pallet', 43, 7.6, { m: 'gold' }], ['money_pallet', 36.2, 8.4, { n: 2 }],
    // accounts payable, with the controller's glass corner
    ['money_glassv', 8, 11], ['desk', 2.4, 13.6, { m: 'white', dual: 1, plant: 1, seed: 3 }], ['chair', 3.4, 12.6, { dir: 'down', m: 'teal' }], ['shelf_low', 5, 12, { id: 'binders', m: 'white', on: 'none' }], ['files', 1, 12, { m: 'teal' }], ['plant', 1, 14.8, { m: 'white' }],
    ['money_bench4', 9.7, 14, { a: 'teal', seed: 2 }], ['money_bench4', 16.3, 14, { a: 'coral', seed: 5, plant: 1 }],
    ...[[10.7, 16], [13.7, 16], [17.3, 16], [20.3, 16]].map(([x, y]) => ['chair', x, y, { m: 'teal' }]), ...[[10.7, 13], [13.7, 13], [17.3, 13], [20.3, 13]].map(([x, y]) => ['chair', x, y, { m: 'teal', dir: 'down' }]),
    ['desk', 23.2, 14, { m: 'honey', dual: 1, lamp: 1, seed: 1 }], ['chair', 24.2, 13, { dir: 'down', m: 'coral' }], ['printer', 22.2, 11.8, { id: 'report' }], ['table', 24.9, 11.7, { id: 'tray', on: 'print' }], ['money_invoices', 22.8, 16.9], ['bin', 26, 16.8], ['boxes', 9.4, 17],
    // mailroom
    ['money_pigeon', 30, 12, { id: 'inbox' }], ['money_mailcart', 32.8, 16.4], ['boxes', 30.1, 16.7],
    // the CFO
    ['rug', 1.5, 20, { w: 6, h: 4.2, m: 'teal' }], ['shelf_low', 1.2, 18, { on: 'trophy', m: 'walnut' }], ['desk', 2.6, 20.8, { m: 'walnut', lamp: 1 }], ['chair', 3.6, 19.8, { dir: 'down', m: 'char' }], ['armchair', 1.3, 24, { m: 'teal' }], ['armchair', 4.7, 24, { m: 'teal' }], ['coffee_table', 3, 24.4, { id: 'minutes' }], ['plant_tall', 7, 18],
    // front office
    ['counter_high', 14, 21.7, { w: 3, m: 'teal', top: 'white' }], ['money_samples', 9.4, 20, { id: 'samples' }], ['bench', 9.2, 24.6, { id: 'bench', m: 'coral' }], ['mat', 12, 24.9], ['plant', 16, 20, { m: 'white', seed: 5 }], ['cooler', 11.1, 19.9], ['plant', 14.6, 24.8, { m: 'white', seed: 3 }],
    // project room
    ['whiteboard', 22.7, 20, { id: 'desk', seed: 3 }], ['rug', 18.2, 21.8, { w: 7.8, h: 3.9, m: 'coral', kind: 'check' }], ['table_long', 19, 22.4, { m: 'honey', seed: 6, kind: 'pair', on: 'samples', m2: 'coral' }], ['plant', 18, 20, { m: 'white', seed: 6 }],
    // IT security
    ['server', 33, 20, { seed: 4 }], ['server', 34, 20, { seed: 8 }], ['safe', 31.9, 20], ['desk', 30, 22.9, { m: 'char', dual: 1, seed: 2 }], ['chair', 31, 21.9, { dir: 'down', m: 'gold' }], ['files', 34, 23.8, { m: 'char', on: 'box' }], ['plant', 27.1, 24.6, { m: 'gold', seed: 7 }], ['bin', 29.1, 23], ['table', 31, 24.8, { on: 'print', m: 'steel' }], ['coat_rack', 34, 22.2],
    ['money_pallet', 43.6, 12.2, { m: 'teal', n: 2 }], ['money_pallet', 43.6, 13.8, { m: 'gold', n: 3 }], ['money_pallet', 36.6, 12.2, { m: 'coral', n: 2 }],
  ],
  people: { greg: { x: 4.1, y: 20.6, face: 'down' }, sofia: { x: 3.9, y: 13.4, face: 'down' }, dwayne: { x: 24.7, y: 13.8, face: 'down' }, priya: { x: 31.5, y: 22.7, face: 'down' } },
  exec: { x: 25.5, y: 22.4, face: 'left' }, teammate: { x: 18.5, y: 22.4, face: 'right' }, desk: { x: 22.6, y: 21.8, face: 'up' },
  meet: [[20.4, 22.6, 'down'], [24, 22.6, 'down'], [18.5, 24, 'right'], [25.5, 24, 'left']],
  staff: [
    { id: 'staff1', x: 11.2, y: 16.9, face: 'up', sit: 1, work: 'type' }, { id: 'staff2', x: 20.8, y: 16.9, face: 'up', sit: 1, work: 'type' }, { id: 'staff3', x: 17.8, y: 13.8, face: 'down', sit: 1, work: 'type' },
    { id: 'staff4', x: 22.9, y: 17.5, face: 'right', walk: [[23.2, 13.4, 'up', 4200], [26.7, 13.2, 'left', 3400], [31.4, 14, 'up', 5200], [26.4, 15.4, 'left', 2200], [15.9, 17.6, 'up', 3800]] },
    { id: 'staff5', x: 11, y: 8.6, face: 'up', walk: [[11, 8.4, 'up', 6400], [4.6, 8.4, 'up', 5200], [3.2, 5.2, 'up', 4200], [14, 5.2, 'up', 4600]] },
    { id: 'staff6', x: 42, y: 6.6, face: 'up', walk: [[42.2, 6.2, 'right', 4600], [40.8, 7.8, 'down', 5200], [37.4, 7.2, 'left', 2600], [36, 4.1, 'up', 4200]] },
    { id: 'staff7', x: 15.5, y: 21.5, face: 'down', work: 'type' },
  ],
  extras: [
    // the works: a press, the glaze bench, the belt, a break
    [9.2, 4.6, 'up', 'think', 'line worker', { outfit: 'coverall', top: 'teal', bottom: 'teal', legs: undefined }], [15, 8.8, 'down', 'write', 'line worker', { outfit: 'apron', top: 'coral' }], [18.2, 6.5, 'down', 'read', 'line worker'], [20.8, 3.8, 'right', 'eat', 'line worker'], [23.5, 3.8, 'left', 'sittalk', 'line worker'],
    // goods-in
    [37.8, 5.2, 'right', 'write', 'dock hand'],
    // accounts payable
    [14.2, 16.9, 'up', 'type', ''], [11.2, 13.8, 'down', 'sittalk', ''], [20.8, 13.8, 'down', 'type', ''], [24.5, 16.8, 'down', 'write', 'clerk'], [33.6, 15.4, 'left', 'read', 'clerk'],
    // the front office, and someone waiting for the CFO
    { x: 2.3, y: 24.8, face: 'down', do: 'sit', role: 'manager', z: 25.1 },
    [11.3, 25.5, 'down', 'sit', ''], [33.5, 21.6, 'up', 'think', 'engineer'],
  ],
};
