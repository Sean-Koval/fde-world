// The four shops of Harbor Park you can walk into: The Point Cafe, The Hill Bakery, Second Edition and Pond Street Flowers.
// Plans as in docs/FLOORS.md; the shell is room-house.js, the furniture made for them room-furniture.js, and the problems
// their people bring you core/visits.js.
import './room-furniture.js';
import { shopRoom } from './room-house.js';

/* ------------------------------------------------------------------ The Point Cafe: a counter, a corner by the window, the sea */
const CAFE = {
  id: 'shop_cafe', outside: { wall: 'teal', pat: 'plain', ground: 'steel' }, doors: 'oak',
  map: [
    '######################',
    '######################',
    '#cccccccccccccccccccc#',
    '#cccccccccccccccccccc#',
    '#cccccccccccccccccccc#',
    '#cccccccccccccccccccc#',
    '#cccccccccccccccccccc#',
    '#cccccccccccccccccccc#',
    '#cccccccccccccccccccc#',
    '#cccccccccccccccccccc#',
    '#cccccccccccccccccccc#',
    '#cccccccccccccccccccc#',
    '##############ccc#####',
  ],
  rooms: { c: { name: 'The Point Cafe', floor: 'tile_check', wall: 'teal' } },
  walls: [
    ['shelf', 1.6, 0, { seed: 4, half: 1 }], ['shelf', 3.7, 0, { seed: 9, half: 1 }], ['shop_board', 6.2, 0, { head: 'THE POINT', lines: [['COFFEE', '2'], ['SAME AGAIN', '2'], ['SOUP', 'ASK'], ['TOAST', '3']], id: 'menu' }],
    ['window_wide', 9.8, 0, { m: 'white', seed: 2 }], ['window_wide', 12.4, 0, { m: 'white', seed: 5 }], ['window_wide', 15, 0, { m: 'white', seed: 8 }], ['clock', 17.4, 0],
  ],
  items: [
    ['health_cafe', 1.2, 4.2, { m: 'coral' }], ['fridge', 1.1, 2.4], ['stool', 2.1, 5.8, { m: 'gold' }], ['stool', 3.5, 5.8, { m: 'gold' }],
    ['bench', 9.8, 2.2, { m: 'teal' }], ['bench', 14.4, 2.2, { m: 'teal' }], ['table_round', 10.4, 3.2, { m: 'honey', on: 'coffee' }], ['table_round', 15, 3.2, { m: 'honey', on: 'plant' }],
    ['table_round', 5.2, 8.4, { m: 'white', on: 'coffee', seed: 4 }], ['chair', 4.1, 8.8, { dir: 'right', m: 'coral' }], ['chair', 7.4, 8.8, { dir: 'left', m: 'coral' }],
    ['table_round', 10.4, 7.6, { m: 'honey', seed: 6, id: 'wobbly' }], ['chair', 9.3, 8, { dir: 'right', m: 'teal' }], ['chair', 12.6, 8, { dir: 'left', m: 'teal' }],
    ['rug', 16.2, 6.6, { w: 4.2, h: 3, m: 'gold', kind: 'round' }], ['armchair', 17, 5.9, { m: 'coral' }], ['coffee_table', 17, 7.8, { m: 'walnut' }], ['lamp_floor', 19.6, 5.8], ['bookshelf', 18, 2.1, { m: 'honey', seed: 3 }],
    ['plant_tall', 1.1, 10.6, { m: 'white' }], ['planter', 2.6, 11, { m: 'walnut' }], ['coat_rack', 19.8, 10.6], ['mat', 14.5, 11.1, { m: 'char' }], ['plant_tall', 12.2, 10.6, { m: 'gold' }],
  ],
  host: { x: 5.35, y: 4.2, face: 'down' },
  staff: [
    { id: 'cafe-tove', name: 'Tove', role: 'Regular', x: 7.9, y: 9.6, face: 'left', sit: 1, lines: ['I\'ve had the same table for nine years. It has had three tablecloths.', 'Wim remembers what I drink. On Tuesdays I drink whatever I\'m given.'] },
    { id: 'cafe-abel', name: 'Abel', role: 'Tram driver, on a break', x: 13.1, y: 8.8, face: 'left', sit: 1, lines: ['Everybody folds a napkin under this table. Nobody has ever looked at the floor.', 'Six minutes a lap, eleven stops\' worth of doors. It\'s always the doors.'] },
    { id: 'cafe-ines', name: 'Noa', role: 'Sketching the turbine', x: 17.9, y: 6.9, face: 'down', sit: 1, lines: ['I draw it every day. It\'s never the same turbine.'] },
  ],
};

/* ------------------------------------------------------------------ The Hill Bakery: the shop in front, the bakehouse beside it */
const BAKERY = {
  id: 'shop_bakery', outside: { wall: 'cream', pat: 'plain', ground: 'ash' }, doors: 'oak',
  map: [
    '#######################',
    '#######################',
    '#sssssssssss#bbbbbbbbb#',
    '#sssssssssss#bbbbbbbbb#',
    '#sssssssssss#bbbbbbbbb#',
    '#sssssssssssbbbbbbbbbb#',
    '#sssssssssssbbbbbbbbbb#',
    '#sssssssssss#bbbbbbbbb#',
    '#sssssssssss#bbbbbbbbb#',
    '#sssssssssss#bbbbbbbbb#',
    '#sssssssssss###########',
    '#sssssssssss#',
    '####sss######',
  ],
  rooms: { s: { name: 'The Hill Bakery', floor: 'tile_terracotta', wall: 'plaster' }, b: { name: 'Bakehouse', floor: 'flagstone', wall: 'whitebrick' } },
  walls: [
    ['window_wide', 4.6, 0, { m: 'oak', seed: 3 }], ['shop_board', 7.3, 0, { head: 'TODAY', lines: [['RYE', '4'], ['BUNS', '1'], ['PRETZEL', '2'], ['THE END', 'FREE']], id: 'prices' }], ['clock', 10.7, 0],
    ['tools', 13.6, 0], ['window', 19.4, 0, { m: 'oak', seed: 9 }],
  ],
  items: [
    ['hill_racks', 1.1, 2.1, { seed: 0, id: 'racks' }], ['hill_counter', 3, 4.7], ['bench', 1.3, 8.7, { m: 'red' }], ['table_round', 7.6, 7.8, { m: 'honey', on: 'coffee', seed: 5 }], ['stool', 6.8, 8.4, { m: 'red' }], ['stool', 9.6, 8.4, { m: 'red' }],
    ['plant', 1.1, 10.8, { m: 'red' }], ['plant_tall', 10.8, 10.6, { m: 'white' }], ['mat', 4.5, 11.1, { m: 'char' }],
    ['hill_oven', 14.8, 2.2, { id: 'oven' }], ['hill_table', 14.2, 5.6], ['hill_flour', 19.8, 2.8], ['hill_racks', 18.8, 6.6, { seed: 7 }], ['hill_flour', 13.4, 8.6], ['bin', 17.4, 8.7],
  ],
  host: { x: 5.6, y: 4.6, face: 'down' },
  staff: [
    { id: 'hill-pim', name: 'Pim', role: 'Apprentice', x: 15.7, y: 5.7, face: 'down', work: 1, lines: ['One loaf a day comes out odd. Odile cuts that one open first.', 'I weigh everything now. I used to be sure instead.'] },
    { id: 'hill-greta', name: 'Greta', role: 'Next in line', x: 8.3, y: 7.1, face: 'left', lines: ['I came for the rye. I always leave with a pretzel, and I couldn\'t tell you why.'] },
  ],
};

/* ------------------------------------------------------------------ Second Edition: books to the ceiling, a reading corner */
const BOOKS = {
  id: 'shop_books', outside: { wall: 'green', pat: 'plain', ground: 'ash' }, doors: 'walnut',
  map: [
    '######################',
    '######################',
    '#kkkkkkkkkkkkkkkkkkkk#',
    '#kkkkkkkkkkkkkkkkkkkk#',
    '#kkkkkkkkkkkkkkkkkkkk#',
    '#kkkkkkkkkkkkkkkkkkkk#',
    '#kkkkkkkkkkkkkkkkkkkk#',
    '#kkkkkkkkkkkkkkkkkkkk#',
    '#kkkkkkkkkkkkkkkkkkkk#',
    '#kkkkkkkkkkkkkkkkkkkk#',
    '#kkkkkkkkkkkkkkkkkkkk#',
    '#kkkkkkkkkkkkkkkkkkkk#',
    '#kkkkkkkkkkkkkkkkkkkk#',
    '########kkk###########',
  ],
  rooms: { k: { name: 'Second Edition', floor: 'herringdark', wall: 'law' } },
  walls: [['window_tall', 7.6, 0, { m: 'walnut', seed: 2 }], ['window_tall', 9.2, 0, { m: 'walnut', seed: 4 }], ['window_tall', 10.8, 0, { m: 'walnut', seed: 7 }], ['sconce', 12.6, 0], ['picture', 13.4, 0]],
  items: [
    ['bookshelf', 1.1, 2.1, { m: 'walnut', seed: 2 }], ['bookshelf', 4.2, 2.1, { m: 'walnut', seed: 5 }], ['law_ladder', 6.4, 2.6], ['bookshelf', 15, 2.1, { m: 'walnut', seed: 8 }], ['bookshelf', 18, 2.1, { m: 'walnut', seed: 11, id: 'unfinished' }],
    ['bookshelf', 1.1, 5.4, { m: 'oak', seed: 14 }], ['bookshelf', 4.1, 5.4, { m: 'oak', seed: 17 }], ['bookshelf', 1.1, 8.8, { m: 'oak', seed: 21 }], ['bookshelf', 4.1, 8.8, { m: 'oak', seed: 25 }],
    ['counter_high', 14.2, 5.6, { m: 'walnut' }], ['law_piles', 17.4, 5.5], ['law_piles', 13, 5.5],
    ['rug', 14.4, 8.4, { w: 5.6, h: 3.2, m: 'red', kind: 'medallion' }], ['cover_wingchair', 14.8, 8.6, { m: 'green' }], ['cover_wingchair', 17.8, 8.6, { m: 'coral' }], ['coffee_table', 16.2, 10.3, { m: 'walnut' }], ['lamp_floor', 20, 8.4],
    ['law_reading', 8.2, 4.6], ['cover_stacks', 8.6, 8.2, { id: 'stacks' }], ['goods_globe', 11.6, 2.4], ['mat', 8.5, 12.1, { m: 'green' }], ['plant_tall', 1.1, 11.8, { m: 'gold' }], ['plant_tall', 20, 11.8, { m: 'gold' }], ['bin', 12.6, 11.9],
  ],
  host: { x: 15.7, y: 5.6, face: 'down' },
  staff: [
    { id: 'books-lotte', name: 'Lotte', role: 'Reading the last page first', x: 18.8, y: 9.4, face: 'down', sit: 1, lines: ['I start at the end. If I like where it lands, I\'ll read how it got there.', 'Casimir says that\'s cheating. I say it\'s planning.'] },
    { id: 'books-remy', name: 'Remy', role: 'Looking for something', x: 6.2, y: 7.6, face: 'up', lines: ['I asked for a thin book. Casimir asked me what for. It turns out that I wanted a short train ride.'] },
  ],
};

/* ------------------------------------------------------------------ Pond Street Flowers: a cool stone room, a glasshouse at the side */
const FLOWERS = {
  id: 'shop_flowers', outside: { wall: 'white', pat: 'plain', ground: 'steel' }, doors: 'oak',
  map: [
    '#####################',
    '#####################',
    '#fffffffffffff#ggggg#',
    '#fffffffffffff#ggggg#',
    '#fffffffffffff#ggggg#',
    '#ffffffffffffffggggg#',
    '#ffffffffffffffggggg#',
    '#fffffffffffff#ggggg#',
    '#fffffffffffff#ggggg#',
    '#fffffffffffff#ggggg#',
    '#fffffffffffff#######',
    '#fffffffffffff#',
    '######fff######',
  ],
  rooms: { f: { name: 'Pond Street Flowers', floor: 'flagstone', wall: 'coral' }, g: { name: 'Glasshouse', floor: 'tile_mint', wall: 'clinic' } },
  walls: [['window_wide', 1.6, 0, { m: 'white', seed: 3 }], ['goods_vines', 4.3, 0], ['window_wide', 6.3, 0, { m: 'white', seed: 6 }], ['shop_board', 8.8, 0, { head: 'WHO IS IT FOR', lines: [['SORRY', '3'], ['THANK YOU', '3'], ['JUST BECAUSE', '2'], ['ME', '2']], id: 'board' }], ['window_wide', 15.4, 0, { m: 'white', seed: 9 }], ['window', 18.2, 0, { m: 'white', seed: 2 }]],
  items: [
    ['pond_stand', 1.1, 2.3, { seed: 1 }], ['pond_stand', 11.8, 2.3, { seed: 4 }], ['pond_buckets', 3.6, 2.6, { seed: 0 }], ['pond_buckets', 7.8, 2.6, { seed: 3 }],
    ['pond_bench', 4.8, 5.2], ['pond_buckets', 1.2, 8, { seed: 2, id: 'buckets' }], ['pond_buckets', 9.8, 8, { seed: 5 }], ['pond_stand', 1.1, 10.4, { seed: 2 }], ['pond_stand', 11.8, 10.4, { seed: 5 }], ['plant_tall', 12.2, 5.6, { m: 'coral' }], ['mat', 6.5, 11.1, { m: 'green' }],
    ['plant_tall', 15.2, 2.6, { m: 'white' }], ['plant_tall', 18.8, 2.6, { m: 'coral' }], ['health_bed', 16.2, 7.8], ['plant_tall', 15.2, 8.4, { m: 'gold' }], ['planter', 16.6, 4.2, { m: 'honey' }],
  ],
  host: { x: 7.3, y: 5.2, face: 'down' },
  staff: [{ id: 'pond-ossian', name: 'Ossian', role: 'Can\'t decide', x: 4, y: 7.6, face: 'up', lines: ['June asked who they\'re for and what happened. That was two hours ago. It\'s a long story.', 'I asked for something nice. Apparently that isn\'t a flower.'] }],
};

// Made the first time you go in (zone-rooms.js), so they cost the opening of the page nothing.
export const SHOPS = {
  shop_cafe: () => shopRoom('shop_cafe', CAFE, { hint: 'The Point Cafe. Wim, behind the counter, has something to ask you. Walk out the door at the bottom to leave.', spots: [{ kind: 'wobbly', at: 'wobbly' }, { kind: 'menu', at: 'menu' }],
    notes: { wobbly: { title: 'The wobbly table', status: 'Best seat in the house.', sound: 'blip', lines: ['You push down on it. It tips to the left. The table is fine. There\'s a dip in the floor.', 'Nine folded napkins under one leg. Nobody ever wrote down why.'] }, menu: { title: 'The board', status: 'What there is.', at: 'none', lines: ['Coffee, same again, toast. And soup: "Ask."', '"Same again" costs what you paid last time. It works because Wim remembers.'] } } }),
  shop_bakery: () => shopRoom('shop_bakery', BAKERY, { hint: 'The Hill Bakery. Odile, at the counter, has a question about numbers. Walk out the door at the bottom to leave.', spots: [{ kind: 'oven', at: 'oven' }, { kind: 'racks', at: 'racks' }],
    notes: { oven: { title: 'The oven', status: 'Lit since four this morning.', sound: 'blip', lines: ['Three loaves in the glow. The one in front goes in a minute early. That\'s the one they cut open.', 'A card on the bricks: "Ten a day too few is fine. Ten too many is not."'] }, racks: { title: 'Bread shelves', status: 'Each kind has its tag.', lines: ['The tags say when it was baked and how many were left yesterday. Most of them say 2.', 'One tag has a line through it: "Walnut. Nobody. Three weeks. Stop."'] } } }),
  shop_books: () => shopRoom('shop_books', BOOKS, { hint: 'Second Edition. Casimir, at the desk, has a job that needs cutting up. Walk out the door at the bottom to leave.', spots: [{ kind: 'unfinished', at: 'unfinished' }, { kind: 'stacks', at: 'stacks' }],
    notes: { unfinished: { title: 'Books people meant to finish', status: 'The biggest section.', lines: ['Every bookmark is still in. Most of them stop at page 40.', 'You pull one out. A note falls from page 212: "It gets better here. Too late, though."'] }, stacks: { title: 'Not sorted yet', status: 'They came in this morning.', lines: ['Three heaps: "easy", "ask someone", and "not today".', 'The "not today" heap is the tallest, and it\'s the reason that the other two are small.'] } } }),
  shop_flowers: () => shopRoom('shop_flowers', FLOWERS, { hint: 'Pond Street Flowers. June, at the bench, could use some help with a customer. Walk out the door at the bottom to leave.', spots: [{ kind: 'buckets', at: 'buckets' }, { kind: 'board', at: 'board' }],
    notes: { buckets: { title: 'This morning\'s buckets', status: 'Whatever came in.', sound: 'blip', lines: ['Cut at five, here by seven. The tag says which ones to sell first.', 'The yellow ones face the door. June tried them everywhere else first.'] }, board: { title: 'The board', status: 'Who is it for?', at: 'none', lines: ['There are no flower names on it, only reasons. "Sorry" costs the same as "thank you".'] } } }),
};
