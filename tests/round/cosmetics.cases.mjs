// Badge rewards (no DOM): the ladder, unlock checks, what is worn, and new-unlock toasts. Run by cosmetics.test.mjs.
import './ls-mock.mjs';
import { RARITY, SLOTS, ITEMS, EMOTES, itemById, check, catalog, worn, equip, unequip, setWorn, reloadWardrobe, wornKey,
  freshUnlocks, unlockToast, rewardsForBadge, nextGoals, progressFacts, _forceAll, onWardrobe } from '../../game/src/core/cosmetics.js';
import { BADGES } from '../../game/src/core/career.js';
import { store } from '../../game/src/core/storage.js';

export async function run(assert) {
  let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
  // ladder shape
  ok(new Set(ITEMS.map(i => i.id)).size === ITEMS.length, 'item ids are unique');
  for (const i of ITEMS) {
    ok(RARITY[i.rarity], `${i.id} has a rarity`);
    ok(i.slot === 'emote' || SLOTS.includes(i.slot), `${i.id} has a known slot`);
    ok(i.label && i.desc, `${i.id} has a label and a description`);
    if (i.req && i.req.t === 'badge') ok(BADGES.some(b => b.id === i.req.id), `${i.id} names a real badge`);
  }
  for (const r of Object.keys(RARITY)) ok(ITEMS.some(i => i.rarity === r), `there is at least one ${r} reward`);
  ok(ITEMS.filter(i => !i.req).length === 1 && !itemById('wave').req, 'only the wave is free');
  ok(EMOTES.length >= 5 && EMOTES.length <= 9, 'emotes fit on the number keys');
  // the user's asks are on the ladder
  for (const id of ['chicken', 'wizard', 'glow', 'cape', 'skateboard']) ok(itemById(id), `${id} is a reward`);
  // harder for cooler: legendary rewards need more than common ones
  const fresh = { got: [], total: BADGES.length, spire: 0, spireTop: 12, yard: 0, yardAll: 9, strongTier: 0 };
  const one = { ...fresh, got: ['first'] };
  ok(check(itemById('beanie').req, one).ok, 'the first badge unlocks the beanie');
  ok(!check(itemById('cape').req, one).ok, 'the cape needs more than a first round');
  for (const i of ITEMS.filter(x => x.rarity === 'legendary')) ok(!check(i.req, { ...fresh, got: BADGES.slice(0, 6).map(b => b.id), spire: 6, yard: 4, strongTier: 3 }).ok, `${i.id} stays locked half way`);
  const all = { got: BADGES.map(b => b.id), total: BADGES.length, spire: 12, spireTop: 12, yard: 9, yardAll: 9, strongTier: 5 };
  ok(catalog(all).every(i => i.ok), 'everything unlocks once you have done everything');
  // requirement sentences and progress
  const c = check(itemById('rainbow').req, { ...fresh, got: ['first', 'hire', 'strong'] });
  ok(!c.ok && c.have === 3 && c.need === 10 && /10 badges/.test(c.how), 'badge counts show progress');
  ok(/top floor/.test(check(itemById('crown').req, fresh).how), 'the crown says to clear the top floor');
  ok(check(itemById('hoverboard').req, { ...fresh, yard: 9 }).ok && !check(itemById('hoverboard').req, { ...fresh, yard: 8 }).ok, 'the hoverboard needs every Yard system');
  ok(check(itemById('backflip').req, { ...fresh, strongTier: 4 }).ok && !check(itemById('backflip').req, { ...fresh, strongTier: 3 }).ok, 'the backflip needs a Strong hire at tier 4');
  ok(rewardsForBadge('strong').some(i => i.id === 'cape'), 'the Strong hire badge lists the cape');
  const goals = nextGoals(3, one);
  ok(goals.length === 3 && goals.every(g => !g.ok), 'next goals are three locked rewards');
  // wearing: only unlocked things, one per slot, saved
  store.del('wardrobe'); reloadWardrobe();
  ok(!equip('cape').ok, 'a locked cape cannot be worn');
  ok(!equip('wave').ok, 'emotes are not worn');
  let calls = 0; const off = onWardrobe(() => calls++);
  _forceAll(true);
  ok(equip('cape').ok && equip('crown').ok && equip('skateboard').ok && equip('glow').ok, 'unlocked rewards can be worn');
  ok(equip('cap').ok && worn().hat === 'cap', 'a new hat replaces the old one');
  ok(calls >= 5, 'changes are announced');
  ok(wornKey() === '.cap..cape.skateboard', `the sprite key lists sprite slots only (${wornKey()})`);
  ok(store.get('wardrobe', {}).worn.back === 'cape', 'what you wear is saved');
  reloadWardrobe();
  ok(worn().ride === 'skateboard', 'and comes back after a reload');
  unequip('ride');
  ok(!worn().ride, 'taking a ride off');
  setWorn({ hat: 'cape', bogus: 'x', face: 'shades' });
  ok(!worn().hat && worn().face === 'shades', 'a bad save is cleaned');
  _forceAll(false);
  ok(!worn().face || progressFacts().got.includes('clean3'), 'a reward you no longer have is not shown');
  ok(wornKey({}) === '', 'nothing worn means the plain sprite');
  off();
  // new unlocks: the first check sums up what you already have, later checks name each one
  store.del('wardrobe'); reloadWardrobe();
  const r1 = freshUnlocks(all);
  ok(r1.first && r1.items.length === ITEMS.length - 1, 'the first check finds everything already earned');
  ok(/unlocked 2\d rewards/.test(unlockToast(r1)), `the first toast is one count (${unlockToast(r1)})`);
  ok(freshUnlocks(all).items.length === 0, 'nothing is announced twice');
  store.del('wardrobe');
  freshUnlocks(fresh);
  const r2 = freshUnlocks(one);
  ok(!r2.first && r2.items.some(i => i.id === 'beanie') && /Unlocked/.test(unlockToast(r2)), 'a new badge announces its rewards');
  ok(unlockToast({ items: [], first: false }) === '', 'no toast when nothing is new');
  return n;
}
