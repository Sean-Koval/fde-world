// Bramblecart's loft: in through the snack bar, up into one big open floor of shared tables, plants and bean bags. A photo
// studio in one wing, the product test corner in the other, a little garden court between them.
export default {
  id: 'rt-catalog-01',
  outside: { wall: 'pink', ground: 'cream' },
  map: [
    '##############                              ',
    '##############                              ',
    '#ffffffffffff#          ####################',
    '#ffffffffffff#          ####################',
    '#ffffffffffff#          #qqqqqqqqqq#hhhhhhh#',
    '#ffffffffffff############qqqqqqqqqq#hhhhhhh#',
    '#ffffffffffff############qqqqqqqqqq#hhhhhhh#',
    '#ffffffffffff#oooooooooo#qqqqqqqqqq#hhhhhhh#',
    '#ffffffffffff#oooooooooo#qqqqqqqqqq#hhhhhhh#',
    '#ffffffffffff#oooooooooo#qqqqqqqqqq#hhhhhhh#',
    '#####fff######oooooooooo###qq#########hh####',
    '#####fff######oooooooooo###qq#########hh####',
    '#ooooooooooooooooooooooooooooo#pppppppppppp#',
    '#ooooooooooooooooooooooooooooo#pppppppppppp#',
    '#oooooooooooooooooooooooooooooppppppppppppp#',
    '#oooooooooooooooooooooooooooooppppppppppppp#',
    '#ooooooooooooooooooooooooooooo#pppppppppppp#',
    '#ooooooooooooooooooooooooooooo##########pp##',
    '#ooooooooooooooooooooooooooooo##########pp##',
    '#oooooooooooooooooooooooooooookkkkkkkkkkkkk#',
    '#oooooooooooooooooooooooooooookkkkkkkkkkkkk#',
    '#ooooooooooooooooooooooooooooo#kkkkkkkkkkkk#',
    '###############################kkkkkkkkkkkk#',
    '                              #kkkkkkkkkkkk#',
    '                              #####kk#######',
  ],
  rooms: { o: { name: 'The loft', floor: 'whitewood', wall: 'goods_mintbrick' }, f: { name: 'Photo studio', floor: 'concrete', wall: 'plaster' }, q: { name: 'Product test corner', floor: 'goods_confetti', wall: 'goods_blush' }, h: { name: 'Feed room', floor: 'carpet_plum', wall: 'plum' }, p: { name: 'Project room', floor: 'oak', wall: 'goods_blush' }, k: { name: 'Snack bar', floor: 'tile_mint', wall: 'coral' } },
  walls: [
    ['window', 1.4, 0, { seed: 2, blind: 'cream' }], ['window_wide', 9.2, 0, { seed: 5, blind: 'cream' }], ['clock', 11.9, 0],
    ['window_wide', 14.6, 5, { seed: 3 }], ['window_wide', 17.4, 5, { seed: 8 }], ['window_wide', 20.2, 5, { seed: 6 }],
    ['window_wide', 28.4, 2, { seed: 4 }], ['cert', 30.9, 2], ['corkboard', 32, 2, { id: 'recalls', seed: 3 }],
    ['tv', 38.4, 2, { id: 'feeds', title: 'FEEDS IN', art: 'chart', art2: 'table' }], ['window', 41.1, 2, { seed: 9, m: 'gold' }],
    ['goods_vines', 1.3, 10, { seed: 1 }], ['picture', 3.6, 10, { seed: 2, m: 'honey' }], ['goods_neon', 8.6, 10, { text: 'BRAMBLECART' }],
    ['goods_vines', 24.5, 10, { seed: 4 }],
    ['goods_contact', 34.3, 10, { seed: 2 }], ['poster', 37, 10, { seed: 1 }], ['goods_swatches', 40.3, 10, { m: 'honey' }],
    ['chalk', 31.2, 17, { lines: ['SNACK BAR', 'TOAST 2', 'SOUP 4', 'BUN 3', 'OAT MILK'] }], ['goods_vines', 37.6, 17, { seed: 6 }],
  ],
  items: [
    // studio
    ['goods_sweep', 3, 3.4, { m: 'sky', chair: 'coral', id: 'shoot' }], ['goods_softbox', 1.4, 5.4, {}], ['goods_softbox', 8.6, 5.4, { dir: 'left' }], ['goods_camera', 5, 6.9],
    ['desk_up', 9.7, 4.6, { m: 'white', dual: 1, art: 'bars', art2: 'doc', seed: 2 }], ['chair', 10.7, 5.6, { m: 'pink' }], ['goods_highchair', 1.2, 8.6], ['goods_barrow', 2.4, 8.7, { m: 'leaf' }], ['goods_toys', 10.6, 8.7],
    // test corner
    ['goods_rig', 25.4, 4.6, { id: 'rig' }], ['goods_highchair', 28.8, 4.4, { m: 'gold' }], ['goods_highchair', 30, 4.4, { m: 'coral' }], ['kids_rug', 25.2, 6.4], ['goods_toys', 26, 7.2], ['files', 34, 4, { m: 'white', on: 'box' }], ['desk', 30.4, 7.8, { m: 'white', id: 'cases', plant: 1, seed: 2 }], ['chair', 31.4, 6.8, { dir: 'down', m: 'coral' }], ['goods_scale', 33.7, 8.4, { m: 'coral' }],
    // feeds
    ['rug', 37.8, 6, { w: 4.8, h: 3, m: 'gold', m2: 'cream' }], ['server', 36, 4, { seed: 2, id: 'racks' }], ['server', 37.1, 4, { seed: 7 }], ['desk', 38.6, 7, { m: 'white', dual: 1, seed: 0 }], ['chair', 39.6, 6, { dir: 'down', m: 'gold' }], ['goods_beanbag', 41.3, 8.8, { m: 'gold' }], ['plant', 36, 8.7, { m: 'gold', seed: 5 }],
    // the loft: by the court
    ['goods_jungle', 14.2, 7.1, { seed: 1 }], ['goods_jungle', 20.9, 7.1, { seed: 2 }], ['rug', 16.4, 7.9, { w: 5, h: 3, m: 'coral', m2: 'cream' }], ['desk', 17.4, 9, { m: 'white', plant: 1, seed: 3 }], ['chair', 18.4, 8, { dir: 'down', m: 'pink' }], ['armchair', 14, 10.4, { m: 'mint' }], ['armchair', 21.8, 10.4, { m: 'gold' }],
    // shared tables
    ['goods_shared', 2.6, 14.6, { seed: 1, id: 'fixes' }], ['goods_shared', 14.6, 14.6, { seed: 2, m2: 'teal' }],
    ['chair', 3.1, 13.7, { dir: 'down', m: 'mint' }], ['chair', 7.1, 13.7, { dir: 'down', m: 'coral' }], ['chair', 5.1, 16.6, { m: 'gold' }], ['chair', 9.1, 16.6, { m: 'mint' }], ['chair', 15.1, 13.7, { dir: 'down', m: 'gold' }], ['chair', 19.1, 13.7, { dir: 'down', m: 'mint' }], ['chair', 17.1, 16.6, { m: 'coral' }], ['chair', 21.1, 16.6, { m: 'pink' }],
    ['desk', 24.6, 15.2, { m: 'honey', dual: 1, seed: 1 }], ['chair', 25.6, 14.2, { dir: 'down', m: 'coral' }],
    // samples and soft seats
    ['rug', 1.6, 18.6, { w: 7, h: 3, m: 'pink', m2: 'cream' }], ['goods_beanbag', 1.8, 19, { m: 'coral' }], ['goods_beanbag', 4.3, 20.2, { m: 'gold' }], ['goods_beanbag', 6.8, 19, { m: 'teal' }], ['goods_rack', 10, 20.7, { load: 'home', seed: 3, m: 'pink', m2: 'gold', tags: 1, id: 'samples' }], ['goods_rack', 14.2, 20.7, { load: 'home', seed: 8, m: 'pink', m2: 'teal', mix: 0.25 }], ['goods_potting', 18.8, 19.3, {}], ['goods_jungle', 22.1, 20.8, { seed: 3 }], ['goods_packing', 25.9, 18, {}], ['table', 25.4, 20.6, { id: 'inbox', on: 'print', m: 'honey' }], ['plant_tall', 1, 16.6, { m: 'coral' }], ['bin', 12.6, 15], ['goods_barrow', 12, 12.2, { m: 'coral' }], ['kiosk', 23.9, 12.5, { id: 'report' }],
    // project room
    ['whiteboard', 31.3, 12.2, { seed: 2, id: 'desk' }], ['rug', 33, 13.6, { w: 8, h: 3, m: 'mint', m2: 'cream', kind: 'round' }], ['table_long', 34, 13.9, { m: 'honey', kind: 'pair', on: 'samples', m2: 'pink' }], ['plant_tall', 42, 15.7, { m: 'pink' }], ['goods_beanbag', 31.1, 16, { m: 'mint' }],
    // snack bar
    ['counter', 33, 19, { m: 'mint', top: 'honey' }], ['fridge', 37.1, 19], ['counter_high', 33.4, 21, { m: 'coral', top: 'white', on: 'pastry' }], ['table_round', 39.6, 21, { on: 'plant', m: 'white' }], ['stool', 38.6, 21.9, { m: 'gold' }], ['stool', 41.8, 21.9, { m: 'coral' }], ['mat', 35, 23, { m: 'coral' }], ['plant', 31.2, 22.8, { seed: 9 }], ['bench', 39.4, 22.9, { m: 'teal' }],
    // the court outside
    ['goods_jungle', 14.4, 3.4, { seed: 5 }], ['bench', 18, 3.4, { m: 'honey' }], ['goods_jungle', 21, 3.5, { seed: 6 }], ['goods_barrow', 16.6, 1.4], ['planter', 19.8, 1.2, { m: 'honey' }],
    // the strip of garden along the front
    ['planter', 2, 23.4, { m: 'honey' }], ['planter', 5.4, 23.4, { m: 'honey' }], ['goods_barrow', 9.6, 23.7, { m: 'coral' }], ['bench', 13, 23.6, { m: 'gold' }], ['goods_jungle', 17, 23.6, { seed: 7 }], ['planter', 21.4, 23.4, { m: 'honey' }], ['planter', 24.8, 23.4, { m: 'honey' }],
  ],
  people: { celeste: { x: 18.9, y: 8.8, face: 'down' }, ravi: { x: 26.1, y: 15, face: 'down' }, joanna: { x: 31.9, y: 7.6, face: 'down' }, hugo: { x: 40.1, y: 6.8, face: 'down' } },
  exec: { x: 41.3, y: 14.8, face: 'left' }, teammate: { x: 32.4, y: 15.2, face: 'right' }, desk: { x: 32.8, y: 13.9, face: 'up' },
  meet: [[35.2, 13.9, 'down'], [37, 13.9, 'down'], [38.8, 13.9, 'down'], [37, 16.4, 'up']],
  staff: [
    { id: 'staff1', x: 3.6, y: 14.5, face: 'down', sit: 1, work: 'type' }, { id: 'staff2', x: 5.6, y: 17.5, face: 'up', sit: 1, work: 'type' }, { id: 'staff3', x: 19.6, y: 14.5, face: 'down', sit: 1, work: 'type' }, { id: 'staff4', x: 17.6, y: 17.5, face: 'up', sit: 1, work: 'type' },
    { id: 'staff5', x: 5.5, y: 8.8, face: 'up', walk: [[5.5, 8.5, 'up', 5200], [7.6, 8.4, 'up', 400], [7.6, 6.8, 'left', 2600], [9.4, 8.6, 'right', 3000], [6.4, 12.8, 'down', 1200], [9.4, 19, 'down', 3800]] },
    { id: 'staff6', x: 29.6, y: 6, face: 'left', walk: [[29.2, 6, 'left', 4600], [29.4, 9.2, 'right', 2400], [27.6, 12.8, 'down', 1000], [24.4, 19.4, 'down', 3400]] },
    { id: 'staff7', x: 35, y: 20.7, face: 'down' },
  ],
  extras: [
    [7.6, 14.5, 'down', 'type', 'catalog specialist'], [9.6, 17.5, 'up', 'sittalk', 'catalog specialist'], [15.6, 14.5, 'down', 'type', 'seller relations'], [21.6, 17.5, 'up', 'type', 'catalog specialist'],
    [11.2, 6.5, 'up', 'type', 'photo editor'], [20.3, 21.2, 'up', 'write', 'gardener', { outfit: 'apron', top: 'forest' }], [27.4, 19.9, 'up', 'write', 'packer', { outfit: 'apron', top: 'coral' }],
    { x: 2.55, y: 19.9, z: 20.1, face: 'down', do: 'sit', role: 'copy writer' }, { x: 7.55, y: 19.9, z: 20.1, face: 'down', do: 'eat', role: 'catalog specialist' },
    [39.1, 22.7, 'right', 'eat', 'seller relations'], [42.3, 22.7, 'left', 'eat', 'catalog specialist'], { x: 15, y: 11.5, z: 11.6, face: 'down', do: 'sit', role: 'visitor' },
  ],
};
