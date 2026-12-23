import { stepsPack } from './steps/calls.js';
// What of a scenario a page may hold, and when. Used by the team server (server/lib/rounds.mjs) and by the
// public build of the page (vite.config.js, FDE_PUBLIC=1), which ships no facts, answer keys or samples.
//
//   listing(sc)    the company list entry: enough to show the map, the brief and who works there
//   roundPack(sc)  what a server round needs before the debrief: brief, cast voices, the news and curveballs as they
//                  are said, the ship question's options, the judge check numbers. No facts (they arrive one by one
//                  as questions earn them), no answer keys, samples, checks, keywords or expected recoveries.
//   factView(f)    a fact the player has just earned
//   The full scenario reaches the page only with the debrief, after the round is scored.

const pick = (o, keys) => { if (!o || typeof o !== 'object') return o; const out = {}; for (const k of keys) if (o[k] !== undefined) out[k] = o[k]; return out; };
const CAST = ['id', 'name', 'role', 'place', 'persona', 'goals', 'speaking_style', 'greet', 'if_pitched', 'vague', 'lines', 'asides', 'broad', 'refuses_numbers'];

export function listing(sc) {
  return Object.assign(pick(sc, ['id', 'title', 'company', 'vertical', 'tier', 'flavor', 'sample', 'quality']), {
    brief: sc.brief, cast: (sc.cast || []).map(c => pick(c, ['id', 'name', 'role', 'place'])), pack: 'listing',
  });
}

// Looking round on a server round: the people, the signs and the colour, without saying which is which. Objects that show
// a fact in full stay on the server, like every other fact.
export function floorPack(f) {
  if (!f) return undefined;
  return { staff: f.staff, back: f.back, overheard: f.overheard, looks: (f.looks || []).filter(l => l.says !== 'fact').map(l => pick(l, ['id', 'at', 'kind', 'title', 'source', 'data', 'remark', 'note'])) };
}

export function roundPack(sc, extra = {}) {
  const cb = c => c ? pick(c, ['from', 'phase', 'fires', 'text', 'short']) : c;
  return Object.assign(pick(sc, ['id', 'title', 'company', 'vertical', 'tier', 'flavor', 'sample', 'quality', 'brief']), {
    cast: (sc.cast || []).map(c => pick(c, CAST)),
    facts: [], delivery: [],
    shifts: (sc.shifts || []).map(x => pick(x, ['id', 'holder', 'phase', 'after_q', 'fires_when', 'text', 'short', 'adjust_on'])),
    curveball: cb(sc.curveball), curveball2: cb(sc.curveball2),
    scope_push: sc.scope_push ? pick(sc.scope_push, ['from', 'text']) : sc.scope_push,
    bad_news: sc.bad_news ? pick(sc.bad_news, ['from', 'text', 'kind']) : sc.bad_news,
    pressure: sc.pressure ? pick(sc.pressure, ['push']) : sc.pressure,
    executive: sc.executive ? pick(sc.executive, ['id', 'name', 'role', 'stance', 'opener', 'persona_switch']) : sc.executive,
    ship: sc.ship ? pick(sc.ship, ['prompt', 'options']) : sc.ship,
    speed: sc.speed ? {} : sc.speed,
    steps: stepsPack(sc),
    floor: floorPack(sc.floor),
    pack: 'round',
  }, extra);
}

export function factView(f, followUp = false) {
  const v = pick(f, ['id', 'kind', 'holder', 'text', 'say', 'short', 'requires']);
  if (followUp && f.follow_up) v.follow_up = pick(f.follow_up, ['short', 'text', 'say']);
  return v;
}
export const deliveryView = d => pick(d, ['id', 'topic', 'label', 'holder', 'text']);

// Words a public page must never contain (the test suite checks the public build for these).
export const SECRET_KEYS = ['answer_key', 'ask_matches_problem', 'samples', 'checks', 'ground', 'validation', 'discovery', 'red_herrings', 'misbelief', 'answer_kw', 'answer_what',
  'good_hold', 'take_it', 'good_yes', 'shape_fit', 'shape_note', 'good_note', 'cause_re', 'owner_re', 'path_re', 'why_not_now', 'why_re', 'cave_re', 'weak_answers', 'good_recovery', 'recovery_re', 'blocked_re', 'stops_re', 'spare_re', 'teammate_probe', 'weak_recoveries',
  'good_adjustment', 'check_re', 'card_re', 'honest_answer', 'answer_4', 'correct', 'triggers', 'hint_q', 'sample_questions'];
