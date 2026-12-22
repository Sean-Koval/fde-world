// Badge rewards (no DOM): the ladder, unlock checks, what is worn, and new-unlock toasts. Run by cosmetics.test.mjs.
import './ls-mock.mjs';
import { RARITY, SLOTS, ITEMS, EMOTES, itemById, check, catalog, worn, equip, unequip, setWorn, reloadWardrobe, wornKey,
  freshUnlocks, unlockToast, rewardsForBadge, nextGoals, progressFacts, _forceAll, onWardrobe } from '../../game/src/core/cosmetics.js';
import { BADGES } from '../../game/src/core/career.js';
import { MEDALS, medals, medalIds, pinned, togglePin, freshMedals, medalToast, noteRound, noticeLine, companiesIn, DISTRICT_MEDALS, PIN_MAX, _forceMedals } from '../../game/src/core/medals.js';
import { MEDAL_ART } from '../../game/src/art/people/medal-art.js';
import { OUTFIT_LOOKS, wornSpec } from '../../game/src/art/cosmetics.js';
import { demeanor, rapport } from '../../game/src/core/demeanor.js';
import { PRO } from '../../game/src/core/progress.js';
import { exportSide, importSide, parseSide } from '../../game/src/core/sidesave.js';
import { store } from '../../game/src/core/storage.js';

export async function run(assert) {
  let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
  // ladder shape
  ok(new Set(ITEMS.map(i => i.id)).size === ITEMS.length, 'item ids are unique');
  for (const i of ITEMS) {
    ok(RARITY[i.rarity], `${i.id} has a rarity`);
    ok(i.slot === 'emote' || SLOTS.includes(i.slot), `${i.id} has a known slot`);
    ok(i.label && i.desc, `${i.id} has a label and a description`);
    if (i.req && i.req.t === 'medal') ok(MEDALS.some(m => m.id === i.req.id), `${i.id} names a real medal`);
    if (i.slot === 'top') ok(OUTFIT_LOOKS[i.id], `${i.id} has clothes to draw`);
    if (i.req && i.req.t === 'badge') ok(BADGES.some(b => b.id === i.req.id), `${i.id} names a real badge`);
  }
  for (const r of Object.keys(RARITY)) ok(ITEMS.some(i => i.rarity === r), `there is at least one ${r} reward`);
  ok(ITEMS.filter(i => !i.req).length === 1 && !itemById('wave').req, 'only the wave is free');
  ok(EMOTES.length >= 5 && EMOTES.length <= 9, 'emotes fit on the number keys');
  // the user's asks are on the ladder
  for (const id of ['chicken', 'wizard', 'glow', 'cape', 'skateboard']) ok(itemById(id), `${id} is a reward`);
  // harder for cooler: legendary rewards need more than common ones
  const fresh = { got: [], total: BADGES.length, spire: 0, spireTop: 12, yard: 0, yardAll: 9, strongTier: 0, medals: [] };
  const one = { ...fresh, got: ['first'] };
  ok(check(itemById('beanie').req, one).ok, 'the first badge unlocks the beanie');
  ok(!check(itemById('cape').req, one).ok, 'the cape needs more than a first round');
  for (const i of ITEMS.filter(x => x.rarity === 'legendary')) ok(!check(i.req, { ...fresh, got: BADGES.slice(0, 6).map(b => b.id), spire: 6, yard: 4, strongTier: 3 }).ok, `${i.id} stays locked half way`);
  const all = { got: BADGES.map(b => b.id), total: BADGES.length, spire: 12, spireTop: 12, yard: 9, yardAll: 9, strongTier: 5, medals: MEDALS.map(m => m.id) };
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
  ok(wornKey({ hat: 'cap', medals: ['clean', 'scope'] }) === '.cap_clean+scope', 'pinned medals are part of the sprite key');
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
  ok(/unlocked \d\d rewards/.test(unlockToast(r1)), `the first toast is one count (${unlockToast(r1)})`);
  ok(freshUnlocks(all).items.length === 0, 'nothing is announced twice');
  store.del('wardrobe');
  freshUnlocks(fresh);
  const r2 = freshUnlocks(one);
  ok(!r2.first && r2.items.some(i => i.id === 'beanie') && /Unlocked/.test(unlockToast(r2)), 'a new badge announces its rewards');
  ok(unlockToast({ items: [], first: false }) === '', 'no toast when nothing is new');
  // medals: every one has art, a rule, what it was for, and marks skill
  store.del('wardrobe'); reloadWardrobe(); _forceMedals(false);
  ok(new Set(MEDALS.map(m => m.id)).size === MEDALS.length && MEDALS.every(m => MEDAL_ART[m.id] && m.label && m.how && m.for), 'every medal has a picture, a rule and a story');
  const rd = (o) => ({ sid: 'hc-refill-01', name: 'Brightwater', tier: 2, date: '2026-12-01', verdict: 'Hire', avg: 3.3, af: 0, fin: {}, weak: {}, ...o });
  const got = (h, x) => medals(h, x || { held: {}, works: 0, spire: 0 }).filter(m => m.got).map(m => m.id);
  ok(got([]).length === 0, 'no rounds, no medals');
  ok(got(Array.from({ length: 40 }, () => rd({ avg: 2.5, verdict: 'No hire' }))).length === 0, 'forty weak rounds earn nothing: playing a lot is not a skill');
  ok(got([rd({ avg: 3.8 })]).includes('first_strong') && !got([rd({ avg: 3.8, af: 1 })]).includes('first_strong'), 'a strong hire counts, an auto-fail does not');
  ok(got([rd({ weak: { injection: 3.6 } })]).includes('injection') && !got([rd({ weak: { injection: 3 } })]).includes('injection'), 'injection needs a real control');
  ok(!got(Array.from({ length: 4 }, () => rd({}))).includes('clean') && got(Array.from({ length: 5 }, () => rd({}))).includes('clean'), 'a clean streak is five in a row');
  ok(!got([rd({}), rd({}), rd({ af: 1 }), rd({}), rd({}), rd({})]).includes('clean'), 'one auto-fail starts the streak again');
  ok(got(['a', 'b', 'c'].map(s => rd({ sid: s, weak: { constraint: 3.6 } }))).includes('curveball') && !got([1, 2, 3].map(() => rd({ weak: { constraint: 3.6 } }))).includes('curveball'), 'steady hands needs three companies, not one three times');
  const six = v => ({ discovery: v, problem: v, plan: v, design: v, evals: v, exec: v });
  ok(got([rd({ fin: six(3.5) })]).includes('allround') && !got([rd({ fin: { ...six(4), evals: 3 } })]).includes('allround'), 'an all-rounder has no weak part');
  ok(got([rd({ fin: { evals: 1.5 } }), rd({ sid: 'legal-nda-01', fin: { evals: 3.6 } })]).includes('comeback') && !got([rd({ fin: { evals: 1.5 } }), rd({ fin: { evals: 3.6 } })]).includes('comeback'), 'turning it round happens at a new company, not on a replay');
  ok(got([rd({ self: six(3), fin: six(3.4) })]).includes('selfaware') && !got([rd({ self: six(4), fin: six(3) })]).includes('selfaware'), 'clear eyes means grading yourself close to right');
  for (const d of DISTRICT_MEDALS) {
    const all = companiesIn(d); ok(all.length > 0, `${d.id} has companies`);
    const h = all.map(s => rd({ sid: s.id })); ok(got(h).includes(d.id) && (all.length === 1 || !got(h.slice(1)).includes(d.id)), `${d.id} needs every one of its ${all.length} companies`);
  }
  // a scope push held well is remembered; caving is not
  const sc = { id: 'hc-refill-01', cast: [{ id: 'x', name: 'Ann Lee' }], scope_push: { from: 'x', text: 'Can you also add the billing screens to the first version?', why_not_now: 'billing uses a separate system with its own approvals', trade_ok: true, why_re: null } };
  noteRound(sc, { push: { ans: 'Sure, we can add that now.' } }, '2026-12-02'); ok(!medalIds().includes('scope'), 'caving earns nothing');
  noteRound(sc, { push: { ans: "Not in this first version. Billing runs on a separate system with its own approvals, so adding it now would delay the pilot. Let's plan it for phase two, or tell me what you would give up to have it sooner. Your call." } }, '2026-12-02');
  ok(medalIds().includes('scope'), 'holding the line is remembered');
  // new medals are announced once, pinned while there is room, and travel with a save file
  const f1 = freshMedals(); ok(f1.items.some(m => m.id === 'scope') && /Held the line/.test(medalToast(f1)), 'a new medal is announced by name');
  ok(freshMedals().items.length === 0, 'and only once');
  ok(pinned().includes('scope'), 'it is pinned on by itself');
  ok(togglePin('scope').on === false && !pinned().includes('scope') && togglePin('scope').on === true, 'medals come off and go back on');
  ok(!togglePin('spire').ok, 'a medal you do not have cannot be worn');
  const side = JSON.parse(JSON.stringify(exportSide())); store.del('wardrobe'); reloadWardrobe(); ok(!pinned().length, 'a fresh browser has none');
  importSide(parseSide(side)); reloadWardrobe(); ok(pinned().includes('scope'), 'a save file brings them back');
  store.set('wardrobe', { worn: { hat: 'cap' }, seen: ['cap'] }); reloadWardrobe(); ok(pinned().length === 0 && Array.isArray(store.get('wardrobe', {}).seen), 'a save from before medals still loads');
  store.set('wardrobe', { medals: { log: { bogus: 1, clean: 'x' }, held: 'no', pins: ['cape', 4] } }); ok(pinned().length === 0 && medals().length === MEDALS.length, 'a broken save is cleaned');
  store.del('wardrobe'); _forceMedals(true); ok(pinned().length === PIN_MAX && !togglePin('d_civic').ok, `no more than ${PIN_MAX} at once`);
  ok(noticeLine({ chance: 0, worn: {} }) === null && typeof noticeLine({ chance: 1, worn: { hat: 'crown' } }) === 'string', 'people notice, now and then');
  _forceMedals(false); store.del('wardrobe'); reloadWardrobe();
  // what is worn becomes part of the person, and nothing of theirs is lost
  const sp = { hair: 'bob', skin: 3, acc: ['glasses', 'beard'] }, dr = wornSpec(sp, { top: 'tuxedo', hat: 'crown', medals: ['clean'] });
  ok(dr.outfit === 'suit' && dr.hair === 'bob' && dr.skin === 3 && dr.worn.hat === 'crown' && dr.worn.medals[0] === 'clean' && !sp.worn, 'an outfit changes the clothes, not the person');
  ok(wornSpec(sp, { avatar: 'wizard' }).acc.filter(a => a === 'beard').length === 1, 'the wizard has one beard');
  // a contact's face follows the conversation
  const L = (...k) => k.map(kind => ({ kind, q: 'x' }));
  ok(demeanor([]) === 'happy' && demeanor(L('pitch')) === 'skeptical' && demeanor(L('pitch', 'pitch')) === 'annoyed', 'pitching wears people down');
  ok(demeanor(L('fact', 'fact', 'follow', 'fact')) === 'impressed' && rapport(L('fact', 'fact')) > rapport(L('fact', 'pitch')), 'good questions in a row impress them');
  void PRO;
  return n;
}
