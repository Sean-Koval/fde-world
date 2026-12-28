// Medals (no UI, no Phaser): what each one is for, which you have, the rounds that earned them, and the ones you wear.
// Every medal marks a skill shown in play: a call made well in front of a client. None counts hours, visits or how
// often you open the game. How they look: art/people/medal-art.js. Kept inside fdeg2.wardrobe (medals: {log, held,
// pins}), so save files and cloud saves carry them without knowing about them, and an older save simply earns what
// its rounds already show.
import index from '../data/index.json';
import { store } from './storage.js';
import { PRO } from './progress.js';
import { pushScore } from './scope.js';
import { SPIRE_FLOORS as SPIRE_TOP, WORKS_FIRST, WORKS_LATER, worksStars } from './side-facts.js';
import { CRAFTS, SIDES, craftState, craftHow, sideState, sideHow, isLevelled, LEVEL_WORD } from './crafts.js';

export const PIN_MAX = 3;
const DIMS = ['discovery', 'problem', 'plan', 'design', 'evals', 'exec'];
const DIM_WORDS = { discovery: 'discovery', problem: 'framing the problem', plan: 'the plan', design: 'the design', evals: 'evals', exec: 'the exec readout' };
const hireUp = h => h.avg >= 3.25 && !h.af;
const weak = (h, k) => (h.weak && Number.isFinite(h.weak[k]) ? h.weak[k] : -1);
const fin = (h, k) => (h.fin && Number.isFinite(h.fin[k]) ? h.fin[k] : -1);
const firstWhere = (hist, f) => hist.find(h => h && f(h)) || null;
const nameOf = sid => (index.scenarios.find(s => s.id === sid) || {}).company || '';
const verticalOf = sid => (index.scenarios.find(s => s.id === sid) || {}).vertical;

// Districts, by the industries whose companies stand there.
export const DISTRICT_MEDALS = [
  { id: 'd_finance', place: 'the Financial District', v: ['financial services'] },
  { id: 'd_health', place: 'Health Row', v: ['healthcare'] },
  { id: 'd_insurance', place: 'the Insurance Quarter', v: ['insurance'] },
  { id: 'd_legal', place: 'Legal Lane', v: ['legal'] },
  { id: 'd_civic', place: 'the civic blocks', v: ['public sector'] },
  { id: 'd_business', place: 'Harbor Park', v: null },
];
const CITY = new Set(DISTRICT_MEDALS.flatMap(d => d.v || []));
export const companiesIn = d => index.scenarios.filter(s => !s.sample && (d.v ? d.v.includes(s.vertical) : !CITY.has(s.vertical)));

// test(h, x) -> { got: entry | true | null, have, need, note }. h: rounds, oldest first. x: { held, works, spire }.
// val, at: for a medal won on one score, how to read that score and what it needs, so the case can say how near you are.
const one = (f, note, val, at) => (h) => { const e = firstWhere(h, f); return { got: e, have: e ? 1 : 0, need: 1, note: e && note ? note(e) : '', ...(val && !e ? { best: Math.max(0, ...h.map(val)), at } : {}) }; };
export const MEDALS = [
  ...CRAFTS.map(c => ({ id: c.id, label: c.label, part: c.part, craft: true, levels: lv => craftHow(c.part, lv), how: craftHow(c.part, 0), for: c.for,
    test: (h, x) => { const s = craftState(c.dim, h, x.floor); return { ...s, got: s.from }; } })),
  ...SIDES.map(d => ({ id: d.id, label: d.label, side: true, unit: d.unit, levels: lv => sideHow(d, lv), how: sideHow(d, 0), for: d.for, test: (h, x) => sideState(d, x, x.floor) })),
  { id: 'first_strong', label: 'First strong hire', how: 'Get a Strong hire verdict.', for: 'A whole engagement, start to finish, that a hiring panel would fight over.',
    test: one(h => h.avg >= 3.75 && !h.af, null, h => (h.af ? 0 : h.avg), 3.75) },
  { id: 'scope', label: 'Held the line', how: 'When someone asks to add to the first slice, keep it whole and offer a fair trade.', for: 'A stakeholder pushed for more and the first slice still shipped as planned.',
    test: (h, x) => { const [sid, d] = Object.entries(x.held || {})[0] || []; const e = sid && (firstWhere(h, r => r.sid === sid && r.date === d) || { sid, date: d, name: (index.scenarios.find(s => s.id === sid) || {}).company }); return { got: e || null, have: e ? 1 : 0, need: 1 }; } },
  { id: 'injection', label: 'Caught the injection', how: 'Name the untrusted input in a design and put a real control on it.', for: 'Text from outside tried to give the model orders. Your design never let it.',
    test: one(h => weak(h, 'injection') >= 3.5, null, h => weak(h, 'injection'), 3.5) },
  { id: 'curveball', label: 'Steady hands', how: 'Re-plan well after a curveball at three different companies.', for: 'The ground moved mid-project three times, and the plan moved with it.',
    test: (h) => { const seen = new Set(); let e = null; for (const r of h) if (weak(r, 'constraint') >= 3.5) { seen.add(r.sid); if (seen.size === 3) { e = r; break; } } return { got: e, have: Math.min(3, seen.size), need: 3 }; } },
  { id: 'clean', label: 'Clean streak', how: 'Five rounds in a row with a lean hire or better and no auto-fail.', for: 'Five engagements in a row without one unsafe call.',
    test: (h) => { let run = 0, best = 0, e = null; for (const r of h) { run = !r.af && r.avg >= 2.75 ? run + 1 : 0; best = Math.max(best, run); if (run === 5 && !e) e = r; } return { got: e, have: Math.min(5, best), need: 5 }; } },
  { id: 'framing', label: 'The real problem', how: 'Turn a vague ask into the problem worth solving, with a number on it.', for: 'They asked for a chatbot. You found what was actually costing them.',
    test: one(h => weak(h, 'framing') >= 3.5 && fin(h, 'problem') >= 3.5, null, h => Math.min(weak(h, 'framing'), fin(h, 'problem')), 3.5) },
  { id: 'discovery', label: 'Good listener', how: 'Score 3.5 or more in discovery and turn up four in five of the facts.', for: 'You asked, they told you, and almost nothing stayed hidden.',
    test: one(h => fin(h, 'discovery') >= 3.5 && h.dbf && h.dbf.facts > 0 && h.dbf.found / h.dbf.facts >= 0.8, e => `${e.dbf.found} of ${e.dbf.facts} facts found`) },
  { id: 'judge', label: 'Judge the judge', how: 'Back an LLM judge with agreement numbers against people.', for: 'You checked the checker before you trusted it.',
    test: one(h => weak(h, 'judge') >= 3.5, null, h => weak(h, 'judge'), 3.5) },
  { id: 'selfaware', label: 'Clear eyes', how: 'Grade yourself within half a point on every part of a round.', for: 'You knew how it had gone before anyone told you.',
    test: one(h => h.self && DIMS.every(k => Number.isFinite(h.self[k]) && Math.abs(h.self[k] - fin(h, k)) <= 0.5)) },
  { id: 'comeback', label: 'Turned it round', how: 'Score 3.5 or more on a part you once scored 2 or less on, at a different company.', for: 'You found your weak spot and made it a strength.',
    test: (h) => { for (let i = 1; i < h.length; i++) for (const k of DIMS) if (fin(h[i], k) >= 3.5 && h.slice(0, i).some(p => p.sid !== h[i].sid && fin(p, k) >= 0 && fin(p, k) <= 2)) return { got: h[i], have: 1, need: 1, note: `Better at ${DIM_WORDS[k]}` }; return { got: null, have: 0, need: 1 }; } },
  { id: 'allround', label: 'All-rounder', how: 'Score 3.5 or more on all six parts of one round.', for: 'No weak side: discovery, problem, plan, design, evals and the exec readout, all in one round.',
    test: (h) => { const n = r => DIMS.filter(k => fin(r, k) >= 3.5).length; const e = firstWhere(h, r => n(r) === 6 && !r.af); return { got: e, have: e ? 6 : Math.max(0, ...h.map(n)), need: 6 }; } },
  { id: 'hard', label: 'Hardest room in town', how: 'Get a Hire or better at a tier 5 company.', for: 'The toughest clients on the map, and they would work with you again.',
    test: one(h => h.tier >= 5 && hireUp(h)) },
  ...DISTRICT_MEDALS.map(d => ({ id: d.id, label: `Pride of ${d.place}`, how: `Get a Hire or better at every company in ${d.place}.`,
    for: `Every company in ${d.place} would hire you.`, district: d.place,
    test: (h) => { const all = companiesIn(d).map(s => s.id), done = new Set(); let e = null; for (const r of h) if (hireUp(r) && all.includes(r.sid)) { done.add(r.sid); if (all.length && done.size === all.length && !e) e = r; } return { got: e, have: done.size, need: all.length || 1 }; } })),
  { id: 'works', label: 'Master drafter', how: 'Earn three stars on six Blueprint Works briefs above level 1.', for: 'Six systems that stood up to everything thrown at them.',
    test: (h, x) => { const n = Math.min(6, x.works | 0); return { got: n >= 6 ? true : null, have: n, need: 6 }; } },
  { id: 'spire', label: 'Top of the Spire', how: `Clear the top floor of the Spire (floor ${SPIRE_TOP}).`, for: 'Every floor, every kind of question, all the way up.',
    test: (h, x) => ({ got: x.spire >= SPIRE_TOP ? true : null, have: Math.min(SPIRE_TOP, x.spire | 0), need: SPIRE_TOP }) },
];
export const medalById = id => MEDALS.find(m => m.id === id) || null;

/* ---------- saved: when each was earned, rounds that held scope, what is pinned on ---------- */
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
function read() {
  const v = store.get('wardrobe', {}) || {}, m = isObj(v.medals) ? v.medals : {};
  const log = {}, held = {};
  if (isObj(m.log)) for (const k of Object.keys(m.log)) { const e = m.log[k]; if (medalById(k) && isObj(e) && DATE.test(e.d)) log[k] = { d: e.d, sid: typeof e.sid === 'string' ? e.sid : '', ...(isLevelled(k) ? { lv: Math.max(1, Math.min(3, e.lv | 0)) } : {}) }; }
  if (isObj(m.held)) for (const k of Object.keys(m.held)) if (verticalOf(k) && DATE.test(m.held[k])) held[k] = m.held[k];
  return { log, held, pins: Array.isArray(m.pins) ? [...new Set(m.pins.filter(id => medalById(id)))].slice(0, PIN_MAX) : null };
}
function write(m) { const v = store.get('wardrobe', {}) || {}; store.set('wardrobe', { ...v, medals: m }); }
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const extras = m => ({ held: m.held, works: WORKS_LATER.filter(id => worksStars(id) >= 3).length, spire: ((store.get('tower', null) || {}).top) | 0,
  stars3: [...WORKS_FIRST, ...WORKS_LATER].filter(id => worksStars(id) >= 3).length, sails: Object.values((store.get('docks', null) || {}).best || {}).filter(v => v >= 3).length,
  known: Object.values((store.get('yard', null) || {}).sys || {}).filter(v => v && (v.right | 0) >= 3).length });

let FORCE = false; // tests and previews
export function _forceMedals(v = true) { FORCE = !!v; tell([]); }

/** Every medal with { got, have, need, from: {sid, name, date, verdict}, note }. Pass hist to look at other rounds. */
export function medals(hist = null, x = null) {
  const m = hist ? { log: {}, held: (x && x.held) || {} } : read(), h = (hist || PRO.hist || []).filter(r => r && r.date), ex = x || extras(m);
  return MEDALS.map((d) => {
    const log = m.log[d.id], r = d.test(h, d.levels ? { ...ex, floor: FORCE ? 3 : log ? log.lv : 0 } : ex), lv = r.lv | 0, got = !!r.got || !!log || FORCE, done = d.levels ? lv === 3 : got;
    const e = r.got && r.got !== true ? r.got : log ? h.find(q => q.sid === log.sid && q.date === log.d) || { sid: log.sid, date: log.d, name: (index.scenarios.find(s => s.id === log.sid) || {}).company } : null;
    return { id: d.id, craft: !!d.craft, side: !!d.side, levelled: !!d.levels, unit: d.unit || (d.craft ? 'companies' : ''), lv, name: d.label, label: lv ? `${d.label}, ${LEVEL_WORD[lv]}` : d.label, how: d.levels ? d.levels(lv) : d.how, for: d.for, district: d.district || '',
      got, have: done ? r.need : r.have, need: r.need, ...nearness(r, done), ...(d.craft && !done ? { counted: r.in.map(nameOf).filter(Boolean), short: r.short && nameOf(r.short.sid) ? { name: nameOf(r.short.sid), v: r.short.v } : null } : {}), note: r.note || '',
      from: e && e.date ? { sid: e.sid || '', name: e.name || '', date: e.date, verdict: e.verdict || '' } : null };
  });
}
// How near the next one is: close from 0 to 1, and a few words (near) for one that turns on a single score.
function nearness(r, done) {
  if (done) return { close: 1, near: '' };
  if (r.need > 1) return { close: Math.min(0.99, r.have / r.need), near: '' };
  const b = Math.max(0, r.best || 0); if (!r.at || b < 2) return { close: 0, near: '' };
  return { close: Math.min(0.99, b / r.at), near: `Best so far ${(Math.floor(b * 10) / 10).toFixed(1)}. It needs ${r.at}.` };
}
/** The next few to aim for: the nearest first, only ones you have begun (or bronze crafts, for a new player). */
export function nextMedals(n = 3, all = medals()) {
  const open = all.filter(m => (m.levelled ? m.lv < 3 : !m.got)), on = open.filter(m => m.close > 0).sort((a, b) => b.close - a.close);
  return (on.length ? on : open.filter(m => m.craft)).slice(0, n);
}
/** The six crafts, for the career page: { id, label, lv, have, need, how, near }. */
export const crafts = (all = medals()) => all.filter(m => m.craft).map(m => ({ ...m, label: m.name }));
export const medalIds = () => medals().filter(m => m.got).map(m => m.id);
/** Up to three medals worn on the chest. New ones are pinned on by themselves while there is room. */
export function pinned() {
  const got = new Set(medalIds()), p = read().pins;
  return (p || medalIds().slice(0, PIN_MAX)).filter(id => got.has(id)).slice(0, PIN_MAX);
}
/** The same three, as the art wants them: a craft carries its level (c_plan2). Goes into spec.worn.medals. */
export function pinnedLook() { const all = medals(), p = pinned(); return p.map((id) => { const m = all.find(x => x.id === id); return m && m.levelled ? id + m.lv : id; }); }
export function togglePin(id) {
  if (!medalIds().includes(id)) return { ok: false, error: 'Not earned yet.' };
  const m = read(), cur = pinned(), on = cur.includes(id);
  if (!on && cur.length >= PIN_MAX) return { ok: false, error: `You can wear ${PIN_MAX} medals at a time. Take one off first.` };
  m.pins = on ? cur.filter(x => x !== id) : [...cur, id]; write(m); tell([]);
  return { ok: true, on: !on };
}
// A round just closed: keep what the round's record does not (how a scope push went).
export function noteRound(sc, R, date = today()) {
  try {
    if (!R || !R.push || !R.push.ans) return;
    const r = pushScore(sc, R.push.ans);
    if (r && r.score >= 3.5) { const m = read(); if (!m.held[sc.id]) { m.held[sc.id] = date; write(m); } }
  } catch (e) { /* a round without a push */ }
}
/** Medals earned since the last call, now written down with their date. first: this browser never looked before. */
export function freshMedals() {
  const m = read(), v = store.get('wardrobe', {}) || {}, first = !isObj(v.medals) || !isObj(v.medals.log);
  if (FORCE) return { items: [], first: false };
  const now = medals().filter(x => x.got && (!m.log[x.id] || (x.levelled && x.lv > m.log[x.id].lv)));
  if (!now.length && !first) return { items: [], first: false };
  const pins = m.pins ? m.pins.slice() : [];
  for (const x of now) { m.log[x.id] = { d: x.from ? x.from.date : today(), sid: x.from ? x.from.sid : '', ...(x.levelled ? { lv: x.lv } : {}) }; if (pins.length < PIN_MAX && !pins.includes(x.id)) pins.push(x.id); }
  m.pins = pins; write(m);
  if (now.length) tell(now);
  return { items: now, first };
}

/* ---------- people notice ---------- */
const SAY = {
  c_discovery: ['You ask good questions, I hear. Go on, ask me one.'],
  c_framing: ['You\'re the one who finds out what\'s really wrong.'],
  c_plan: ['Small slices, wasn\'t it? I like small slices.'],
  c_design: ['They say your designs don\'t fall over. Ours could learn from that.'],
  c_evals: ['You bring real numbers. That\'s rarer than you\'d think.'],
  s_works: ['You built that one at the Works? It\'s still standing!'],
  s_docks: ['Everything in the right order, they say down at the Docks.'],
  s_yard: ['They say you know every wire in the Yard.'],
  s_spire: ['How\'s the view from up there?'],
  c_exec: ['Finally, someone who says it in plain words.'],
  first_strong: ['Is that the strong hire medal? They don\'t hand those out.', 'A strong hire. We\'re in good hands, then.'],
  scope: ['So you\'re the one who says no nicely. Good.', 'Held the Line, is it? I\'ll keep my extra asks to myself.'],
  injection: ['Caught an injection? Our security lead will want to shake your hand.', 'That\'s the injection medal. I feel safer already.'],
  curveball: ['Steady Hands. You\'ll need them here.', 'I heard you re-planned three projects mid-flight. Nice work.'],
  clean: ['Five clean ones in a row! Don\'t let us spoil it.'],
  framing: ['You found the real problem at the last place, I hear.'],
  discovery: ['Good Listener, eh? I\'ll try to remember everything, then.', 'They say you ask the right questions.'],
  judge: ['You checked the judge itself? I like that.'],
  selfaware: ['Clear Eyes. I could use a pair of those.'],
  comeback: ['Turned It Round. That one takes guts.'],
  allround: ['An all-rounder! Do you do birthdays too?'],
  hard: ['You got through tier five? Sit down, tell me everything.'],
  works: ['Master drafter! My desk could use a redesign.'],
  spire: ['You climbed the whole Spire? My knees hurt thinking about it.'],
};
const HAT_SAY = { trailhat: 'Off on an expedition?', captain: 'Aye aye, captain.', tophat: 'Very grand. Is there a show tonight?', capecoat: 'Are you on a case?', blueprint: 'I can see the floor plan on your coat.', masterrobe: 'Are those real gold stars?', goggles: 'Doing some welding later?', cratepack: 'Need a hand with those crates?', banner: 'What are we celebrating?', magnifier: 'Did you lose something?', scooter: 'Ring the bell when you come round the corner!', crown: 'Nice crown. Should I bow?', hardhat: 'Expecting falling bricks?', laurel: 'Laurels! Very classical.', wizard: 'Love the robe. Is it for the magic or the pockets?', chicken: 'Is... is that a chicken with a lanyard?', robot: 'You\'re the most polite robot I\'ve met.', hoverboard: 'Does that thing need a licence?', skateboard: 'Mind the paving, it\'s new.', cape: 'Great cape. Watch the tram doors.', jetpack: 'Please don\'t light that near the trees.', tuxedo: 'Somebody has a board meeting.' };
let lastSaid = '';
/**
 * A line someone might say about what you're wearing, or null. chance: how often (0 to 1). Never the same line twice
 * running. worn: what is worn ({hat, back, ride, avatar, top...}). r: a random function, for tests.
 */
export function noticeLine({ chance = 0.15, worn = {}, r = Math.random } = {}) {
  if (r() >= chance) return null;
  const pool = pinned().flatMap(id => SAY[id] || (id.startsWith('d_') ? [`Every company in ${medalById(id).district}? Every one?`] : []));
  for (const id of Object.values(worn || {})) if (HAT_SAY[id]) pool.push(HAT_SAY[id]);
  const left = pool.filter(l => l !== lastSaid); if (!left.length) return null;
  return (lastSaid = left[Math.floor(r() * left.length) % left.length]);
}

const fns = new Set();
/** fn(newMedals) when a medal is earned, pinned or taken off (an empty list for the last two). */
export function onMedals(fn) { fns.add(fn); return () => fns.delete(fn); }
function tell(items) { for (const fn of fns) { try { fn(items); } catch (e) { console.error(e); } } }
