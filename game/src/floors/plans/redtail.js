// Redtail Freight Lines: you come in under the route board. The dispatch hall and the drivers' lounge sit below a
// cross-dock with five roller doors; damaged freight waits in the claims cage; the offices look out on the yard.
const HIVIS = { outfit: 'hivis', top: 'hivis', inner: 'navy', bottom: 'denim', hat: 'workcap', hatColor: 'navy' };
export default {
  id: 'lg-dispatch-01',
  outside: { wall: 'steel', ground: 'iron', pat: 'corr', yards: [[31, 23, 47, 26]] },
  map: [
    '##############################################',
    '##############################################',
    '#ddddddddddddddddddddddddddddd#cccccccccccccc#',
    '#ddddddddddddddddddddddddddddd#cccccccccccccc#',
    '#ddddddddddddddddddddddddddddd#cccccccccccccc#',
    '#ddddddddddddddddddddddddddddddcccccccccccccc#',
    '#ddddddddddddddddddddddddddddddcccccccccccccc#',
    '#ddddddddddddddddddddddddddddd#cccccccccccccc#',
    '#ddddddddddddddddddddddddddddd################',
    '#ddddddddddddddddddddddddddddd################',
    '#ddddddddddddddddddddddddddddd#pppppppppppppp#',
    '#ddddddddddddddddddddddddddddd#pppppppppppppp#',
    '#####dd############ddd#########pppppppppppppp#',
    '#####dd############ddd#########pppppppppppppp#',
    '#bbbbbbbbb#xxxxxxxxxxxxxxxxxxxppppppppppppppp#',
    '#bbbbbbbbb#xxxxxxxxxxxxxxxxxxxppppppppppppppp#',
    '#bbbbbbbbb#xxxxxxxxxxxxxxxxxxx###########pp###',
    '#bbbbbbbbbbxxxxxxxxxxxxxxxxxxx###########pp###',
    '#bbbbbbbbbbxxxxxxxxxxxxxxxxxxx#vvvvvvvv#ttttt#',
    '#bbbbbbbbb#xxxxxxxxxxxxxxxxxxxvvvvvvvvv#ttttt#',
    '#bbbbbbbbb#xxxxxxxxxxxxxxxxxxxvvvvvvvvv#ttttt#',
    '#bbbbbbbbb#xxxxxxxxxxxxxxxxxxx#vvvvvvvv#ttttt#',
    '#bbbbbbbbb#xxxxxxxxxxxxxxxxxxx################',
    '#bbbbbbbbb#xxxxxxxxxxxxxxxxxxx#               ',
    '#bbbbbbbbb#xxxxxxxxxxxxxxxxxxx#               ',
    '##############xx###############               ',
  ],
  rooms: { x: { name: 'Dispatch hall', floor: 'carpet_grey', wall: 'goods_dispatch' }, d: { name: 'Cross-dock', floor: 'goods_loading', wall: 'goods_dock' }, c: { name: 'Claims', floor: 'concrete_warm', wall: 'goods_dispatch' }, b: { name: "Drivers' lounge", floor: 'tile_diner', wall: 'coral' }, p: { name: 'Project room', floor: 'oakdark', wall: 'plaster' }, v: { name: 'Customer office', floor: 'carpet_red', wall: 'library' }, t: { name: 'Systems office', floor: 'rubber_blue', wall: 'control' } },
  walls: [
    ['goods_dock', 1.3, 0, { n: 1, open: 1 }], ['window', 5.3, 0, { seed: 1, m: 'steel' }], ['goods_dock', 7.1, 0, { n: 2, open: 1 }], ['window', 11.1, 0, { seed: 4, m: 'steel' }], ['goods_dock', 12.9, 0, { n: 3 }], ['window', 16.9, 0, { seed: 7, m: 'steel' }], ['goods_dock', 18.7, 0, { n: 4, open: 1 }], ['window', 22.7, 0, { seed: 2, m: 'steel' }], ['goods_dock', 24.5, 0, { n: 5 }], ['clock', 28.8, 0],
    ['window_wide', 34.4, 0, { seed: 3, blind: 'cream' }], ['sign', 37.2, 0, { text: 'CLAIMS', m: 'red' }], ['window', 39.4, 0, { seed: 8 }], ['corkboard', 41.2, 0, { id: 'photos', seed: 7 }],
    ['calendar', 34.7, 8], ['goods_yard', 36.1, 8, { seed: 2 }], ['tv', 42.6, 8, { title: 'ON TIME', art: 'bars', art2: 'chart' }],
    ['extinguisher', 4.1, 12], ['sign_big', 22.4, 12, { text: 'REDTAIL', m: 'red' }],
    ['goods_routes', 12.1, 12, { id: 'board', seed: 5 }], ['tv', 25.6, 12, { id: 'queue', title: 'EXCEPTIONS', art2: 'table' }], ['clock', 28.4, 12],
    ['picture', 31.4, 16, { seed: 0 }], ['cert', 37.3, 16],
  ],
  items: [
    // the cross-dock
    ['goods_lane', 1, 2.2, { w: 4.1, h: 5, n: 1 }], ['goods_lane', 6.8, 2.2, { w: 4.1, h: 5, n: 2 }], ['goods_lane', 12.6, 2.2, { w: 4.1, h: 5, n: 3 }], ['goods_lane', 18.4, 2.2, { w: 4.1, h: 5, n: 4 }], ['goods_lane', 24.2, 2.2, { w: 4.1, h: 5, n: 5 }], ['goods_hazard', 1, 7.4, { w: 17.4 }], ['goods_hazard', 22.6, 7.4, { w: 7 }],
    ['goods_pallet', 1.2, 3.2, { load: 'cartons', seed: 1 }], ['goods_pallet', 1.2, 5, { load: 'wrap', seed: 2 }], ['goods_jack', 3, 5.6], ['goods_pallet', 7.1, 3.2, { load: 'drums' }], ['goods_pallet', 7.1, 5, { load: 'sacks' }], ['goods_pallet', 12.8, 2.6, { load: 'wrap', n: 4, seed: 4 }], ['goods_pallet', 14.7, 2.6, { load: 'crate', stamp: '77' }], ['goods_pallet', 12.8, 4.6, { load: 'cartons', seed: 7 }],
    ['goods_forklift', 19.2, 4.6], ['goods_pallet', 24.4, 2.6, { load: 'cartons', n: 4, seed: 3 }], ['goods_pallet', 26.4, 2.6, { load: 'wrap', seed: 9 }], ['goods_pallet', 24.4, 4.6, { load: 'drums' }],
    ['goods_rack', 7.6, 10.8, { seed: 4, m2: 'gold' }], ['goods_labelbench', 12, 9.7, {}], ['goods_straps', 15.4, 10.8, {}], ['goods_pallet', 1.1, 10.8, { load: 'empty', n: 5 }], ['goods_tyres', 2.95, 10.8], ['goods_scale', 17.6, 10.8, { m: 'red' }], ['goods_pallet', 26.6, 10.8, { load: 'wrap', n: 2, seed: 5 }], ['desk', 23.4, 10.4, { m: 'steel', id: 'log', seed: 1 }], ['chair', 24.4, 9.4, { dir: 'down', m: 'red' }], ['goods_vending', 28.6, 10.8, { m: 'blue' }],
    ['goods_step', 5, 13.05, {}], ['goods_step', 19, 13.05, { w: 3 }],
    // claims
    ['files3', 31.2, 2], ['desk', 32.4, 4.9, { m: 'walnut', lamp: 1, seed: 3 }], ['chair', 33.4, 3.9, { dir: 'down', m: 'red' }], ['goods_cage', 39.6, 2.9, { fill: 'damage', text: 'DAMAGED', id: 'cage' }], ['goods_damaged', 36.6, 3, { id: 'damaged' }], ['table', 36.4, 6.6, { id: 'file', on: 'print', m: 'oak' }], ['goods_damaged', 42.4, 6.8], ['goods_jack', 39.6, 6.7, { m: 'red' }],
    // project room
    ['whiteboard', 31.4, 10.2, { seed: 0, id: 'desk' }], ['rug', 34.4, 12, { w: 7, h: 3, m: 'red', m2: 'cream', kind: 'stripe' }], ['table_long', 35, 12.4, { m: 'oak', kind: 'island', on: 'plans', m2: 'red' }], ['shelf_low', 40.6, 10, { on: 'trophy', m: 'oak' }], ['plant_tall', 44, 11.2, { m: 'coral' }], ['coat_rack', 43.8, 14.6], ['plant', 31.2, 15, { seed: 3 }],
    // dispatch hall
    ['rug', 18.95, 14.3, { w: 3.1, h: 6.2, m: 'red', m2: 'gold' }], ['goods_console', 11.9, 16.2, { seed: 1 }], ['chair', 13.3, 17.2, { m: 'red' }], ['chair', 16.3, 17.2, { m: 'red' }], ['goods_console', 22.8, 15.6, { seed: 4 }], ['chair', 24.2, 16.6, { m: 'red' }], ['chair', 27.2, 16.6, { m: 'red' }],
    ['desk_up', 11.6, 19.6, { dual: 1, m: 'ash', seed: 1 }], ['desk_up', 15, 19.6, { dual: 1, m: 'ash', seed: 2 }], ['chair', 12.6, 20.6, { m: 'red' }], ['chair', 16, 20.6, { m: 'red' }],
    ['desk', 23.8, 20.2, { m: 'ash', dual: 1, seed: 1 }], ['chair', 24.8, 19.2, { dir: 'down', m: 'red' }], ['printer', 27.4, 20.4, { id: 'report' }],
    ['mat', 14, 23.9], ['bench', 10.9, 23.6, { m: 'red' }], ['reception', 18.8, 21.9, { m: 'red', top: 'ash', sign: 'DRIVERS SIGN IN' }], ['planter', 26, 23.7], ['bin', 18.4, 19.4], ['plant_tall', 18, 15, { m: 'coral' }], ['files', 29, 22.2, { on: 'box', id: 'forms' }],
    // the lounge
    ['goods_lockers', 1.1, 14, { m: 'red' }], ['goods_urn', 7.1, 14, { m: 'oak' }], ['goods_vending', 9.1, 14, { m: 'teal' }], ['rug', 1.2, 17.6, { w: 5, h: 3, m: 'red', m2: 'gold' }], ['sofa', 1.6, 17.4, { m: 'blue' }], ['coffee_table', 2.6, 19.2], ['table_round', 6.4, 20.4, { on: 'coffee', m: 'white' }], ['stool', 5.3, 21.4], ['stool', 8.5, 21.4], ['table_round', 2, 21.8, { m: 'white' }], ['stool', 1, 23], ['stool', 4.1, 23], ['plant', 9, 23.7, { seed: 7 }], ['coat_rack', 1, 20.2],
    // offices
    ['rug', 32.6, 19, { w: 5.4, h: 3, m: 'gold', m2: 'cream' }], ['desk', 34, 20, { m: 'walnut', plant: 1, seed: 0 }], ['chair', 35, 19, { dir: 'down', m: 'gold' }], ['bookshelf', 33.2, 18, { m: 'walnut', seed: 3 }], ['plant_tall', 38, 21, { m: 'coral' }], ['armchair', 31.1, 20.9, { m: 'red', id: 'letters' }],
    ['server', 40, 18, { seed: 2 }], ['server', 43.9, 18, { seed: 6 }], ['desk', 41, 20.6, { m: 'steel', dual: 1, seed: 2 }], ['chair', 42, 19.6, { dir: 'down', m: 'blue' }], ['bin', 40, 20.9],
    // the yard
    ['goods_truck', 32.6, 23.6], ['goods_pallet', 43.4, 23.6, { load: 'empty', n: 4 }],
  ],
  people: { brenda: { x: 35.5, y: 19.8, face: 'down' }, marcus: { x: 25.3, y: 20, face: 'down' }, yolanda: { x: 33.9, y: 4.7, face: 'down' }, pete: { x: 42.5, y: 20.4, face: 'down' } },
  exec: { x: 42.4, y: 13.8, face: 'left' }, teammate: { x: 33.4, y: 14.2, face: 'right' }, desk: { x: 33, y: 11.9, face: 'up' },
  meet: [[36.2, 12.4, 'down'], [38, 12.4, 'down'], [39.8, 12.4, 'down'], [38, 15, 'up']],
  staff: [
    { id: 'staff1', x: 13.8, y: 18.1, face: 'up', sit: 1, work: 'type' }, { id: 'staff2', x: 27.7, y: 17.5, face: 'up', sit: 1, work: 'type' }, { id: 'staff3', x: 13.1, y: 21.5, face: 'up', sit: 1, work: 'type' },
    { id: 'staff4', x: 24.9, y: 10.2, face: 'down', sit: 1, work: 'type' },
    { id: 'staff5', x: 10, y: 8.6, face: 'up', walk: [[5.4, 6.4, 'left', 4200], [11.6, 5.2, 'left', 3800], [16.4, 8.6, 'down', 2600], [23.2, 6.6, 'right', 4200], [22.6, 9, 'right', 2400]] },
    { id: 'staff6', x: 20.4, y: 18, face: 'up', walk: [[20.4, 16.6, 'left', 3600], [17.6, 22.6, 'left', 2000], [26.4, 18.6, 'up', 3000], [18.4, 15, 'left', 4600]] },
    { id: 'staff7', x: 21, y: 21.8, face: 'down', work: 'type' }, { id: 'staff8', x: 7.6, y: 16.2, face: 'up' },
  ],
  extras: [
    [16.8, 18.1, 'up', 'sittalk', 'dispatcher'], [24.7, 17.5, 'up', 'type', 'dispatcher'], [16.5, 21.5, 'up', 'type', 'customer service rep'],
    [20.4, 24.1, 'up', 'listen', 'driver', HIVIS], [22.4, 24.2, 'up', 'phone', 'driver', { outfit: 'bomber', top: 'red' }],
    { x: 2.7, y: 18.5, z: 18.5, face: 'down', do: 'sit', role: 'driver', look: { outfit: 'overshirt', top: 'olive' } }, { x: 4.5, y: 18.5, z: 18.5, face: 'down', do: 'eat', role: 'driver', look: HIVIS }, [5.8, 22.2, 'right', 'eat', 'driver', { outfit: 'bomber', top: 'navy' }], [9, 22.2, 'left', 'sittalk', 'driver', HIVIS],
    [13.5, 11.4, 'up', 'write', 'dock hand', HIVIS], [10.2, 4.8, 'left', 'think', 'dock hand', HIVIS], [17.5, 4.6, 'left', 'write', 'dock hand', HIVIS], [43.8, 6, 'up', 'write', 'claims examiner'],
  ],
};
