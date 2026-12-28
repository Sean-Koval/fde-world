// Number 4, the Hill: your own place in Harbor Park. On the walls and shelves is what you've earned: the medals (core/medals.js)
// on their hooks, a keepsake from each shop you've helped (core/visits.js), and your clothes in the wardrobe.
import { bus } from '../bus.js';
import { world } from '../world/state.js';
import { sfx } from '../audio/audio.js';
import { medals } from '../core/medals.js';
import { keepsakes } from '../core/visits.js';
import './room-furniture.js';
import { houseRoom, look } from './room-house.js';

const PLAN = {
  id: 'home_b', outside: { wall: 'brick', ground: 'ash' }, doors: 'oak',
  map: [
    '########################',
    '########################',
    '#llllllllllllll#bbbbbbb#',
    '#llllllllllllll#bbbbbbb#',
    '#llllllllllllll#bbbbbbb#',
    '#llllllllllllll#bbbbbbb#',
    '#llllllllllllll#bbbbbbb#',
    '#lllllllllllllllbbbbbbb#',
    '#lllllllllllllllbbbbbbb#',
    '#llllllllllllll#bbbbbbb#',
    '#llllllllllllll#########',
    '#llllllllllllll#',
    '###lll##########',
  ],
  rooms: { l: { name: 'Your place', floor: 'oak', wall: 'plaster' }, b: { name: 'Bedroom', floor: 'carpet_plum', wall: 'navy' } },
  walls: [
    ['window', 4.2, 0, { m: 'white', seed: 3 }], ['home_medals', 5.8, 0, { id: 'medals' }], ['cover_hearth', 11.7, 0, {}],
  ],
  items: [
    ['home_kitchen', 1.2, 4.6], ['fridge', 5.3, 4.5], ['table_round', 2.4, 8, { m: 'honey', on: 'coffee' }], ['chair', 1.3, 8.4, { dir: 'right', m: 'teal' }], ['chair', 4.6, 8.4, { dir: 'left', m: 'teal' }],
    ['rug', 9.4, 3.4, { w: 5.4, h: 3.6, m: 'teal', kind: 'medallion' }], ['armchair', 8, 4, { m: 'coral' }], ['home_cat', 11.6, 3.9, { id: 'cat' }], ['sofa', 10, 6.4, { m: 'green' }], ['lamp_floor', 14, 5],
    ['desk_up', 10.8, 9.4, { m: 'honey', plant: 1, art: 'map', id: 'desk' }], ['chair', 11.9, 10.6, { dir: 'up', m: 'navy' }], ['bookshelf', 7.2, 9.4, { m: 'honey', seed: 9 }], ['plant_tall', 14, 10.4, { m: 'gold' }], ['mat', 3.5, 11.1, { m: 'char' }], ['coat_rack', 1.1, 10.6], ['plant', 6.2, 10.9, { m: 'white' }],
    ['home_wardrobe', 20.8, 2.3, { id: 'wardrobe' }], ['lamp_floor', 18.7, 4.6], ['home_bed', 19.6, 5.6, { id: 'bed' }], ['shelf_low', 16.2, 8.9, { m: 'honey', seed: 4 }], ['rug', 16.6, 5, { w: 2.6, h: 2.4, m: 'gold', kind: 'round' }],
  ],
  staff: [],
};
// What hangs on the wall today: the plan with your medals and keepsakes in it. The picture's name says which.
const dress = () => {
  const m = medals().map(q => ({ id: q.id, craft: q.craft, lv: q.lv, got: !!q.got })), k = keepsakes().map(q => ({ id: q.id, name: q.name, from: q.from, got: q.got, gold: q.gold }));
  PLAN.look = m.map(q => (q.got ? q.lv || 1 : 0)).join('') + k.map(q => q.got + q.gold).join('');
  PLAN.walls = PLAN.walls.filter(w => w[0] !== 'home_keeps').map(w => (w[0] === 'home_medals' ? [w[0], w[1], w[2], { ...w[3], medals: m }] : w)); PLAN.walls.push(['home_keeps', 16.3, 0, { keeps: k, id: 'keeps' }]);
  return { m, k };
};

const E = v => (world.touch ? `TAP TO ${v}` : `E TO ${v}`);
const evening = () => (world.darkness || 0) > 0.4;
const THINGS = {
  cat: { title: 'The cat', status: 'Was here before you.', sound: 'blip', lines: ['It opens one eye, decides about you, and closes it again.', 'You scratch it behind the ear. It allows four seconds. Then it doesn\'t.', 'It has the best spot in the house, and it never had to ask for it.'] },
  bed: { title: 'Your bed', status: 'Made, more or less.', sound: 'blip', lines: () => (evening() ? ['You lie down for a minute. Tomorrow\'s first question can wait until tomorrow.', 'What did somebody say today that you didn\'t expect? Start there in the morning.'] : ['Not yet. It\'s light out, and somebody is waiting for a good question.', 'You straighten the quilt. One square has never matched. You like that one.']) },
};
export const HOME = { home_b: () => { dress(); return houseRoom('home_b', PLAN, {
  outside: 'the Hill', setup: dress,
  spots: [{ kind: 'medals', at: 'medals' }, { kind: 'keeps', at: 'keeps' }, { kind: 'wardrobe', at: 'wardrobe' }, { kind: 'desk', at: 'desk' }, { kind: 'cat', at: 'cat' }, { kind: 'bed', at: 'bed' }],
  hint: () => 'Your place. Your medals hang on the wall, and what the shops give you goes on the shelf in the bedroom. The door is at the bottom.',
  info(z, s) {
    if (s.kind === 'medals') { const m = medals(), n = m.filter(q => q.got).length; return { title: 'Your medals', status: n ? `${n} of ${m.length} on their hooks.` : `${m.length} empty hooks. The first one is for a Strong hire.`, cls: 'ok', key: E('LOOK') }; }
    if (s.kind === 'keeps') { const k = keepsakes(), n = k.filter(q => q.got).length; return { title: 'Keepsakes', status: n ? `${n} of ${k.length} from the shops of Harbor Park.` : 'Room for four. Help someone in a shop nearby.', cls: 'ok', key: E('LOOK') }; }
    if (s.kind === 'wardrobe') return { title: 'Wardrobe', status: 'What you\'ve earned to wear.', cls: 'ok', key: E('OPEN') };
    if (s.kind === 'desk') return { title: 'Your desk', status: 'Where you stand, and what to work on next.', cls: 'ok', key: E('SIT DOWN') };
    return { title: THINGS[s.kind].title, status: THINGS[s.kind].status, cls: 'done', key: E(s.kind === 'cat' ? 'PET' : 'LOOK') };
  },
  interact(z, s) {
    if (s.kind === 'medals' || s.kind === 'wardrobe') { sfx(s.kind === 'wardrobe' ? 'door' : 'click'); z.stopMoving(); bus.emit('hud:career', { tab: 'wardrobe', show: s.kind === 'medals' ? 'medals' : 'top' }); return; }
    if (s.kind === 'desk') { sfx('paper'); z.stopMoving(); bus.emit('hud:career', { tab: 'overview' }); return; }
    if (s.kind === 'keeps') { const k = keepsakes(), got = k.filter(q => q.got), left = k.filter(q => !q.got); look(z, s, { title: 'The shelf', lines: [[got.length ? `From the shops: ${got.map(q => q.name).join(', ')}.` : 'Nothing here yet.', left.length ? `There\'s room for something from ${left[0].from}.` : 'It\'s full. It looks like somebody lives here.'].join(' ')] }); return; }
    look(z, s, THINGS[s.kind]);
  },
}); } };
