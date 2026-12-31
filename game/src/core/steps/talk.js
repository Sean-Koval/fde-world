// What the executive says back in the meeting: a few words that show they heard the last answer, and a goodbye that fits
// how it went. Feedback only, nothing here feeds a score. A quote is a bit of the player's own sentence, never made up,
// never noise. No DOM.
import { jargonIn, words, NUM } from '../text.js';
import { senseOf, badPairs, mashToken, stripBait, JOIN } from '../sense.js';
import { hit, answered, clear, from, metLast, nextAsk } from './meeting.js';

/* ---- a bit of what they said ---- */
const MON = 'january|february|march|april|may|june|july|august|september|october|november|december', DAY = 'monday|tuesday|wednesday|thursday|friday';
const ANCHOR = { number: new RegExp(`(\\$ ?)?\\d[\\d,.]*|${NUM}`, 'gi'), when: new RegExp(`\\b(${MON}|${DAY}|weeks?|months?|days?|terms?|quarters?|semesters?|spring|summer|fall|storm|today|tomorrow|overnight)\\b`, 'gi') };
const LEFT = /^(about|around|roughly|nearly|almost|over|under|only|just|up|to|by|in|within|before|after|until|from|inside|the|next|this|first|second|last|every|a|an|one|two|three|four|five|six|seven|eight|nine|ten|twelve|half|out|of|end|at|least|more|than|less|same|\d+|per|early|late|mid)$/i;
const STOP = /^(that|which|who|because|if|when|is|are|was|will|would|can|could|should|we|you|they|it|so|and|but|or|while|until|since|where|then|instead|what|what's|how|why|with|without|to|for|asking|goes|go)$/i;
const HANG = /^(a|an|the|of|to|in|on|at|by|for|with|from|into|and|or|but|as|than|per|your|our|their|my|its|his|her|every|any|no|not|is|are|was|be|that|this|who|which|only|still|never|will|can|before|after|until|each|all|some|same|already|now|just|also)$/i;
const CUT = /^(before|after|from|when|until|who|which|because|if|instead|unless)$/i, OLD = /\b(instead of|rather than|from|not|than)( the| about)?$/i;
const clean = w => w.replace(/^[^\w$]+|[^\w%]+$/g, ''), cap = s => s && s[0].toUpperCase() + s.slice(1);
// The clauses of an answer, each as its words: whole marks one that is the full sentence, maybe one that hangs on an "if"
// or on a short piece before it.
function clauses(t) {
  const out = [];
  for (const s of String(t).split(/[.!?;]+(?=\s|$)|\n+/)) { const c = s.split(/[,:()"“”]+(?=\s|$)|\s[-–—]+\s|[—–"“”(]|\s+(?=(?:and|but|because|so|while|which)\s)/).map(x => x.trim()).filter(Boolean); c.forEach((x, i) => out.push({ w: x.split(/\s+/), whole: c.length === 1, maybe: (i > 0 && c[i - 1].split(/\s+/).length < 3) || /^(\w+ )?(if|unless|when)\b/i.test(i ? c[i - 1] : '') || /^((and|but|so|or) )?(if|unless|what|how|why|where|when|neither|nor|did|does|do|is|are)\b/i.test(x) })); }
  return out;
}
const reads = q => { const w = q.split(' '); return w.length >= 2 && w.length <= 7 && !/["“”—–<>{}[\]|\\]/.test(q) && !badPairs(q) && !jargonIn(q, '').length && !w.some(x => mashToken(clean(x).toLowerCase().replace(/[’']/g, ''))) && w.some(x => !JOIN.has(x.toLowerCase())); };
const tidy = (w, end) => { let l = w.slice(); while (!end && l.length && HANG.test(clean(l[l.length - 1]))) l.pop(); while (l.length && /^(and|but|so|or|because|while|which|then|of|than|out|to|end|why)$/i.test(l[0])) l.shift(); return l; };
// Those words as a quote, or '' when they don't stand on their own. A whole sentence of more than three words loses its first small word or isn't quoted.
const done = (w, c, end) => { let l = tidy(w, end); if (c.whole && l.length === c.w.length && l.length > 3) l = /^(the|your|our|my|yes|no|a|an)$/i.test(clean(l[0])) ? l.slice(1) : []; const q = cap(clean(l.join(' '))); return q && reads(q) ? q : ''; };
// A figure or a date with the few words around it.
function around(c, i, kind) {
  let a = i, b = i + 1; const max = kind === 'when' ? 1 : 4, one = clean(c.w[i]); while (a > 0 && i - a < 3 && LEFT.test(clean(c.w[a - 1]))) a--;
  if (kind === 'number' && (OLD.test(c.w.slice(0, i).join(' ')) || (/^one$/i.test(one) && !/^(in|out|day|week|month|hour|year)$/i.test(clean(c.w[i + 1] || ''))))) return ''; // how it is today, or "one" that counts nothing
  while (b < c.w.length && b - i <= max && (kind === 'when' ? /^(\d+|one|two|three|four|five|six|eight|ten)$/i.test(clean(c.w[b])) : !STOP.test(clean(c.w[b])))) b++;
  if (kind === 'when' && !/^(by|in|within|before|after|until|from|inside|next|this|first|last|early|late|mid|\d+|a|one|two|three|four|five|six|eight|ten)$/i.test(clean(c.w[a]))) return '';
  const q = done(c.w.slice(Math.max(a, b - 7), b), c); return kind === 'number' && (!hit(NUM, q) || !(/\$/.test(q) || q.split(' ').some(x => /[a-z]{3}/i.test(x) && !LEFT.test(x)))) ? '' : q;
}
// Every figure or date in t that stands on its own, the ones that say what changes first.
function figures(t, kind, re) {
  const l = []; for (const c of clauses(t)) for (let i = 0; i < c.w.length; i++) { if (!(clean(c.w[i]).match(ANCHOR[kind]) || []).length || (re && !hit(re, c.w.slice(Math.max(0, i - 6), i + 9).join(' ')))) continue; const q = around(c, i, kind); if (q) l.push({ q, up: /\b(fewer|more|less|down to|back|sav\w+|cut|drop\w*|expect|within|under|faster|sooner|early|earlier)\b/i.test(c.w.join(' ')) ? 1 : 0 }); } return l.sort((x, y) => y.up - x.up).map(x => x.q);
}
// The bit of t that matched re, on the topic asked about; '' when nothing in it stands on its own.
export function quoteOf(t, re, kind) {
  if (ANCHOR[kind]) return figures(t, kind, kind === 'number' ? re : null)[0] || '';
  for (const c of clauses(t)) {
    const s = c.w.join(' '); if (c.maybe || !hit(re, s)) continue; if (c.w.length <= 7) { const q = done(c.w, c, true); if (q) return q; continue; }
    const n = c.w.findIndex((x, i) => i >= 4 && CUT.test(clean(x))), w = c.w.slice(0, n); if (n < 0 || n > 7 || !hit(re, w.join(' '))) continue; const q = done(w, c); if (q) return q; // the start of a long clause, up to where it could have stopped
  }
  return '';
}
const sound = (sc, t) => clear(sc, t) && senseOf(t, 'long', { sc }).ok && !badPairs(t) && !stripBait(String(t)).hit;
// The best bits of one answer, the topic asked about first: [{ about, q }].
function bits(sc, say, about) {
  if (!sound(sc, say)) return []; const asks = (sc.steps && sc.steps.exec) || [], kw = (sc.executive || {}).answer_kw || [], l = [];
  for (const k of [about, 'number', 'when', 'people', 'answer', 'risk']) { if (l.some(x => x.about === k)) continue; const a = asks.find(x => x.about === k), re = k === 'answer' ? kw : a && hit(a.ok_re, say) ? [a.ok_re] : []; for (const r of re) { const q = quoteOf(say, String(r).replace(/<number>/g, NUM), k); if (q) { l.push({ about: k, q }); break; } } }
  return l;
}

/* ---- the lines ---- */
const MET = {
  number: q => [`"${q}." I can repeat that.`, `"${q}." Good, I'll hold you to it.`, `"${q}." I'm writing that down.`, `"${q}." That's a number I can use.`],
  when: q => [`"${q}." I'll put that in my calendar.`, `"${q}." All right, I'll be looking.`, `"${q}." Good. I can plan around that.`, `"${q}." Then that's what I'll tell people.`],
  people: q => [`"${q}." Good. My people will ask me that.`, `"${q}." I can say that out loud.`, `"${q}." Fine. Then I know who to call.`, `"${q}." That's how I'd want it.`],
  risk: q => [`"${q}." Okay. That was my worry.`, `"${q}." Good. You've thought about it.`, `"${q}." I can live with that.`, `"${q}." All right, that helps.`],
  answer: q => [`"${q}." Okay, I heard that.`, `"${q}." I'm with you so far.`, `"${q}." That much is clear.`, `"${q}." Go on, I'm listening.`],
};
const SAID = {
  met: ['Okay, that\'s clear.', 'Right. Got it.', 'Good. I follow you.', 'All right, I can work with that.'],
  round: ['That\'s not what I asked.', 'That wasn\'t my question.', 'I asked you something else.', 'You went around that one.'],
  near: ['That\'s not quite what I asked.', 'Useful, but it isn\'t what I asked.', 'Close, but my question was something else.', 'Okay, that\'s part of it.'],
  brief: ['Is that all?', 'That\'s a bit short.', 'I need more than that.', 'You\'ll have to say more.'],
  lost: ['Sorry, I didn\'t follow that.', 'I didn\'t catch any of that.', 'You lost me there.', 'I can\'t make sense of that.'],
  twice: ['You said that already.', 'That\'s the same answer again.', 'I heard that the first time.', 'You\'re repeating yourself.'],
  plain: ['Better. Now I follow.', 'Thank you. That I understand.', 'There, that makes sense.', 'Good. That\'s how I\'d say it.'],
  push: ['Okay. I hear you.', 'Fine. I had to ask.', 'All right. I\'ll think about that.', 'Okay. I wanted to hear it from you.'],
};
const NEED = { number: 'a number', people: 'an answer on who does what', when: 'a date', risk: 'a plan for mistakes', answer: 'an answer to my question', jargon: 'it in plain words' };
const BYE = {
  took: q => [`I'm taking "${q}" back with me. Send me one page on it.`, `Thank you. I'll be repeating "${q}." Come back next week and show me.`, `"${q}" is what I'll tell people. Book half an hour with my team.`, `What I'll remember is "${q}." Call me if that changes.`],
  good: () => ['I can explain this to my own people now. Send me one page on it.', 'That\'s enough for me. Book half an hour with my team this week.', 'Thank you, I have what I need. Come back next week and show me.', 'Good talk. Get started, and call me if something slips.'],
  part: (q, n) => [`I have "${q}." I still need ${n}. Send it by Friday.`, `I can use "${q}." I'm still missing ${n}. Call me tomorrow.`, `"${q}" is a start. Now get me ${n} this week.`, `I'll keep "${q}." Write to me tonight with ${n}.`],
  open: (q, n) => [`We'll stop there. I still don't have ${n}. Send it tomorrow.`, `I'm leaving without ${n}. Write it down for me tonight.`, `I have to go, and I'm missing ${n}. Try me again Thursday.`, `I came for ${n}, and I don't have it. Call me tomorrow.`],
};
const flat = t => String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
// The reply to the last answer. { ask, nod, bye, land }: the next question or null, the few words before it, the goodbye if
// this is the end, and how the answer landed (good, mixed, weak) for their face. Lines come from pools by the round's seed.
export function reply(sc, R, turns, allow = '') {
  const ask = nextAsk(sc, R, turns, allow), t = turns[turns.length - 1], k = turns.length - 1, about = t.about || 'answer', met = metLast(sc, turns), asks = (sc.steps && sc.steps.exec) || [];
  const line = (key, l) => from(l, sc, R, key, k), again = k > 0 && turns.slice(0, k).some(x => flat(x.say) === flat(t.say));
  const gone = asks.length ? missing(sc, turns, asks) : null, best = turns.map(x => bits(sc, x.say, 'number').filter(b => b.about === 'number' || b.about === 'when')[0]).filter(Boolean).sort((a, b) => (b.about === 'number') - (a.about === 'number'))[0], bq = best ? best.q : '';
  const need = gone === 'number' && turns.some(x => hit(NUM, x.say)) ? 'that number' : NEED[gone]; // they gave a number, only not the one asked for
  const bye = from(gone ? (bq && gone !== 'answer' ? BYE.part(bq, need) : BYE.open('', need)) : bq ? BYE.took(bq) : BYE.good(), sc, R, 'bye');
  const off = () => { const near = [...asks.map(a => a.ok_re), ...((sc.executive || {}).answer_kw || [])].some(re => hit(re, t.say)); if (near) land = 'mixed'; return near ? line('near', SAID.near) : line('round', SAID.round); }; // it touches the case, or it doesn't
  let nod = '', land = met ? 'good' : 'weak'; const b = again ? null : bits(sc, t.say, about).find(x => ask || !bq || !ANCHOR[x.about]), own = b && MET[b.about](b.q);
  if (!clear(sc, t.say)) nod = line('lost', SAID.lost);
  else if (ask && ask.about === 'jargon' && t.about !== 'jargon') land = 'mixed'; // "Stop there" says it
  else if (again && !(met && k > 1)) nod = line('twice', SAID.twice);
  else if (t.about === 'push') { nod = line('push', SAID.push); land = words(t.say) >= 8 ? 'mixed' : 'weak'; }
  else if (t.about === 'jargon') nod = met ? line('plain', SAID.plain) : line('round', SAID.round);
  else if (met) nod = own ? line(b.about, own) : line('met', SAID.met);
  else if (words(t.say) < 3) nod = line('brief', SAID.brief);
  else if (!t.about) { if (b) { nod = line('answer', MET.answer(b.q)); land = 'mixed'; } else if (!ask || ask.about !== 'answer') nod = off(); }
  else nod = off();
  return { ask, nod, bye, land };
}
// What they leave without: something they asked and never got, then the opening question, then the first thing nobody raised
// when two or more are open. null when they have enough.
function missing(sc, turns, asks) {
  const ok = turns.filter(x => clear(sc, x.say)), all = ok.map(x => x.say).join(' '), open = asks.filter(a => !hit(a.ok_re, all)).map(a => a.about), asked = open.find(a => turns.some(t => t.about === a));
  return asked || (!answered(sc, all) ? 'answer' : open.length > 1 ? open[0] : null);
}

/* ---- the note about the slip ---- */
const READ = { got: q => [`"${q}." All right. I'll tell my people today.`, `"${q}." I don't like it, but I can plan for it.`, `"${q}." Better from you now than from someone else later.`, `"${q}." Okay. You'll have my answer in time.`],
  plain: ['I\'ve read it. Thank you for telling me now.', 'Got your note. Better now than later.', 'Read it. We\'ll start with that when you come in.', 'Thank you. That\'s how I like to hear it.'] };
export function badNod(sc, R, note) {
  const bn = sc.bad_news || {}, q = bn.slip_re && sound(sc, note) ? slipQuote(bn.slip_re, note) : ''; return from(q ? READ.got(q) : READ.plain, sc, R, 'note');
}
function slipQuote(re, t) { for (const c of clauses(t)) { const i = c.w.findIndex((_, i) => hit(re, c.w.slice(i, i + 3).join(' ')) && !hit(re, c.w.slice(i + 1, i + 4).join(' '))); if (i < 0) continue; let b = i + 1; while (b < c.w.length && !hit(re, c.w.slice(i, b).join(' '))) b++; if (/^late(r)?$/i.test(clean(c.w[b] || ''))) b++; const q = done(c.w.slice(i, b), { w: c.w, whole: false }, true); if (q) return q; } return ''; }
