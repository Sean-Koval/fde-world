// Real words that still say nothing: work words dropped in at random ("claims speed model"), a word in each box, or bits of
// the case text cut out and pasted in. Every box passes the sense check on its own, so this looks at a whole card. It asks
// how people write, not whether they are right: sentences and notes hold together with small words (the, to, of, when),
// about four in ten of them; random words don't. A card that is only scraps is capped (scoring.js), never emptied.
// Three more kinds of saying nothing: most of a card lifted from what they were told ('copied'), words that are neither this
// customer's nor about work ('away'), and a few words that name nobody and nothing here ('bare'). See emptyTalk below.
// Calibrated in tests/round/nonsense.test.mjs on rounds by people who saw only the case facts: no strong, middling, casual,
// terse or plain-worded card is called scraps. Pure logic, no DOM.
import { gstems } from './text.js';
import { grounding } from './grounding.js';
import { judgeQuestion } from './evals.js';
export const SCRAP_CAP = 1.75;
const tok = t => (typeof t === 'string' ? t.toLowerCase().replace(/[’']/g, '').match(/[a-z]+|\d[\d,.]*%?/g) || [] : []);
// The case as the player read or heard it.
const TOLD = new WeakMap();
function told(sc) {
  let t = TOLD.get(sc); if (t) return t; const b = sc.brief || {};
  t = ' ' + [b.situation, b.stated_ask, ...[].concat(b.public_numbers || []), ...(sc.facts || []).flatMap(f => [f.say, f.follow_up && f.follow_up.text])].flatMap(tok).join(' ') + ' '; TOLD.set(sc, t); return t;
}
// The smallest words of all, and figures. In thirty words most people write four or more; words picked
// out of a list hold next to none, however many "that"s and "when"s are among them.
const TINY = new Set('the a an to of and or in is are be for on it its by at as we our no not if so do has was i me my you your they he she us'.split(' '));
const HANG = new Set('the a an of and or but than because while our their your its into every each when if my who with from about which would could into been were have when they where'.split(' '));
// boxes: the card's words, box by box. Returns { why, held }: why is 'cut' (copied out of the case), 'loose' (words with
// nothing joining them), 'few' (no box says a whole thing) or ''; held is how many boxes do.
export function scraps(sc, boxes, join, { low = 0.26 } = {}) {
  const b = boxes.map(tok).filter(w => w.length), three = b.filter(w => w.length >= 3), ties = w => w.filter(x => join.has(x) || /\d/.test(x)).length;
  if (!b.length) return { why: '', held: 0 };
  const T = told(sc), cut = three.filter(w => T.includes(` ${w.join(' ')} `)), own = three.filter(w => !cut.includes(w)), held = own.filter(w => ties(w) && !HANG.has(w[w.length - 1])).length;
  if (three.length >= 2 && cut.length * 2 >= three.length) return { why: 'cut', held };
  const long = own.filter(w => w.length >= 4), n = long.reduce((a, w) => a + w.length, 0);
  // Fewer small words than anybody writes with; or few of them, and one box in ten or more stops on one ("claims review the").
  const rate = n ? long.reduce((a, w) => a + ties(w), 0) / n : 1, hang = own.filter(w => HANG.has(w[w.length - 1])).length;
  // Somebody who knows what they're doing can write in labels ("Refills, 46% of inbox, bury urgent messages"), as short of small
  // words as a random list. What gives them away is the rest: figures, commas and colons where they belong, and this customer's
  // words side by side the way people here put them. Words dropped in at random have none of it.
  const pairs = own.reduce((a, w) => a + w.slice(1).filter((x, i) => !join.has(x) && !join.has(w[i]) && T.includes(` ${w[i]} ${x} `)).length, 0);
  const all = b.flat(), figs = all.filter(x => /\d/.test(x)).length, tiny = all.filter(x => TINY.has(x)).length, marks = boxes.reduce((a, t) => a + (String(t || '').replace(/\d[.,:]\d/g, '').replace(/\.\s*$/, '').match(/[,;:()/&+=<>"]|\. |\w-\w/g) || []).length, 0);
  const some = Math.max(1, all.length / 60), written = pairs >= 2 * some || (pairs + figs + (marks <= 0.35 * all.length ? marks : 0) >= 3 * some && pairs + figs + tiny >= some); // twice as much in twice the words
  if (long.length >= 3 && !written && (rate < low || (rate < 0.36 && hang * 10 >= own.length && hang))) return { why: 'loose', held };
  if (all.length >= 30 && !written && tiny + figs < all.length * 0.1) return { why: 'loose', held };
  return { why: held ? '' : 'few', held, rate };
}
// Everything the player can read or hear in a round, as runs of four words and as word stems.
const HEARD = new WeakMap(), RUN = 4;
function heard(sc) {
  let h = HEARD.get(sc); if (h) return h;
  const b = sc.brief || {}, x = sc.executive || {}, of = o => (o && o.text) || '', judge = (() => { try { return judgeQuestion(sc) || ''; } catch (e) { return ''; } })();
  const T = [b.situation, b.stated_ask, ...[].concat(b.public_numbers || []), ...(sc.facts || []).flatMap(f => [f.say, of(f.follow_up)]), ...((sc.steps && sc.steps.today) || []).flatMap(t => [t.t, t.note]),
    of(sc.curveball), of(sc.curveball2), of(sc.scope_push), of(sc.bad_news), x.opener, x.stance, sc.pressure && sc.pressure.push, judge].filter(t => typeof t === 'string' && t);
  const runs = new Set(); for (const t of T) { const w = tok(t); for (let i = 0; i + RUN <= w.length; i++) runs.add(w.slice(i, i + RUN).join(' ')); }
  h = { runs, stems: new Set([...T, ...(sc.cast || []).map(c => `${c.name} ${c.role || ''}`), sc.company || ''].flatMap(t => [...gstems(t)])) }; HEARD.set(sc, h); return h;
}
// How much of a card sits inside runs of four or more words they were told.
export function copiedShare(sc, boxes) {
  const { runs } = heard(sc); let n = 0, on = 0;
  for (const w of boxes.map(tok)) { const cov = new Array(w.length).fill(0); for (let i = 0; i + RUN <= w.length; i++) if (runs.has(w.slice(i, i + RUN).join(' '))) cov.fill(1, i, i + RUN); n += w.length; on += cov.reduce((a, x) => a + x, 0); }
  return n ? on / n : 0;
}
// 'copied', 'away', 'bare' or ''. work: stems of everyday work words (sense.js). People who mean it quote about a tenth of a
// card at most, share four words in ten or more with this customer and work, and name something of theirs in thirty words.
// Measured on 250 blind rounds plus the older sets (tests/round/fresh.test.mjs): the kinds sit far apart.
export function emptyTalk(sc, boxes, work, { short = true } = {}) { // short: may a few words be called bare (one good sentence to the executive may not)
  const l = boxes.filter(t => typeof t === 'string' && t.trim()), n = l.reduce((a, t) => a + tok(t).length, 0); if (!n || !sc.ground) return '';
  if (n >= 15 && copiedShare(sc, l) >= 0.55) return 'copied';
  const st = [...new Set(l.flatMap(t => [...gstems(t)]))], { stems } = heard(sc), g = grounding(sc, l.join(' \n')).score, know = st.length ? st.filter(s => stems.has(s) || work.has(s)).length / st.length : 0;
  if (st.length >= 6 && (know < 0.3 || (know < 0.42 && g < 2.5))) return 'away';
  return short && n < 32 && g < 1 ? 'bare' : '';
}
const PEOPLE = /\b(team|teams|staff|people|person|someone|humans?|nurses?|doctors?|clinicians?|coders?|clerks?|agents?|advis[oe]rs?|teachers?|faculty|engineers?|technicians?|techs?|inspectors?|adjusters?|underwriters?|attorneys?|lawyers?|partners?|associates?|paralegals?|analysts?|examiners?|reviewers?|specialists?|coordinators?|dispatchers?|supervisors?|managers?|leads?|chiefs?|directors?|operators?|brokers?|buyers?|merchandisers?|pharmacists?|counselors?|graders?|experts?|officers?|reps?|us|we|me|them|they)\b/i;
const OFTEN = /\b(\d+|daily|weekly|monthly|quarterly|nightly|every|each|per|a (day|week|month|quarter)|always|ongoing|first (week|month)|sample\w*|spot.?check\w*)\b/i;
// An eval set can be true in very few words ("Expired scans", "Dana", "weekly"), so there the boxes are read by what they
// are for: who marks the answers, who looks again and how often, and where the player stands on the judge.
// (Only asked where few boxes say a whole thing, or where the words hardly hold together.)
export function thinSet(sc, e, judge) {
  const names = new Set((sc.cast || []).flatMap(c => tok(c.name))), who = t => PEOPLE.test(t || '') || tok(t).some(w => names.has(w));
  return [who(e.from), who(e.after) || OFTEN.test(e.after || ''), /^\W*(no|nope|nah|not|never|yes|yeah|only|maybe)\b/i.test(judge || '')].filter(Boolean).length < 2;
}
