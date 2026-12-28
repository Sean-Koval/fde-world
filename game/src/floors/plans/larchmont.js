// Larchmont Community Credit Union: a bright lobby with a teller line, the online applications team behind it, a
// compliance office with a vault at its back, and the members' corner by the window.
export default {
  id: 'fs-onboard-01',
  outside: { wall: 'brick', ground: 'ash' },
  map: [
    '########################################',
    '########################################',
    '#aaaaaaaaaaaaaaaa#pppppppppp#cccccccccc#',
    '#aaaaaaaaaaaaaaaa#pppppppppp#cccccccccc#',
    '#aaaaaaaaaaaaaaaa#pppppppppp#cccccccccc#',
    '#aaaaaaaaaaaaaaaa#pppppppppp#cccccccccc#',
    '#aaaaaaaaaaaaaaaa#pppppppppp#cccccccccc#',
    '#aaaaaaaaaaaaaaaa#pppppppppp#cccccccccc#',
    '#aaaaaaaaaaaaaaaa#pppppppppp#cccccccccc#',
    '######aa######aa####pp###########cc#####',
    '######aa######aa####pp###########cc#####',
    '#kkkkkkk#llllllllllllllllllllllllllllll#',
    '#kkkkkkk#llllllllllllllllllllllllllllll#',
    '#kkkkkkk#llllllllllllllllllllllllllllll#',
    '#kkkkkkklllllllllllllllllllllllllllllll#',
    '#kkkkkkklllllllllllllllllllllllllllllll#',
    '#kkkkkkklllllllllllllllllllllllllllllll#',
    '#kkkkkkk#llllllllllllllllllllllllllllll#',
    '#kkkkkkk#llllllllllllllllllllllllllllll#',
    '#kkkkkkk#llllllllllllllllllllllllllllll#',
    '#kkkkkkk#llllllllllllllllllllllllllllll#',
    '###################ll###################',
  ],
  rooms: { a: { name: 'Applications team', floor: 'carpet_teal', wall: 'office' }, p: { name: 'Project room', floor: 'ash', wall: 'library' }, c: { name: 'Compliance office', floor: 'carpet_green', wall: 'bank' }, l: { name: 'Lobby', floor: 'oak', wall: 'bank' }, k: { name: 'Staff kitchen', floor: 'tile_check', wall: 'clinic' } },
  walls: [
    ['window_wide', 1.5, 0], ['tv', 5, 0, { id: 'queue', title: 'ONLINE QUEUE' }], ['window_wide', 9, 0, { seed: 4 }], ['clock', 12.3, 0], ['corkboard', 13.4, 0, { id: 'comments' }],
    ['board', 18.6, 0, { id: 'hours', seed: 1 }], ['window', 22.6, 0, { seed: 7 }], ['picture', 25.4, 0, { seed: 4 }],
    ['vault', 32.5, 0], ['window', 34.7, 0, { drape: 'green' }], ['cert', 36.3, 0, { m: 'walnut' }], ['cert', 36.95, 0, { m: 'walnut' }],
    ['calendar', 3.4, 9], ['notice', 4.6, 9, { m: 'blue' }],
    ['sign_big', 9.6, 9, { text: 'LARCHMONT', m: 'green' }], ['chalk', 16.15, 9, { lines: ['TODAY', 'SAVINGS 4.1', 'AUTO 6.2'] }], ['crest', 18.95, 9, {}], ['money_members', 27.45, 9], ['sign', 31.15, 9, { text: 'COMPLIANCE', m: 'green' }], ['money_deposit', 35.2, 9],
  ],
  items: [
    // the applications team: read, check, answer, and a welcome pack at the end of it
    ['desk_up', 2, 3, { dual: 1, m: 'honey', seed: 1 }], ['desk_up', 6, 3, { dual: 1, m: 'honey', seed: 2, art: 'doc' }], ['desk_up', 10, 3, { dual: 1, m: 'honey', seed: 3 }], ['chair', 3, 4, { m: 'blue' }], ['chair', 7, 4, { m: 'blue' }], ['chair', 11, 4, { m: 'blue' }],
    ['money_folders', 1.2, 6.5, { seed: 2 }], ['money_idcheck', 3.9, 6.6], ['money_welcome', 8.6, 6.7], ['money_folders', 11.9, 6.5, { seed: 5 }],
    ['table', 14.4, 2.6, { id: 'returns', on: 'print', m: 'honey' }], ['printer', 15, 5.3, { id: 'report' }], ['plant', 16, 7.8, { seed: 4 }],
    ['rug', 19, 3.4, { w: 8, h: 4, m: 'navy' }], ['table_long', 20, 4, { on: 'files' }], ['whiteboard', 24.4, 2.2, { seed: 3, id: 'desk' }], ['plant_tall', 26.8, 7.6], ['shelf_low', 18.2, 2, { on: 'plant' }], ['lamp_floor', 18, 7.7],
    // compliance, under the vault
    ['rug', 30.6, 4, { w: 6, h: 3.4, m: 'green' }], ['desk', 32, 4.6, { m: 'walnut', lamp: 1 }], ['chair', 33, 3.6, { dir: 'down', m: 'green' }], ['bookshelf', 29.2, 2, { id: 'binder', m: 'walnut' }], ['files', 37.8, 2], ['safe', 37.8, 7.6], ['armchair', 29.2, 7, { m: 'green' }], ['lamp_floor', 31.2, 7.2], ['table', 35.4, 7.4, { on: 'print', m: 'walnut' }],
    ['fridge', 1, 11], ['counter', 2.05, 11], ['table_round', 2.4, 14.4, { on: 'coffee' }], ['stool', 1.4, 15.3], ['stool', 4.4, 15.3], ['table_round', 4.2, 18, { on: 'coffee', seed: 5 }], ['stool', 3.2, 18.9, { m: 'teal' }], ['stool', 6.2, 18.9, { m: 'teal' }], ['bin', 6.8, 12.2], ['cooler', 1, 17.2], ['coat_rack', 6.8, 17.3], ['rug', 1.9, 13.9, { w: 3.6, h: 2.9, m: 'teal', kind: 'round' }], ['plant', 1, 19.8, { seed: 2 }],
    // the lobby: a stone path from the door to the tellers and across to the loan desks
    ['money_inlay', 18.2, 11.1, { w: 3.6, h: 9.9 }], ['money_inlay', 21.8, 13.1, { w: 9, h: 1.9, seed: 3 }],
    // the teller line and its queue
    ['teller', 9.6, 12], ['rug', 9.4, 14.4, { w: 8.6, h: 3.9, m: 'green' }], ['rope', 11.2, 15.3], ['rope', 14.2, 15.3], ['rope', 9.7, 17.2], ['rope', 12.7, 17.2], ['mat', 19, 19, {}],
    ['bench', 9.2, 19.3], ['plant', 12.4, 19.6], ['money_writing', 14, 19.4, { m: 'green' }],
    // do it yourself, along the wall
    ['money_selfserve', 22.3, 11], ['kiosk', 28.8, 13, { id: 'kiosk' }],
    // young savers
    ['kids_rug', 24.3, 16.4], ['kids_table', 25.5, 17.2], ['money_savers', 25, 15.4], ['money_pig', 22.3, 16.2], ['bench', 23.9, 19.8, { m: 'coral' }], ['planter', 27, 19.9],
    // Renee's desk, and two loan desks with a partition between them
    ['rug', 30.8, 12.7, { w: 5.4, h: 2.4, m: 'red' }], ['desk', 32, 13.4, { m: 'oak', plant: 1, lamp: 1, seed: 1 }], ['chair', 33, 12.4, { dir: 'down', m: 'coral' }], ['lamp_floor', 37.2, 13.4],
    ['desk', 29.4, 17.3, { m: 'honey', seed: 2 }], ['chair', 30.4, 16.3, { dir: 'down', m: 'green' }], ['chair', 29.8, 18.6, { m: 'coral' }], ['chair', 31, 18.6, { m: 'coral' }], ['money_partition', 32.6, 16.6], ['desk', 34, 17.3, { m: 'honey', seed: 3, plant: 1 }], ['chair', 35, 16.3, { dir: 'down', m: 'green' }], ['chair', 35, 18.6, { m: 'coral' }], ['money_partition', 37.2, 16.6], ['plant_tall', 37.8, 19.7],
  ],
  // where everyone is, in tiles (feet). sit: at the chair there.
  people: { renee: { x: 33.5, y: 13.2, face: 'down' }, tom: { x: 33.5, y: 4.4, face: 'down' } },
  exec: { x: 25.4, y: 7.6, face: 'left' }, teammate: { x: 18.8, y: 7.4, face: 'right' }, desk: { x: 22.5, y: 7.4, face: 'up' },
  meet: [[20.6, 4.1, 'down'], [23.4, 4.1, 'down'], [26.4, 5.6, 'left'], [19, 5.8, 'right']],
  staff: [
    { id: 'maya', x: 7.5, y: 4.9, face: 'up', sit: 1, work: 'type' },
    { id: 'joel', x: 3.5, y: 4.9, face: 'up', sit: 1, work: 'type' },
    { id: 'priya', x: 11.5, y: 5.6, face: 'down', walk: [[11.5, 5.4, 'up', 5200], [14.3, 4.6, 'up', 3400], [14.2, 8, 'left', 1600], [6.6, 14, 'up', 4600], [7.6, 8, 'right', 900]] },
    { id: 'teller1', x: 11.8, y: 12, face: 'down', work: 'type' }, { id: 'teller2', x: 14.4, y: 12, face: 'down', work: 'type' },
    { id: 'guard', x: 21.8, y: 18.6, face: 'left', walk: [[21.8, 18.4, 'left', 7000], [28.4, 15.9, 'down', 4200], [21.8, 14.6, 'left', 5200]] },
    { id: 'member1', x: 14.6, y: 14.6, face: 'up' }, { id: 'member2', x: 9.8, y: 20.1, face: 'down', sit: 1 },
  ],
  extras: [
    // applications: papers under the camera, packs being filled, someone at the folders
    [5.4, 6.3, 'down', 'read', 'reviewer'], [10.4, 6.4, 'down', 'write', 'clerk'], [36.4, 6.9, 'down', 'read', 'auditor'],
    // the line, and people at the machines
    [10.6, 14.7, 'up', 'talk', ''], [10.4, 17.4, 'up', 'listen', ''], [11.9, 17.6, 'left', 'phone', ''], [13.2, 17.6, 'left', 'think', ''], [14.6, 17.6, 'left', 'read', ''], { x: 16.9, y: 12, face: 'down', do: 'write', role: 'teller', z: 12 },
    [23.3, 12.9, 'up', 'write', ''], [25, 12.9, 'up', 'read', ''], { x: 14.7, y: 19.4, face: 'down', do: 'write', role: '', z: 19.5 },
    // loans and young savers
    [30.9, 17.1, 'down', 'type', 'manager'], [30.3, 19.5, 'up', 'sittalk', ''], [31.5, 19.5, 'up', 'sit', ''], [35.5, 17.1, 'down', 'sittalk', 'manager'], [24.9, 18.2, 'up', 'clap', '', { tall: 0.86, build: 'slim', outfit: 'hoodie', top: 'mustard' }], [24.7, 20.6, 'down', 'sit', ''],
    // lunch
    [1.9, 16.2, 'right', 'eat', 'teller'], [4.9, 16.2, 'left', 'sittalk', 'reviewer'], [3.7, 19.8, 'right', 'eat', 'clerk'],
  ],
};
