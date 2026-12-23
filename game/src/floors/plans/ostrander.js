// Ostrander Customs Brokerage, on the port: everything is built round the sample room, where imported goods get opened,
// tagged and argued over. Rule books up the street side, the entry floor above, the COO's office out over the harbour.
export default {
  id: 'lg-customs-01',
  outside: { wall: 'white', ground: 'steel', yards: [[0, -1, 27, 3, 'quaysetts'], [11, 24, 38, 26, 'quaysetts']] },
  map: [
    '                           ###############',
    '                           ###############',
    '                           #ggggggggggggg#',
    '############################ggggggggggggg#',
    '############################ggggggggggggg#',
    '#rrrrrrrrrrr#eeeeeeeeeeeeee#ggggggggggggg#',
    '#rrrrrrrrrrr#eeeeeeeeeeeeeeeggggggggggggg#',
    '#rrrrrrrrrrr#eeeeeeeeeeeeeeeggggggggggggg#',
    '#rrrrrrrrrrr#eeeeeeeeeeeeee#ggggggggggggg#',
    '#rrrrrrrrrrr#eeeeeeeeeeeeee##########gg###',
    '#rrrrrrrrrrr#eeeeeeeeeeeeee##########gg###',
    '#rrrrrrrrrrr#eeeeeeeeeeeeee#ppppppppppppp#',
    '########rr#######eee########ppppppppppppp#',
    '########rr#######eee########ppppppppppppp#',
    '#lllllllll#sssssssssssssssspppppppppppppp#',
    '#lllllllll#sssssssssssssssspppppppppppppp#',
    '#llllllllllssssssssssssssss#ppppppppppppp#',
    '#llllllllllssssssssssssssss############pp#',
    '#lllllllll#ssssssssssssssss############pp#',
    '#lllllllll#ssssssssssssssss#iiiiii#kkkkkk#',
    '#lllllllll#ssssssssssssssssiiiiiii#kkkkkk#',
    '#lllllllll#ssssssssssssssssiiiiiii#kkkkkk#',
    '#lllllllll#ssssssssssssssss#iiiiii#kkkkkk#',
    '#lllllllll################################',
    '#lllllllll#                               ',
    '####ll#####                               ',
  ],
  rooms: { l: { name: 'Front hall', floor: 'oakdark', wall: 'goods_port' }, r: { name: 'Rule book library', floor: 'herringdark', wall: 'goods_charter' }, e: { name: 'Entry floor', floor: 'carpet_steel', wall: 'goods_port' }, s: { name: 'Sample room', floor: 'goods_wharf', wall: 'goods_port' }, g: { name: 'Harbour office', floor: 'walnut', wall: 'navy' }, p: { name: 'Project room', floor: 'ash', wall: 'goods_charter' }, i: { name: 'Systems room', floor: 'rubber_blue', wall: 'control' }, k: { name: 'Galley', floor: 'tile_check', wall: 'tileblue' } },
  walls: [
    ['goods_harbour', 31.9, 0, { m: 'walnut', seed: 1 }], ['goods_harbour', 36.5, 0, { m: 'walnut', seed: 4, view: 2 }],
    ['window_wide', 13.6, 3, { seed: 2 }], ['tv', 16.6, 3, { id: 'queue', title: 'ENTRIES TODAY' }], ['window_wide', 19.6, 3, { seed: 6 }], ['corkboard', 22.6, 3, { id: 'board', seed: 5 }], ['window', 25.2, 3, { seed: 9 }],
    ['goods_swatches', 33.2, 9, {}], ['picture', 35.4, 9, { seed: 1 }], ['clock', 39.4, 9],
    ['sign_big', 1.2, 12, { text: 'OSTRANDER', m: 'navy' }], ['cert', 4.7, 12], ['cert', 5.5, 12], ['cert', 6.3, 12, { m: 'walnut' }], ['goods_lifering', 7.1, 12],
    ['sign', 15.4, 12, { text: 'SAMPLES', m: 'navy' }], ['goods_pennants', 22, 12],
    ['board', 30.6, 17, { seed: 3, id: 'jobs' }], ['calendar', 35.2, 17, { id: 'calendar' }], ['picture', 37, 17, { seed: 5 }],
  ],
  items: [
    // front hall
    ['rug', 1.8, 18.6, { w: 6, h: 3, m: 'navy', m2: 'gold' }], ['reception', 1.6, 16.2, { m: 'navy', top: 'oak', sign: 'WELCOME' }], ['bench', 1.2, 22, { m: 'navy' }], ['goods_globe', 8.7, 20.4], ['plant', 1, 19.4, { m: 'gold', seed: 8 }], ['plant_tall', 8.8, 23.8, { m: 'gold' }], ['mat', 4, 23.9], ['coat_rack', 8.8, 18.6],
    // rule books
    ['goods_rulebooks', 1, 5, { id: 'rules', seed: 1, ladder: 96 }], ['goods_rulebooks', 6.1, 5, { seed: 3, ladder: false }], ['rug', 2.6, 7.3, { w: 6, h: 3.6, m: 'red', m2: 'gold' }], ['desk', 4, 8.6, { m: 'walnut', lamp: 1, seed: 1 }], ['chair', 5, 7.6, { dir: 'down', m: 'red' }], ['table', 1, 10.6, { id: 'binder', on: 'books', m: 'walnut' }], ['files', 11, 6.4, { m: 'walnut', on: 'box' }], ['armchair', 10.1, 8.7, { m: 'red' }], ['safe', 1.1, 7.8],
    // entry floor
    ['desk_up', 13.4, 5.6, { dual: 1, m: 'oak', seed: 1 }], ['desk_up', 17, 5.6, { dual: 1, m: 'oak', seed: 2, art: 'doc' }], ['desk_up', 20.6, 5.6, { dual: 1, m: 'oak', seed: 3, art: 'doc', art2: 'table' }], ['chair', 14.4, 6.6, { m: 'blue' }], ['chair', 18, 6.6, { m: 'blue' }], ['chair', 21.6, 6.6, { m: 'blue' }],
    ['desk_up', 13.4, 9, { dual: 1, m: 'oak', seed: 4 }], ['desk_up', 20.6, 9, { dual: 1, m: 'oak', seed: 5, plant: 1 }], ['chair', 14.4, 10, { m: 'blue' }], ['chair', 21.6, 10, { m: 'blue' }], ['table', 24.7, 8.6, { id: 'inbox', on: 'print', m: 'oak' }], ['printer', 24.7, 10.6, { id: 'report' }], ['bin', 17, 9.4], ['plant', 13, 11, { seed: 3, m: 'gold' }],
    // sample room
    ['goods_rack', 11.2, 14, { load: 'goods', tags: 1, seed: 2, m: 'navy', m2: 'gold' }], ['goods_scope', 20.4, 14, { m: 'oak' }], ['goods_scope', 22.7, 14, { m: 'oak' }],
    ['goods_samples', 11.9, 16.8, { id: 'samples', seed: 1 }], ['goods_samples', 19.9, 16.8, { seed: 2 }], ['goods_crate', 11.2, 20.2, { seed: 1 }], ['goods_crate', 11.4, 21.8, { seed: 2 }], ['goods_scale', 13.8, 21.7], ['goods_cage', 15.4, 20.7, { id: 'held' }], ['goods_pallet', 20.9, 21.7, { load: 'crate', stamp: '52' }], ['goods_pallet', 23, 21.8, { load: 'sacks' }],
    // the harbour office
    ['rug', 32.4, 3.9, { w: 7, h: 4, m: 'navy', m2: 'gold' }], ['goods_shipmodel', 28.4, 2.2], ['goods_telescope', 39.7, 3], ['desk', 34.4, 5.3, { m: 'walnut', lamp: 1, seed: 2 }], ['chair', 35.4, 4.3, { dir: 'down', m: 'navy' }], ['armchair', 30, 4.9, { m: 'gold' }], ['armchair', 34.4, 7.7, { m: 'gold' }], ['plant_tall', 40, 7.8, { m: 'gold' }], ['plant', 28.3, 7.9, { m: 'gold', seed: 2 }], ['shelf_low', 30.4, 7.9, { on: 'trophy', m: 'walnut', id: 'menus' }],
    // project room
    ['rug', 30.6, 13.2, { w: 7, h: 3.2, m: 'red', m2: 'cream', kind: 'medallion' }], ['whiteboard', 28.8, 11.2, { seed: 3, id: 'desk' }], ['table_long', 31.2, 13.7, { m: 'walnut', kind: 'island', on: 'parcels', m2: 'navy' }], ['shelf_low', 32.8, 11, { on: 'plant', m: 'oak' }], ['plant', 28.2, 16, { seed: 5, m: 'gold' }], ['coat_rack', 36, 11.1, { seed: 2 }], ['lamp_floor', 40, 11.4],
    // systems room
    ['server', 28, 19, { seed: 2 }], ['server', 29.1, 19, { seed: 5 }], ['desk', 30.5, 21, { m: 'white', dual: 1, seed: 3 }], ['chair', 31.5, 20, { dir: 'down', m: 'teal' }], ['files', 33, 19, { on: 'box' }], ['plant', 28, 22, { seed: 6, m: 'teal' }],
    // galley
    ['counter', 35, 19, { m: 'white' }], ['table_round', 36, 20.8, { on: 'coffee' }], ['stool', 35, 21.7, { m: 'navy' }], ['stool', 38, 21.7, { m: 'navy' }], ['cooler', 40, 22],
    // the yard
    ['goods_container', 1.4, 0.3, { m: 'teal', text: 'TIDEL 208' }], ['goods_container', 7, 0.5, { m: 'coral', text: 'MARRO 771' }], ['goods_container', 14.6, 0.4, { m: 'gold', text: 'QUILL 315' }], ['goods_container', 20.4, 0.2, { m: 'blue', text: 'TIDEL 940' }], ['goods_container', 13, 24.2, { m: 'blue', text: 'MARRO 112' }], ['goods_container', 18.6, 24.4, { m: 'coral', text: 'QUILL 560' }], ['goods_container', 31, 24.2, { m: 'teal', text: 'TIDEL 083' }], ['goods_forklift', 26.2, 25, { load: 0, m: 'gold' }],
  ],
  people: { gwen: { x: 35.9, y: 5.1, face: 'down' }, rafael: { x: 5.5, y: 8.4, face: 'down' }, meilin: { x: 22.4, y: 16.8, face: 'down' }, desmond: { x: 32, y: 20.8, face: 'down' } },
  exec: { x: 38.4, y: 14.8, face: 'left' }, teammate: { x: 29.6, y: 15.4, face: 'right' }, desk: { x: 30.3, y: 12.9, face: 'up' },
  meet: [[32.4, 13.8, 'down'], [34.2, 13.8, 'down'], [36, 13.8, 'down'], [34.2, 16.2, 'up']],
  staff: [
    { id: 'staff1', x: 4, y: 16.1, face: 'down', work: 'type' },
    { id: 'staff2', x: 14.9, y: 7.5, face: 'up', sit: 1, work: 'type' }, { id: 'staff3', x: 22.1, y: 7.5, face: 'up', sit: 1, work: 'type' }, { id: 'staff4', x: 14.9, y: 10.9, face: 'up', sit: 1, work: 'type' },
    { id: 'staff5', x: 14, y: 16.8, face: 'down', walk: [[14, 16.7, 'down', 5200], [16.2, 15.6, 'left', 2200], [21.4, 15.4, 'up', 4800], [18.4, 19.6, 'down', 3000], [14.4, 19.4, 'up', 3600]] },
    { id: 'staff6', x: 18.5, y: 11, face: 'up', walk: [[24.2, 9.9, 'right', 3000], [18.6, 8.4, 'up', 3600], [18.5, 14.6, 'down', 1200], [6.6, 10.4, 'up', 4200], [7.6, 16.8, 'left', 2400]] },
    { id: 'staff7', x: 23.7, y: 15.3, face: 'up' },
  ],
};
