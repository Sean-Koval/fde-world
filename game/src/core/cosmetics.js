// Rewards (no UI, no Phaser): the unlock ladder, what is unlocked, and what the player wears. Each reward is earned by
// badges, medals (core/medals.js), Spire floors or Integration Yard systems; rarer rewards ask for harder things. What is worn is
// kept under fdeg2.wardrobe. Art lives in art/cosmetics.js, effects and emotes in world/flair.js.
import { store } from './storage.js';
import { badges, BADGES } from './career.js';
import { PRO } from './progress.js';
import { TOP as SPIRE_TOP } from './tower.js';
import { CRAFTS, craftHow, LEVEL_WORD } from './crafts.js';
import { SYSTEMS } from './yard.js';
import { medals, medalById, DISTRICT_MEDALS, onMedals, _forceMedals } from './medals.js';

export const RARITY = {
  common: { label: 'Common', color: '#d6d3c8', rank: 0 },
  rare: { label: 'Rare', color: '#6fb7e8', rank: 1 },
  epic: { label: 'Epic', color: '#c08ae0', rank: 2 },
  legendary: { label: 'Legendary', color: '#f2c14e', rank: 3 },
};
// Slots you wear one item in. Emotes are not worn: every unlocked emote can be used.
export const SLOTS = ['top', 'hat', 'face', 'neck', 'hand', 'back', 'ride', 'avatar', 'aura', 'trail'];
export const SLOT_LABELS = { top: 'Outfit', hat: 'Hat', face: 'Eyewear', neck: 'Neck', hand: 'In hand', back: 'Back', ride: 'Ride', avatar: 'Avatar', aura: 'Aura', trail: 'Trail', emote: 'Emotes' };

const badge = id => ({ t: 'badge', id });
const nBadges = n => ({ t: 'badges', n });
const spire = n => ({ t: 'spire', n }); // n = 'top' for the top floor
const yard = n => ({ t: 'yard', n });   // n systems known (3+ right); 'all' for every system
const medal = id => ({ t: 'medal', id });
const craft = (id, lv) => ({ t: 'craft', id: 'c_' + id, lv }); // a craft badge at bronze (1), silver (2) or gold (3)
const crafts = (lv, n = CRAFTS.length) => ({ t: 'crafts', lv, n }); // so many crafts at that level or above
const nMedals = n => ({ t: 'medals', n });
const strongAt = tier => ({ t: 'strong', tier });

// The ladder. Common: your first steps. Rare: one specific skill shown. Epic: sustained or hard results.
// Legendary: the hardest things in the game.
export const ITEMS = [
  // emotes
  { id: 'wave', slot: 'emote', label: 'Wave', rarity: 'common', req: null, desc: 'A friendly wave.' },
  { id: 'thumbs', slot: 'emote', label: 'Thumbs up', rarity: 'common', req: badge('first'), desc: 'Nice work, team.' },
  { id: 'heart', slot: 'emote', label: 'Heart', rarity: 'common', req: nBadges(2), desc: 'A little pixel heart floats up.' },
  { id: 'idea', slot: 'emote', label: 'Bright idea', rarity: 'rare', req: badge('judged'), desc: 'A lightbulb flicks on over your head.' },
  { id: 'dance', slot: 'emote', label: 'Dance', rarity: 'rare', req: badge('curve'), desc: 'A short victory dance, with music notes.' },
  { id: 'confetti', slot: 'emote', label: 'Confetti', rarity: 'epic', req: nBadges(6), desc: 'A burst of confetti.' },
  { id: 'backflip', slot: 'emote', label: 'Backflip', rarity: 'legendary', req: strongAt(4), desc: 'A full backflip with a star landing.' },
  // outfits: whole looks, over the clothes in your profile
  { id: 'fieldjacket', slot: 'top', label: 'Field jacket', rarity: 'common', req: badge('hire'), desc: 'Olive canvas, big pockets, sleeves you can roll.' },
  { id: 'flight', slot: 'top', label: 'Flight jacket', rarity: 'rare', req: medal('curveball'), desc: 'For people who land it anyway.' },
  { id: 'varsity', slot: 'top', label: 'Varsity jacket', rarity: 'rare', req: medal('clean'), desc: 'Burgundy and cream. You made the team.' },
  { id: 'labcoat', slot: 'top', label: 'Evals lab coat', rarity: 'rare', req: medal('judge'), desc: 'White coat, steady numbers.' },
  { id: 'drafter', slot: 'top', label: 'Drafting overalls', rarity: 'rare', req: medal('works'), desc: 'Blue work overalls from Blueprint Works.' },
  { id: 'trench', slot: 'top', label: 'Trench coat', rarity: 'epic', req: medal('framing'), desc: 'Belted and buttoned. Finds the real problem.' },
  { id: 'tuxedo', slot: 'top', label: 'Boardroom suit', rarity: 'epic', req: medal('hard'), desc: 'Black, sharp, and it has been in harder rooms than this.' },
  { id: 'goldjacket', slot: 'top', label: 'Golden blazer', rarity: 'legendary', req: medal('allround'), desc: 'For a round with no weak side.' },
  { id: 'capecoat', slot: 'top', label: 'Detective coat', rarity: 'epic', req: craft('framing', 3), desc: 'Checked wool and a short cape. The real problem never had a chance.' },
  { id: 'blueprint', slot: 'top', label: 'Blueprint coat', rarity: 'epic', req: craft('design', 3), desc: 'Drawn to scale, down to the hem.' },
  { id: 'masterrobe', slot: 'top', label: 'Master\'s coat', rarity: 'legendary', req: crafts(3), desc: 'Night blue, gold stars. All six crafts in gold, and everyone knows it.' },
  // hats
  { id: 'trailhat', slot: 'hat', label: 'Trail hat', rarity: 'epic', req: craft('discovery', 3), desc: 'A wide brim and a red feather, for people who find things out.' },
  { id: 'captain', slot: 'hat', label: 'Captain\'s cap', rarity: 'epic', req: craft('plan', 3), desc: 'Every slice left the harbour on time.' },
  { id: 'tophat', slot: 'hat', label: 'Top hat', rarity: 'epic', req: craft('exec', 3), desc: 'Tall enough for any boardroom.' },
  { id: 'beanie', slot: 'hat', label: 'Knit beanie', rarity: 'common', req: badge('first'), desc: 'Red knit with a pom-pom.' },
  { id: 'headphones', slot: 'hat', label: 'Headphones', rarity: 'common', req: badge('drill5'), desc: 'For heads-down drill sessions.' },
  { id: 'cap', slot: 'hat', label: 'Team cap', rarity: 'rare', req: badge('hire'), desc: 'Blue cap with a gold button.' },
  { id: 'hardhat', slot: 'hat', label: 'Hard hat', rarity: 'rare', req: badge('inject'), desc: 'Safety first, untrusted input second.' },
  { id: 'beret', slot: 'hat', label: 'Beret', rarity: 'rare', req: medal('selfaware'), desc: 'Worn by people who can judge their own work.' },
  { id: 'fedora', slot: 'hat', label: 'Fedora', rarity: 'epic', req: medal('discovery'), desc: 'Ask a few quiet questions. Tip the brim.' },
  { id: 'laurel', slot: 'hat', label: 'Laurel wreath', rarity: 'legendary', req: { t: 'districts' }, desc: 'Every company in every district.' },
  { id: 'crown', slot: 'hat', label: 'Spire crown', rarity: 'legendary', req: spire('top'), desc: 'Gold crown for whoever clears the top of the Spire.' },
  // face
  { id: 'shades', slot: 'face', label: 'Sunglasses', rarity: 'rare', req: badge('clean3'), desc: 'Cool under pressure.' },
  { id: 'monocle', slot: 'face', label: 'Monocle', rarity: 'epic', req: medal('first_strong'), desc: 'For reading the fine print. Very distinguished.' },
  { id: 'goggles', slot: 'face', label: 'Brass goggles', rarity: 'rare', req: craft('design', 2), desc: 'Amber glass, for looking at how things fit together.' },
  // neck
  { id: 'cravat', slot: 'neck', label: 'Silk cravat', rarity: 'rare', req: craft('exec', 2), desc: 'With a gold pin. People lean in when you talk.' },
  { id: 'redscarf', slot: 'neck', label: 'Red scarf', rarity: 'common', req: badge('verticals'), desc: 'Knitted. The end flies out when you run.' },
  { id: 'bowtie', slot: 'neck', label: 'Bow tie', rarity: 'rare', req: medal('scope'), desc: 'Politely, no.' },
  { id: 'collegescarf', slot: 'neck', label: 'Striped scarf', rarity: 'epic', req: medal('comeback'), desc: 'For anyone who went back and learned it properly.' },
  // in hand
  { id: 'notebook', slot: 'hand', label: 'Field notebook', rarity: 'rare', req: craft('discovery', 2), desc: 'Half questions, half answers.' },
  { id: 'magnifier', slot: 'hand', label: 'Magnifying glass', rarity: 'rare', req: craft('framing', 2), desc: 'Makes small print and big problems easier to see.' },
  { id: 'checklist', slot: 'hand', label: 'Test sheet', rarity: 'rare', req: craft('evals', 2), desc: 'Every tick on it was earned.' },
  { id: 'cup', slot: 'hand', label: 'Coffee to go', rarity: 'common', req: badge('first'), desc: 'The first tool of the trade.' },
  { id: 'briefcase', slot: 'hand', label: 'Briefcase', rarity: 'rare', req: nMedals(3), desc: 'Inside: one sandwich and three medals\' worth of notes.' },
  { id: 'tablet', slot: 'hand', label: 'Tablet', rarity: 'rare', req: medal('injection'), desc: 'Untrusted input stays on the other side of the glass.' },
  { id: 'rolls', slot: 'hand', label: 'Blueprints', rarity: 'rare', req: { t: 'badge', id: 'judged' }, desc: 'A roll of drawings under your arm.' },
  { id: 'lantern', slot: 'hand', label: 'Spire lantern', rarity: 'epic', req: spire(20), desc: 'It lit the stairs past floor 20.' },
  { id: 'trophy', slot: 'hand', label: 'The big cup', rarity: 'legendary', req: nMedals(12), desc: 'Twelve medals melted down. Not really.' },
  // back
  { id: 'backpack', slot: 'back', label: 'Field backpack', rarity: 'rare', req: badge('verticals'), desc: 'Packed for three industries.' },
  { id: 'cape', slot: 'back', label: 'Hero cape', rarity: 'epic', req: badge('strong'), desc: 'Red cape with a gold clasp. It flutters when you walk.' },
  { id: 'courier', slot: 'back', label: 'Courier pack', rarity: 'rare', req: nMedals(1), desc: 'Bright orange. Delivers in slices.' },
  { id: 'jetpack', slot: 'back', label: 'Jetpack', rarity: 'legendary', req: nMedals(15), desc: 'Fifteen medals. The fuel gauge is only for show.' },
  { id: 'satchel', slot: 'back', label: 'Leather satchel', rarity: 'common', req: crafts(1, 3), desc: 'Three crafts begun, one good bag.' },
  { id: 'cratepack', slot: 'back', label: 'Stacked crates', rarity: 'rare', req: craft('plan', 2), desc: 'Big work, cut into pieces you can carry.' },
  { id: 'banner', slot: 'back', label: 'Proof banner', rarity: 'epic', req: craft('evals', 3), desc: 'It works, and you can show it.' },
  // rides
  { id: 'scooter', slot: 'ride', label: 'City scooter', rarity: 'epic', req: crafts(2), desc: 'All six crafts in silver. Quicker than a board, and it has a lamp.' },
  { id: 'skateboard', slot: 'ride', label: 'Skateboard', rarity: 'epic', req: badge('alldrills'), desc: 'Ride instead of walk, and a little faster.' },
  { id: 'hoverboard', slot: 'ride', label: 'Hoverboard', rarity: 'legendary', req: yard('all'), desc: 'Floats on a glow. The fastest way round town.' },
  // avatars
  { id: 'chicken', slot: 'avatar', label: 'Chicken', rarity: 'epic', req: badge('streak7'), desc: 'Seven practice days in two weeks earns you feathers.' },
  { id: 'robot', slot: 'avatar', label: 'Robot', rarity: 'epic', req: yard(5), desc: 'Boxy, blinky and fluent in five systems.' },
  { id: 'wizard', slot: 'avatar', label: 'Wizard', rarity: 'legendary', req: { t: 'allbadges' }, desc: 'Robe, staff, starry hat. Every badge in the game.' },
  // auras
  { id: 'glow', slot: 'aura', label: 'Green glow', rarity: 'rare', req: badge('perfect'), desc: 'A soft green glow follows you.' },
  { id: 'sparkle', slot: 'aura', label: 'Sparkles', rarity: 'epic', req: spire(8), desc: 'Sparkles drift round you.' },
  { id: 'golden', slot: 'aura', label: 'Golden aura', rarity: 'legendary', req: spire('top'), desc: 'A gold halo of light with rising motes.' },
  // trails
  { id: 'footprints', slot: 'trail', label: 'Glow steps', rarity: 'rare', req: nBadges(4), desc: 'Your steps glow for a moment.' },
  { id: 'rainbow', slot: 'trail', label: 'Rainbow trail', rarity: 'legendary', req: nBadges(10), desc: 'A rainbow streams behind you.' },
];
export const itemById = id => ITEMS.find(i => i.id === id) || null;
export const EMOTES = ITEMS.filter(i => i.slot === 'emote');

// What the game knows about your progress, read fresh each time (cheap). Tests pass their own.
export function progressFacts() {
  const b = badges(), all = medals(), m = all.filter(x => x.got && !x.craft).map(x => x.id); // crafts are badges: they never count as medals
  const t = store.get('tower', null), y = store.get('yard', null);
  const known = y && y.sys && typeof y.sys === 'object' ? Object.values(y.sys).filter(v => v && (v.right | 0) >= 3).length : 0;
  return {
    got: b.filter(x => x.got).map(x => x.id), total: b.length,
    spire: t && Number.isFinite(+t.top) ? Math.max(0, Math.min(SPIRE_TOP, t.top | 0)) : 0, spireTop: SPIRE_TOP,
    medals: m, medalTotal: all.length - CRAFTS.length, near: Object.fromEntries(all.map(x => [x.id, x])),
    yard: known, yardAll: SYSTEMS.length,
    strongTier: Math.max(0, ...(PRO.hist || []).filter(h => h.avg >= 3.75 && !h.af).map(h => h.tier | 0)),
  };
}
const badgeLabel = id => (BADGES.find(b => b.id === id) || {}).label || id;

// {ok, how, have, need} for one requirement: how is the plain sentence shown on a locked item.
export function check(req, f = progressFacts()) {
  const near = id => ((f.near || {})[id] || {}).close || 0;
  if (!req) return { ok: true, how: 'Yours from the start.', have: 1, need: 1 };
  if (req.t === 'badge') return { ok: f.got.includes(req.id), how: `Earn the ${badgeLabel(req.id)} badge.`, have: f.got.includes(req.id) ? 1 : 0, need: 1 };
  if (req.t === 'badges') return { ok: f.got.length >= req.n, how: `Earn any ${req.n} badges.`, have: Math.min(f.got.length, req.n), need: req.n };
  if (req.t === 'allbadges') return { ok: f.got.length >= f.total, how: `Earn every badge (${f.total}).`, have: f.got.length, need: f.total };
  if (req.t === 'medal') { const m = medalById(req.id), ok = (f.medals || []).includes(req.id); return { ok, how: m ? `Earn the medal "${m.label}". ${m.how}` : 'Not available yet.', have: ok ? 1 : 0, need: 1, close: near(req.id) }; }
  if (req.t === 'craft') { const x = (f.near || {})[req.id] || {}, m = medalById(req.id), ok = (x.lv | 0) >= req.lv; return { ok, how: `Earn ${m.label} in ${LEVEL_WORD[req.lv]}. ${craftHow(m.part, 0, req.lv).replace(/^\w+: s/, 'S')}`, have: Math.min(x.lv | 0, req.lv), need: req.lv, close: ok ? 1 : Math.min(0.99, ((x.lv | 0) + (x.close || 0)) / req.lv) }; }
  if (req.t === 'crafts') { const n = CRAFTS.filter(c => (((f.near || {})[c.id] || {}).lv | 0) >= req.lv).length; return { ok: n >= req.n, how: `Earn ${req.n >= CRAFTS.length ? 'all six' : `any ${req.n}`} craft badges in ${LEVEL_WORD[req.lv]}${req.lv < 3 ? ' or better' : ''}.`, have: Math.min(n, req.n), need: req.n }; }
  if (req.t === 'medals') { const n = (f.medals || []).length; return { ok: n >= req.n, how: req.n === 1 ? 'Earn any medal.' : `Earn any ${req.n} medals.`, have: Math.min(n, req.n), need: req.n }; }
  if (req.t === 'districts') { const n = DISTRICT_MEDALS.filter(d => (f.medals || []).includes(d.id)).length, all = DISTRICT_MEDALS.length; return { ok: n >= all, how: `Earn the medal for every district (${all}).`, have: n, need: all }; }
  if (req.t === 'spire') {
    const n = req.n === 'top' ? f.spireTop : Math.min(req.n, f.spireTop);
    return { ok: f.spire >= n, how: req.n === 'top' ? `Clear the top floor of the Spire (floor ${n}).` : `Clear floor ${n} of the Spire.`, have: Math.min(f.spire, n), need: n };
  }
  if (req.t === 'yard') {
    const n = req.n === 'all' ? f.yardAll : Math.min(req.n, f.yardAll);
    return { ok: f.yard >= n, how: req.n === 'all' ? `Know every system in the Integration Yard (${n}, three right answers each).` : `Know ${n} Integration Yard systems (three right answers each).`, have: Math.min(f.yard, n), need: n };
  }
  if (req.t === 'strong') return { ok: f.strongTier >= req.tier, how: `Get a Strong hire verdict at tier ${req.tier} or above.`, have: f.strongTier >= req.tier ? 1 : 0, need: 1 };
  return { ok: false, how: 'Not available yet.', have: 0, need: 1 };
}

let FORCE_ALL = false; // tests and previews
export function _forceAll(v = true) { FORCE_ALL = !!v; _forceMedals(v); notify(); }
export function isUnlocked(id, f) { const it = itemById(id); if (!it) return false; return FORCE_ALL || check(it.req, f).ok; }
export function catalog(f = progressFacts()) {
  return ITEMS.map(it => { const c = check(it.req, f); return { ...it, ok: FORCE_ALL || c.ok, how: c.how, have: c.have, need: c.need, close: c.close ?? c.have / c.need }; });
}
export const unlockedIds = (f = progressFacts()) => catalog(f).filter(i => i.ok).map(i => i.id);

/* ---------- what you wear ---------- */
function cleanWorn(w) {
  const out = {};
  if (w && typeof w === 'object') for (const s of SLOTS) { const it = itemById(w[s]); if (it && it.slot === s) out[s] = it.id; }
  return out;
}
export const WARDROBE = { worn: cleanWorn((store.get('wardrobe', {}) || {}).worn) };
function save() { const v = store.get('wardrobe', {}) || {}; store.set('wardrobe', { ...v, worn: WARDROBE.worn }); }
// What is worn and still unlocked (a reset can take an unlock away; the choice comes back when it is earned again).
export function worn(f) {
  const out = {}; for (const [s, id] of Object.entries(WARDROBE.worn)) if (isUnlocked(id, f)) out[s] = id;
  return out;
}
export function equip(id) {
  const it = itemById(id); if (!it || it.slot === 'emote') return { ok: false, error: 'Nothing to wear.' };
  if (!isUnlocked(id)) return { ok: false, error: check(it.req).how };
  WARDROBE.worn[it.slot] = id; save(); notify(); return { ok: true };
}
export function unequip(slot) { if (WARDROBE.worn[slot]) { delete WARDROBE.worn[slot]; save(); notify(); } return { ok: true }; }
export function setWorn(w) { WARDROBE.worn = cleanWorn(w); save(); notify(); }
export function reloadWardrobe() { WARDROBE.worn = cleanWorn((store.get('wardrobe', {}) || {}).worn); notify(); return WARDROBE.worn; }
// Short stable key for what is worn, for texture names. Only the slots drawn into the sprite count.
export const SPRITE_SLOTS = ['avatar', 'hat', 'face', 'back', 'ride', 'top', 'neck', 'hand'];
// Pinned medals ride along as w.medals ([ids]), so they show on the sprite and the portrait too.
export function wornKey(w = worn()) {
  const items = SPRITE_SLOTS.map(s => w[s] || '').join('.').replace(/\.+$/, ''), m = (w.medals || []).join('+');
  return m ? `${items}_${m}` : items;
}
onMedals(() => notify());

/* ---------- new unlocks ---------- */
// Unlocks not yet announced. The first call in a browser announces what is already earned as one count.
export function freshUnlocks(f) {
  const now = unlockedIds(f).filter(id => itemById(id).req), v = store.get('wardrobe', {}) || {};
  const first = !Array.isArray(v.seen), seen = first ? [] : v.seen;
  const fresh = now.filter(id => !seen.includes(id));
  if (fresh.length) store.set('wardrobe', { ...v, seen: [...new Set([...seen, ...fresh])] });
  else if (first) store.set('wardrobe', { ...v, seen: [] });
  return { items: fresh.map(itemById), first };
}
export function unlockToast(r) {
  if (!r.items.length) return '';
  if (r.items.length === 1) { const it = r.items[0]; return `Unlocked: ${it.label} (${RARITY[it.rarity].label}). Try it in the Wardrobe.`; }
  return r.first ? `You've unlocked ${r.items.length} rewards for your FDE. Open the Wardrobe in the menu.` : `Unlocked ${r.items.length} rewards: ${r.items.map(i => i.label).join(', ')}. Try them in the Wardrobe.`;
}
// What the badge list shows under each badge: the rewards it unlocks.
export const rewardsForMedal = id => ITEMS.filter(i => i.req && i.req.t === 'medal' && i.req.id === id);
/** What an award opens: a medal's rewards, or a craft badge's at exactly this level (every level without one). */
export const rewardsForAward = (id, lv = 0) => ITEMS.filter(i => i.req && i.req.id === id && (i.req.t === 'medal' || (i.req.t === 'craft' && (!lv || i.req.lv === lv))));
export function rewardsForBadge(id) { return ITEMS.filter(i => i.req && i.req.t === 'badge' && i.req.id === id); }
// The next few rewards to aim for: locked, closest to done first, then the lowest rarity.
export function nextGoals(n = 3, f = progressFacts()) {
  return catalog(f).filter(i => !i.ok).sort((a, b) => b.close - a.close || RARITY[a.rarity].rank - RARITY[b.rarity].rank).slice(0, n);
}

const fns = new Set();
export function onWardrobe(fn) { fns.add(fn); return () => fns.delete(fn); }
function notify() { for (const fn of fns) { try { fn(WARDROBE.worn); } catch (e) { console.error(e); } } }
