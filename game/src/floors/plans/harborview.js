// Harborview Bank: an old marble hall with a round counter and arched windows on the harbour, and a modern wing beside
// it where the disputes team takes calls. Compliance, the server cage and the project room look out over the top.
export default {
  id: 'fs-dispute-01',
  outside: { wall: 'cream', ground: 'ash', pat: 'plain' }, doors: 'walnut',
  map: [
    '############################                  ',
    '############################                  ',
    '#rrrrrrrrr#sssssss#wwwwwwww#                  ',
    '#rrrrrrrrr#sssssss#wwwwwwww#                  ',
    '#rrrrrrrrr#sssssss#wwwwwwww#                  ',
    '#rrrrrrrrr#sssssss#wwwwwwww#                  ',
    '#rrrrrrrrr#sssssss#wwwwwwww#                  ',
    '#rrrrrrrrr#sssssss#wwwwwwww#                  ',
    '#######rr#####ss######ww######################',
    '#######rr#####ss######ww######################',
    '#ttttttdddddddddddddddddddd#hhhhhhhhhhhhhhhhh#',
    '#ttttttdddddddddddddddddddd#hhhhhhhhhhhhhhhhh#',
    '#ttttttdddddddddddddddddddd#hhhhhhhhhhhhhhhhh#',
    '#ttttttdddddddddddddddddddd#hhhhhhhhhhhhhhhhh#',
    '#ttttttddddddddddddddddddddhhhhhhhhhhhhhhhhhh#',
    '#kkkkkkddddddddddddddddddddhhhhhhhhhhhhhhhhhh#',
    '#kkkkkkddddddddddddddddddddhhhhhhhhhhhhhhhhhh#',
    '#kkkkkkdddddddddddddddddddd#hhhhhhhhhhhhhhhhh#',
    '#kkkkkkdddddddddddddddddddd#hhhhhhhhhhhhhhhhh#',
    '#kkkkkkdddddddddddddddddddd#hhhhhhhhhhhhhhhhh#',
    '#kkkkkkdddddddddddddddddddd#hhhhhhhhhhhhhhhhh#',
    '############################hhhhhhhhhhhhhhhhh#',
    '                           #hhhhhhhhhhhhhhhhh#',
    '                           #hhhhhhhhhhhhhhhhh#',
    '                           ########hhh########',
  ],
  rooms: { d: { name: 'Disputes floor', floor: 'carpet_navy', wall: 'office' }, t: { name: 'Card operations', floor: 'ash', wall: 'office' }, k: { name: 'Coffee point', floor: 'tile_slate', wall: 'office' }, r: { name: 'Compliance', floor: 'carpet_red', wall: 'library' }, s: { name: 'Platform and servers', floor: 'plate', wall: 'control' }, w: { name: 'Project room', floor: 'whitewood', wall: 'navy' }, h: { name: 'Banking hall', floor: 'money_hall', wall: 'money_hall' } },
  walls: [
    ['window', 6.4, 0, { m: 'walnut', drape: 'red' }], ['cert', 8.6, 0, { m: 'walnut' }],
    ['window', 16.3, 0, { seed: 5 }],
    ['window_wide', 19.4, 0, { seed: 2 }], ['window', 25, 0, { seed: 6 }],
    ['money_clocks', 1.05, 8], ['tv_big', 9.65, 8, { id: 'queue', title: 'CALLS AND CASES', art: 'table', art2: 'bars', seed: 6 }], ['money_receipts', 16.45, 8], ['board', 19.2, 8, { id: 'board', seed: 1 }], ['calendar', 24.4, 8], ['extinguisher', 25.6, 8],
    ['money_arch', 29.6, 8, { seed: 1 }], ['money_arch', 32, 8, { seed: 2 }], ['sign_big', 34.94, 8, { text: 'HARBORVIEW' }], ['sconce', 34, 8], ['sconce', 38.6, 8], ['money_arch', 39.5, 8, { seed: 3 }], ['money_arch', 41.9, 8, { seed: 4 }],
  ],
  items: [
    // compliance: quiet, files to the ceiling
    ['money_stack', 1.1, 2, { id: 'files' }], ['shelf_low', 6.2, 2, { m: 'walnut', id: 'binder', on: 'none' }], ['rug', 1.8, 4.6, { w: 5.4, h: 2.9, m: 'plum' }], ['desk', 2.9, 5.6, { m: 'walnut', lamp: 1, seed: 2 }], ['chair', 3.9, 4.6, { dir: 'down', m: 'red' }], ['lamp_floor', 9, 3.4], ['plant', 1, 6.8, { m: 'gold' }], ['armchair', 7.2, 5.4, { m: 'red' }],
    // the cage
    ...[11.1, 12.1, 13.1, 14.1].map((x, i) => ['server', x, 2, { seed: i * 3 + 2 }]), ['money_mesh', 11, 3.4, { w: 4.8, lock: 1 }], ['money_meshv', 15.3, 1.5], ['desk', 11.3, 6, { m: 'steel', dual: 1, seed: 3 }], ['chair', 12.3, 5, { dir: 'down', m: 'gold' }], ['files', 17, 4.4, { id: 'demo_box', m: 'char', on: 'box' }], ['bin', 17, 6.6],
    // project room
    ['whiteboard', 22, 2, { id: 'desk', seed: 2 }], ['rug', 19.1, 3.8, { w: 7.8, h: 3.7, m: 'blue', kind: 'medallion' }], ['table_long', 20, 4.4, { m: 'walnut', kind: 'leather', on: 'charts', m2: 'navy' }], ['plant_tall', 26, 2, { seed: 3 }], ['shelf_low', 19, 1.9, { m: 'walnut', on: 'trophy' }],
    // card operations: a glass office at the end of the floor
    ['money_glassv', 6, 9], ['money_glassh', 1, 14, { w: 5.6 }], ['desk', 1.2, 12, { m: 'white', dual: 1, plant: 1 }], ['chair', 2.2, 11, { dir: 'down', m: 'navy' }], ['money_cardpress', 3.05, 9.9],
    // coffee point
    ['counter', 1, 15, { m: 'navy', top: 'white' }], ['fridge', 5.1, 15], ['table_round', 2.2, 17.9, { on: 'coffee', m: 'white' }], ['stool', 1.2, 18.6, { m: 'coral' }], ['stool', 4.2, 18.6, { m: 'coral' }], ['plant', 1, 19.8, { m: 'white' }],
    // the disputes floor
    ...[[8.3, 12.2, 'sky', 1], [16.8, 12.2, 'coral', 3], [8.4, 17, 'coral', 5], [16.4, 17, 'sky', 7]].flatMap(([x, y, a, seed]) => [['money_bench4', x, y, { m: 'white', a, seed, plant: seed % 4 === 1 }], ...[1, 4].flatMap(k => [['chair', x + k, y - 1, { dir: 'down', m: 'blue' }], ['chair', x + k, y + 2, { m: 'blue' }]])]),
    ['money_standdesk', 23.9, 18.2], ['printer', 24.8, 10, { id: 'report' }], ['table', 24.8, 12, { id: 'letters', on: 'print', m: 'white' }], ['plant', 15, 12.2, { seed: 5, m: 'white' }], ['bin', 14.9, 13.6], ['plant_tall', 7, 19.8, { seed: 5 }], ['money_claims', 14.4, 19.5], ['plant', 14.9, 17.4, { seed: 6, m: 'white' }],
    // the hall
    ['money_ring_back', 31.5, 13.2], ['money_ring_front', 31.5, 15.2], ['money_solid', 34.4, 13.3, { w: 4.2 }], ['money_solid', 31.9, 14.3, { w: 1.7 }], ['money_solid', 31.9, 14.75, { w: 1.7 }], ['money_solid', 39.4, 14.3, { w: 1.7 }], ['money_solid', 39.4, 14.75, { w: 1.7 }], ['money_solid', 32.8, 16.1, { w: 7.4 }], ['money_solid', 34.4, 16.55, { w: 4.2 }],
    ['money_wing', 39.7, 10.6, { dir: 'right', m: 'navy' }], ['coffee_table', 40.6, 10.7, { m: 'walnut' }], ['money_wing', 42.5, 10.6, { dir: 'left', m: 'navy' }], ['money_compass', 34, 18.5], ['money_column', 28.4, 11.4], ['money_column', 43.6, 11.4], ['money_column', 28.4, 18.4], ['money_column', 43.6, 18.4],
    ['money_writing', 40.6, 20.2, { id: 'slips' }], ['rope', 30, 18.4], ['rope', 30, 19.9], ['bench', 29.6, 22.4, { m: 'navy' }], ['bench', 35, 10.4, { m: 'navy' }], ['plant_tall', 28.2, 22.6, { m: 'gold' }], ['plant_tall', 43.7, 22.6, { m: 'gold', seed: 4 }], ['plant', 33.8, 10.2, { m: 'gold' }], ['plant', 38.2, 10.2, { m: 'gold', seed: 4 }], ['kiosk', 43.8, 14.6, { id: 'kiosk' }], ['mat', 35.5, 22.9, { m: 'navy' }],
    // out in front of the wing
    ['money_pier', 27, 21], ['money_hedge', 1, 22.4, { w: 11, seed: 2, flowers: 1 }], ['money_hedge', 14, 22.4, { w: 11, seed: 3, flowers: 1 }],
  ],
  people: { teresa: { x: 2.7, y: 11.8, face: 'down' }, andre: { x: 25.4, y: 17, face: 'down' }, ruth: { x: 4.4, y: 5.4, face: 'down' }, lukas: { x: 12.8, y: 5.8, face: 'down' } },
  exec: { x: 26.4, y: 4.7, face: 'left' }, teammate: { x: 19.5, y: 4.7, face: 'right' }, desk: { x: 23.5, y: 3.8, face: 'up' },
  meet: [[21.3, 4.6, 'down'], [25, 4.6, 'down'], [19.5, 6.2, 'right'], [26.4, 6.2, 'left']],
  staff: [
    { id: 'staff1', x: 9.8, y: 15.1, face: 'up', sit: 1, work: 'type' }, { id: 'staff2', x: 21.3, y: 15.1, face: 'up', sit: 1, work: 'type' }, { id: 'staff3', x: 17.9, y: 16.8, face: 'down', sit: 1, work: 'type' }, { id: 'staff4', x: 12.9, y: 19.9, face: 'up', sit: 1, work: 'type' },
    { id: 'staff5', x: 23, y: 13, face: 'up', walk: [[25.6, 13.6, 'up', 4200], [23, 11.2, 'up', 3600], [12, 10.8, 'up', 5200], [7.6, 14, 'right', 1800], [7.4, 18, 'left', 4600]] },
    { id: 'staff6', x: 33.8, y: 15.4, face: 'down', work: 'type' }, { id: 'staff7', x: 39.2, y: 15.4, face: 'down', work: 'type' },
    { id: 'staff8', x: 31.4, y: 21.6, face: 'right', walk: [[31.4, 21.6, 'up', 5200], [39.6, 21.6, 'right', 4600], [42.4, 16, 'left', 3200], [42, 12.4, 'up', 4200], [30.2, 12.6, 'up', 4800]] },
  ],
  extras: [
    // on the phones and in the files
    [12.8, 15.1, 'up', 'sittalk', ''], [9.8, 12, 'down', 'type', ''], [18.3, 12, 'down', 'sittalk', ''], [17.9, 19.9, 'up', 'type', ''], [9.9, 16.8, 'down', 'sittalk', ''], [20.9, 19.9, 'up', 'type', ''], [8.4, 4.4, 'up', 'read', 'auditor'], [14.6, 5.4, 'up', 'think', 'engineer'],
    // the coffee point
    [1.7, 19.5, 'right', 'eat', ''], [4.7, 19.5, 'left', 'sittalk', ''],
    // the hall: a short line, the counter, a slip half filled in
    [31, 20.4, 'right', 'phone', ''], [32.4, 20.4, 'right', 'think', ''], [36.4, 18.4, 'up', 'listen', ''], { x: 41.4, y: 20.3, face: 'down', do: 'write', role: '', z: 20.4 }, [30.6, 23.3, 'down', 'sit', ''], [36, 11.3, 'down', 'sittalk', ''], { x: 40.35, y: 11.35, face: 'right', do: 'sittalk', role: 'account manager', z: 11.65 }, { x: 42.9, y: 11.35, face: 'left', do: 'sit', role: '', z: 11.65 },
  ],
};
