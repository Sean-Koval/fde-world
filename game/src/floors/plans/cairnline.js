// Cairnline Outfitters' flagship: tents, kayaks and a climbing wall out front, and behind the shop the one hall where
// everything customers send back is opened, checked and mended. The care team has the loft at the side.
export default {
  id: 'rt-returns-01',
  outside: { wall: 'honey', ground: 'ash', pat: 'logs' },
  map: [
    '             ######################         ',
    '             ######################         ',
    '             #hhhhhhhhhhhhhhhhhhhh##########',
    '##############hhhhhhhhhhhhhhhhhhhh##########',
    '##############hhhhhhhhhhhhhhhhhhhh#jjjjjjjj#',
    '#cccccccccccc#hhhhhhhhhhhhhhhhhhhh#jjjjjjjj#',
    '#cccccccccccc#hhhhhhhhhhhhhhhhhhhh#jjjjjjjj#',
    '#cccccccccccc#hhhhhhhhhhhhhhhhhhhh#jjjjjjjj#',
    '#ccccccccccccchhhhhhhhhhhhhhhhhhhh#jjjjjjjj#',
    '#ccccccccccccchhhhhhhhhhhhhhhhhhhh#jjjjjjjj#',
    '#cccccccccccc#hhhhhhhhhhhhhhhhhhhh#jjjjjjjj#',
    '####cc#########hh#########hhh#########jj####',
    '####cc#########hh#########hhh#########jj####',
    '#bbbbbbbb#pppppppppp#ssssssssssssssssssssss#',
    '#bbbbbbbb#pppppppppp#ssssssssssssssssssssss#',
    '#bbbbbbbb#pppppppppppssssssssssssssssssssss#',
    '#bbbbbbbbbpppppppppppssssssssssssssssssssss#',
    '#bbbbbbbbbpppppppppp#ssssssssssssssssssssss#',
    '#bbbbbbbb#pppppppppp#ssssssssssssssssssssss#',
    '#bbbbbbbb#pppppppppp#ssssssssssssssssssssss#',
    '#####################ssssssssssssssssssssss#',
    '                    #ssssssssssssssssssssss#',
    '                    #ssssssssssssssssssssss#',
    '                    #ssssssssssssssssssssss#',
    '                    #########sss############',
  ],
  rooms: { s: { name: 'Shop floor', floor: 'goods_pine', wall: 'goods_ridge' }, h: { name: 'Returns hall', floor: 'concrete_warm', wall: 'whitebrick' }, c: { name: 'Care team', floor: 'goods_topo', wall: 'goods_ridge' }, b: { name: 'Camp kitchen', floor: 'flagstone', wall: 'goods_lodge' }, p: { name: 'Project room', floor: 'oakdark', wall: 'timber' }, j: { name: 'Guarantee office', floor: 'carpet_teal', wall: 'timber' } },
  walls: [
    ['window_wide', 1.4, 3, { seed: 3, m: 'honey' }], ['tv', 4, 3, { id: 'queue', title: 'CARE INBOX', art: 'mail', art2: 'bars' }], ['window_wide', 6.6, 3, { seed: 5, m: 'honey' }], ['corkboard', 9.4, 3, { id: 'comments', seed: 4 }], ['window', 11.6, 3, { seed: 7, m: 'honey' }],
    ['goods_dock', 14.3, 0, { n: 1, open: 1 }], ['window_wide', 18.2, 0, { seed: 2 }], ['goods_slips', 20.7, 0, { id: 'slips' }], ['tools', 23, 0], ['window_wide', 25.4, 0, { seed: 8 }], ['window', 28, 0, { seed: 1 }],
    ['window_wide', 35.5, 2, { seed: 4, m: 'honey' }], ['goods_trail', 38, 2, {}], ['window', 41.2, 2, { seed: 6, m: 'honey' }],
    ['corkboard', 6.4, 11, { seed: 9 }],
    ['picture', 14, 11, { seed: 0 }], ['goods_pegs', 17.1, 11],
    ['sign_big', 21.6, 11, { text: 'CAIRNLINE', m: 'green' }], ['goods_climb', 30.7, 11, { seed: 8 }], ['goods_pegs', 40, 11, { m: 'oak' }],
  ],
  items: [
    // care team
    ['goods_carepod', 1.2, 5.7, { seed: 1, felt: 'coral' }], ['goods_carepod', 4.6, 5.7, { seed: 2, felt: 'gold', art: 'doc', id: 'helpdesk' }], ['goods_carepod', 8, 5.7, { seed: 3, felt: 'teal' }], ['chair', 2.2, 6.7, { m: 'coral' }], ['chair', 5.6, 6.7, { m: 'gold' }], ['chair', 9, 6.7, { m: 'teal' }], ['desk', 7.4, 9.5, { m: 'honey', dual: 1, plant: 1, seed: 1 }], ['chair', 8.4, 8.5, { dir: 'down', m: 'leaf' }], ['table', 1, 9.8, { id: 'binder', on: 'books' }], ['plant', 12, 5.6, { seed: 3 }], ['bin', 11.4, 9.8],
    // returns hall
    ['goods_mountain', 18.2, 2.2, { id: 'parcels', seed: 1 }], ['goods_pallet', 14.4, 2.6, { load: 'cartons', seed: 6 }], ['goods_jack', 16.2, 3.2, { m: 'leaf' }], ['goods_sewing', 21.7, 2.3, { id: 'repairs', cloth: 'coral' }], ['chair', 23.2, 3.3, { m: 'leaf' }], ['goods_sewing', 25.9, 2.3, { cloth: 'blue', m2: 'coral' }], ['chair', 27.4, 3.3, { m: 'leaf' }], ['goods_rack', 29.95, 2.2, { load: 'gear', seed: 5, m: 'green', m2: 'gold', tags: 1 }],
    ['goods_conveyor', 17, 5.8, { w: 13, seed: 3, n: 2 }], ['goods_bin', 17.4, 9.6, { text: 'RESTOCK', load: 'gear', m: 'leaf', seed: 2 }], ['goods_bin', 19.6, 9.6, { text: 'OUTLET', load: 'cloth', m: 'gold', seed: 3 }], ['goods_bin', 21.8, 9.6, { text: 'REPAIR', load: 'gear', m: 'coral', seed: 5 }], ['goods_mountain', 31, 8.8, { seed: 4 }], ['desk', 24.8, 8.4, { m: 'honey', id: 'log', seed: 3 }], ['chair', 25.8, 7.4, { dir: 'down', m: 'coral' }], ['goods_hazard', 14, 7.2, { w: 2.6 }], ['goods_pallet', 28.2, 9.75, { load: 'cartons', n: 2, seed: 8 }], ['goods_scale', 31.4, 5.8, { m: 'leaf' }], ['boxes', 14.1, 9.7],
    // Jess's office
    ['rug', 36.2, 5.6, { w: 6, h: 4, m: 'coral', m2: 'cream' }], ['desk', 37.6, 7, { m: 'honey', lamp: 1, plant: 1, seed: 2 }], ['chair', 38.6, 6, { dir: 'down', m: 'coral' }], ['armchair', 40.6, 4.5, { m: 'gold' }], ['goods_log', 35.2, 9.6, { blanket: 'red' }], ['plant_tall', 42, 9.6, { m: 'coral' }], ['shelf_low', 35, 4.2, { on: 'trophy' }],
    // camp kitchen
    ['goods_urn', 1.1, 13, { m: 'honey' }], ['fridge', 3, 13], ['goods_fire', 3.5, 15.4], ['goods_stump', 1.7, 15.4], ['goods_stump', 6.4, 15.4], ['goods_log', 3, 18, { blanket: 'blue' }], ['goods_stump', 1.6, 17.3], ['plant', 8, 18.8, { seed: 2 }], ['cooler', 1, 18.9],
    // project room
    ['whiteboard', 10.7, 13.2, { seed: 1, id: 'desk' }], ['rug', 11.6, 15.4, { w: 7.4, h: 3.2, m: 'green', m2: 'cream', kind: 'check' }], ['table_long', 12.3, 15.8, { m: 'honey', kind: 'trestle', on: 'samples' }], ['plant_tall', 19, 18.6, { m: 'coral' }], ['lamp_floor', 10.2, 18.6],
    // the shop
    ['goods_boots', 21.3, 13.1, { seed: 3 }], ['goods_crashmat', 30.7, 13.05, { w: 6 }], ['goods_jackets', 24.4, 15.4, { seed: 1 }], ['goods_tent', 21.8, 18.4, { m: 'coral', m2: 'gold' }], ['goods_jackets', 26.2, 18.2, { seed: 4 }], ['goods_boots', 21.6, 22.6, { seed: 5, m: 'oak' }], ['bench', 25, 22.7, { m: 'coral' }],
    ['reception', 33.6, 17.4, { m: 'green', top: 'honey', sign: 'PAY AND RETURNS', id: 'till' }], ['goods_bin', 39, 17.2, { text: 'DROP', m: 'coral', id: 'drop' }], ['rug', 33.4, 18.8, { w: 5.2, h: 2, m: 'green', m2: 'cream' }], ['rug', 29.4, 17.6, { w: 3.4, h: 3.2, m: 'teal', m2: 'cream' }], ['goods_kayaks', 38.8, 21.8], ['goods_bike', 29.6, 18.5, {}], ['goods_tent', 33.4, 21.7, { m: 'teal', m2: 'gold' }], ['goods_stump', 37.6, 22.6], ['mat', 29.5, 23, { m: 'green' }], ['goods_jackets', 39.8, 14.4, { seed: 6 }], ['plant_tall', 42, 18.6, { m: 'coral' }],
    // the demo camp outside
    ['goods_tent', 2, 22, { m: 'gold', m2: 'coral' }], ['goods_fire', 7, 22.4], ['goods_log', 6.4, 21.3], ['goods_kayaks', 11, 23], ['goods_stump', 9.6, 22.8], ['goods_log', 16.4, 23.2, { blanket: 'blue' }],
  ],
  people: { jess: { x: 39.1, y: 6.8, face: 'down' }, marisol: { x: 8.9, y: 9.3, face: 'down' }, dale: { x: 26.3, y: 8.2, face: 'down' } },
  exec: { x: 19, y: 17, face: 'left' }, teammate: { x: 11, y: 17.6, face: 'right' }, desk: { x: 12.2, y: 15, face: 'up' },
  meet: [[13.6, 15.8, 'down'], [15.4, 15.8, 'down'], [17, 15.8, 'down'], [15.4, 18.4, 'up']],
  staff: [
    { id: 'staff1', x: 2.7, y: 7.6, face: 'up', sit: 1, work: 'type' }, { id: 'staff2', x: 9.5, y: 7.6, face: 'up', sit: 1, work: 'type' }, { id: 'staff3', x: 23.7, y: 4.2, face: 'up', sit: 1, work: 'type' },
    { id: 'staff4', x: 20, y: 7.4, face: 'up', walk: [[18.4, 7.4, 'up', 4600], [22.6, 7.4, 'up', 4600], [20.6, 9, 'down', 3000], [17, 5.4, 'right', 2600]] },
    { id: 'staff5', x: 28.4, y: 7.4, face: 'up', walk: [[28.8, 7.4, 'up', 4200], [30.4, 4.4, 'up', 3600], [30.2, 9, 'right', 3000], [27.4, 14.4, 'down', 1000]] },
    { id: 'staff6', x: 36, y: 17.2, face: 'down', work: 'type' }, { id: 'staff7', x: 31.4, y: 15, face: 'up' }, { id: 'staff8', x: 27.6, y: 21, face: 'left', walk: [[30.4, 20, 'down', 5200], [27.6, 16.8, 'up', 3200], [24, 21.4, 'up', 3600]] },
  ],
  extras: [
    [20.4, 5.5, 'down', 'write', 'parcel sorter', { outfit: 'apron', top: 'forest' }], [26.6, 5.5, 'down', 'think', 'parcel sorter', { outfit: 'apron', top: 'forest' }], [27.9, 4.2, 'up', 'type', 'gear tech'],
    { x: 2.2, y: 15.95, z: 16.45, face: 'right', do: 'eat', role: 'shop assistant' }, { x: 6.9, y: 15.95, z: 16.45, face: 'left', do: 'sittalk', role: 'customer care' }, { x: 4.8, y: 18.7, z: 19.1, face: 'up', do: 'eat', role: 'gear tech' },
    [37.7, 19.6, 'up', 'listen', 'customer', { outfit: 'parka', top: 'mustard' }], [34.4, 20, 'up', 'phone', 'customer'], [33.6, 15.4, 'left', 'listen', 'customer', { outfit: 'tee', top: 'red' }],
    [23.4, 15.4, 'up', 'think', 'customer'], [41.3, 16.7, 'up', 'think', 'customer'], { x: 26.4, y: 23.6, z: 23.75, face: 'down', do: 'sit', role: 'customer' },
  ],
};
