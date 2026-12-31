// Badge rewards (no DOM): the ladder, unlock checks, what is worn, and new-unlock toasts. Run by cosmetics.test.mjs.
import './ls-mock.mjs';
import { RARITY, SLOTS, ITEMS, EMOTES, itemById, check, catalog, worn, equip, unequip, setWorn, reloadWardrobe, wornKey,
  freshUnlocks, unlockToast, rewardsForBadge, rewardsForAward, nextGoals, progressFacts, _forceAll, onWardrobe } from '../../game/src/core/cosmetics.js';
import { BADGES, badges } from '../../game/src/core/career.js';
import { MEDALS, medals, medalIds, pinned, togglePin, freshMedals, nextMedals, pinnedLook, crafts, noteRound, noticeLine, companiesIn, DISTRICT_MEDALS, PIN_MAX, _forceMedals } from '../../game/src/core/medals.js';
import { MEDAL_ART } from '../../game/src/art/people/medal-art.js';
import { BADGE_ART } from '../../game/src/art/people/badge-art.js';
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
  const all = { got: BADGES.map(b => b.id), total: BADGES.length, spire: 12, spireTop: 12, yard: 9, yardAll: 9, strongTier: 5, medals: MEDALS.map(m => m.id), near: Object.fromEntries(MEDALS.map(m => [m.id, { lv: 3, close: 1 }])) };
  ok(catalog(all).every(i => i.ok), 'everything unlocks once you have done everything');
  // requirement sentences and progress
  const c = check(itemById('rainbow').req, { ...fresh, got: ['first', 'hire', 'strong'] });
  ok(!c.ok && c.have === 3 && c.need === 10 && /10 badges/.test(c.how), 'badge counts show progress');
  ok(/top floor/.test(check(itemById('crown').req, fresh).how), 'the crown says to clear the top floor');
  ok(check(itemById('hoverboard').req, { ...fresh, yard: 9 }).ok && !check(itemById('hoverboard').req, { ...fresh, yard: 8 }).ok, 'the hoverboard needs every Yard system');
  ok(check(itemById('backflip').req, { ...fresh, strongTier: 4 }).ok && !check(itemById('backflip').req, { ...fresh, strongTier: 3 }).ok, 'the backflip needs a Strong hire at tier 4');
  ok(rewardsForBadge('strong').some(i => i.id === 'cape'), 'the Strong hire badge lists the cape');
  const goals = nextGoals(3, one);
  const cr = lv => ({ ...fresh, near: Object.fromEntries(MEDALS.filter(m => m.craft).map(m => [m.id, { lv, close: 0.5 }])) });
  ok(!check(itemById('trailhat').req, cr(2)).ok && check(itemById('trailhat').req, cr(3)).ok && check(itemById('notebook').req, cr(2)).ok && !check(itemById('notebook').req, cr(1)).ok, 'a craft opens one piece in silver and a grander one in gold');
  ok(/silver.*3\.5.*three/.test(check(itemById('notebook').req, fresh).how) && check(itemById('notebook').req, cr(1)).close === 0.75, 'and says what it takes and how near you are');
  ok(!check(itemById('masterrobe').req, cr(2)).ok && check(itemById('masterrobe').req, cr(3)).ok && check(itemById('scooter').req, cr(2)).ok, 'all six crafts together open the scooter, then the Master\'s coat');
  PRO.hist = [{ sid: 'hc-refill-01', date: '2026-12-01', tier: 2, avg: 3.3, af: 0, fin: { discovery: 4, plan: 4, design: 4 }, weak: {} }]; ok(progressFacts().medals.length === 0 && progressFacts().near.c_plan.lv === 1, 'craft badges never count as medals, so the big prizes cost what they did'); PRO.hist = [];
  for (const c of MEDALS.filter(m => m.craft)) ok([2, 3].every(lv => rewardsForAward(c.id, lv).length === 1), `${c.id} opens something in silver and in gold`);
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
  ok(new Set(MEDALS.map(m => m.id)).size === MEDALS.length && MEDALS.every(m => (/^[cs]_/.test(m.id) ? BADGE_ART[m.id] && [1, 2, 3].every(l => MEDAL_ART[m.id + l]) : MEDAL_ART[m.id]) && m.label && m.how && m.for), 'every medal has a picture, a rule and a story');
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
  const f1 = freshMedals(); ok(f1.items.some(m => m.id === 'scope' && m.label === 'Held the line'), 'a new medal is announced by name');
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
  // craft badges: only good answers, at different companies, move them
  const CO = ['hc-refill-01', 'legal-nda-01', 'fs-onboard-01', 'rt-returns-01', 'ins-claims-00', 'gov-records-01', 'ed-advising-01'];
  const st = (h, id = 'c_discovery', x) => medals(h, x || { held: {}, works: 0, spire: 0 }).find(m => m.id === id), at = (v, o = {}) => (sid, i) => rd({ sid, fin: { discovery: v }, date: `2026-12-0${i + 1}`, ...o });
  ok(st([]).lv === 0 && st([rd({ fin: { discovery: 2.9 } })]).lv === 0 && st([rd({ fin: { discovery: 2.9 } })]).near === 'Best so far 2.9. It needs 3.', 'short of bronze says how short');
  ok(st([rd({ fin: { discovery: 3 } })]).lv === 1 && /bronze$/.test(st([rd({ fin: { discovery: 3 } })]).label), 'one good discovery is bronze');
  ok(st(Array.from({ length: 30 }, () => rd({ fin: { discovery: 4 } }))).lv === 1 && st(CO.map(at(3.4))).lv === 1, 'the same company thirty times, or seven middling ones, stay bronze');
  ok(st(CO.slice(0, 3).map(at(3.5))).lv === 2 && st(CO.slice(0, 2).map(at(3.5))).have === 2, 'three companies at 3.5 is silver');
  { const m = st([...CO.slice(0, 2).map(at(3.6)), at(3.2)('rt-returns-01', 3)]); ok(m.lv === 1 && m.counted.length === 2 && m.short.v === 3.2 && m.short.name, 'and names the companies that count and the one nearest to'); }
  ok(st(CO.map(at(4))).lv === 2 && st(CO.map(at(4))).have === 5 && st([...CO.map(at(4)), at(3.6, { tier: 4 })('hc-trials-01', 7)]).lv === 3, 'gold needs six, one of them hard');
  ok(st(CO.map(at(4, { rep: true }))).lv === 0 && st(CO.map(at(4, { af: 1 }))).lv === 0 && got(Array.from({ length: 60 }, () => rd({ avg: 1.1, fin: six(1.4) }))).length === 0, 'replays, unsafe rounds and sixty rounds of nonsense earn nothing');
  ok(crafts(medals([], { held: {}, works: 0, spire: 0 })).length === 6 && nextMedals(3, medals([], { held: {}, works: 0, spire: 0 })).every(m => m.craft), 'a new player aims at the crafts');
  const nx = nextMedals(3, medals([rd({ weak: { injection: 3.4 }, fin: { plan: 2.9 } })], { held: {}, works: 0, spire: 0 })); ok(nx[0].id === 'injection' || nx[0].id === 'c_plan', 'the nearest comes first');
  // side areas: results move them, tries don't, and none of it counts as a medal
  store.set('docks', { tries: 90, best: { a: 2, b: 1 } }); store.set('yard', { sys: { crm: { seen: 40, right: 2 } } }); store.set('tower', { top: 2 });
  ok(medals().filter(m => m.side).every(m => !m.got) && medals().filter(m => m.side).length === 4, 'ninety tries without three stars earn nothing');
  store.set('docks', { best: Object.fromEntries([...'abcd'].map(k => [k, 3])) }); store.set('yard', { sys: { crm: { seen: 3, right: 3 } } }); store.set('tower', { top: 12 });
  { const s = Object.fromEntries(medals().filter(m => m.side).map(m => [m.id, m])); ok(s.s_docks.lv === 2 && s.s_docks.have === 4 && s.s_docks.need === 8 && s.s_yard.lv === 1 && s.s_spire.lv === 3 && s.s_works.lv === 0, 'four good voyages are silver, one system bronze, the top floor gold');
    ok(/^Gold: three stars on 8 voyages/.test(s.s_docks.how) && !progressFacts().medals.some(id => /^s_/.test(id)), 'each says what the next level takes'); }
  store.del('docks'); store.del('yard'); store.del('tower');
  // a level once reached is kept, announced once, and carried onto the jacket
  const was = PRO.hist; PRO.hist = CO.slice(0, 3).map(at(3.6)); store.del('wardrobe'); reloadWardrobe();
  const f2 = freshMedals(); ok(f2.items.some(m => m.id === 'c_discovery' && m.lv === 2) && !freshMedals().items.length && pinnedLook().includes('c_discovery2'), 'silver is announced once and worn as silver');
  PRO.hist = PRO.hist.slice(0, 1); ok(crafts().find(c => c.id === 'c_discovery').lv === 2, 'a level is never taken back');
  // badges that ask for more now: what a save had before the change stays
  const lowly = (n, d) => Array.from({ length: n }, (_, i) => rd({ avg: 1.2, verdict: 'Strong no', sid: CO[i % 7], date: `${d}-1${i}`, fin: six(1.2) }));
  store.del('wardrobe'); const now = badges(lowly(4, '2027-01'), []).filter(b => b.got).map(b => b.id), then = badges(lowly(4, '2026-11'), []).filter(b => b.got).map(b => b.id);
  ok(!now.length, `rounds of nonsense earn no badge now (${now})`); ok(['first', 'clean3', 'verticals'].every(id => then.includes(id)), 'badges from before the change stay');
  PRO.hist = lowly(4, '2027-01'); ok(badges().find(b => b.id === 'first').got && store.get('wardrobe', {}).kept.includes('clean3'), 'a save played on the old version keeps what it had when it first opens here');
  PRO.hist = [...PRO.hist]; store.set('wardrobe', { kept: [] }); ok(!badges().find(b => b.id === 'first').got, 'and nothing is handed out after that');
  PRO.hist = []; store.set('wardrobe', { kept: ['first'] }); ok(!badges().find(b => b.id === 'first').got && !store.get('wardrobe', {}).kept.length, 'starting over starts over');
  PRO.hist = was; store.del('wardrobe'); reloadWardrobe();
  return n;
}
