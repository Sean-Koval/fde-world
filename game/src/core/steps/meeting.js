// The meeting with the executive: 120 words for the whole of it, and they interrupt. No DOM.
import { rx, jargonIn, words, firstName, digits, NUM } from '../text.js';
import { seededOrder } from '../shuffle.js';
import { senseOf } from '../sense.js';

export const WORDS = 120, TURNS = 3; // the opening answer and up to two interruptions
export const said = t => t.map(x => x.say).filter(Boolean).join(' ').trim();
export const hit = (re, t) => { const r = rx(String(re).replace(/<number>/g, NUM)); return r.test(t) || r.test(digits(t)); };
export const answered = (sc, t) => { const kw = (sc.executive || {}).answer_kw || []; return !kw.length || kw.every(k => hit(k, t)); };
// One of a pool by the round's own seed; k picks the next one along, so a pool longer than the meeting never repeats.
export const from = (l, sc, R, key, k = 0) => l[seededOrder(l.length, `${sc.id}:${(R || {}).started}:${key}`)[k % l.length]];
// Words that say something: noise typed into the meeting never counts as an answer. A plain "no" is short, not noise.
export const clear = (sc, t) => /^\W*(yes|no|yep|yeah|nope|okay|ok|sure)\W*$/i.test(t || '') || senseOf(t, 'long', { sc }).ok;
// The question the meeting opened with, in its two halves when it has two and the case has an answer for each.
const opening = sc => {
  const ex = sc.executive || {}, l = String(ex.opener || '').match(/[^.?!]+\?/g), kw = ex.answer_kw || [], q = l ? l[l.length - 1].trim() : 'Why should I say yes?', two = q.split(/,? and (?=(?:what|when|why|how|where|who|will|do|does|which)\b)/);
  return two.length === 2 && kw.length === 2 ? { two, kw } : { q };
};
// The way back to it: the half that is still open, or all of it.
const backTo = (sc, all) => {
  const o = opening(sc), t = o.two ? o.two[hit(o.kw[0], all) ? 1 : 0].replace(/\?$/, '') + '?' : o.q; return [o.two && o.kw.some(k => hit(k, all)) ? HALF : OPEN, t[0].toUpperCase() + t.slice(1)];
};
const AGAIN = {
  number: ['Just the number. What is it?', 'Give me one number. Roughly is fine.', 'How much, or how many? A rough figure will do.', 'So what\'s the figure?'],
  people: ['What do my people do, and what does the software do?', 'Which part is my people, and which part is the machine?', 'Who does what? My people, or the machine?', 'So where do my people come in?'],
  when: ['So when? A week or a month will do.', 'What do I see, and when?', 'When? Just give me a date.', 'When do I see it?'],
  risk: ['And when it\'s wrong? What happens then?', 'Suppose it gets one wrong. What then?', 'It will be wrong one day. What happens?', 'What stops a bad one?'],
  jargon: ['Plain words, please. What is it?', 'Say it without the tech words.', 'What does it do? In plain words.', 'Try that again in everyday words.'],
};
const OPEN = ['I still don\'t have my answer.', 'You haven\'t answered me yet.', 'My question is still open.', 'Let me ask that again.'];
const HALF = ['I asked two things.', 'You still owe me the other half.', 'There was a second half to that.', 'That\'s one half of it.'];
const same = (a, b) => (String(a).match(/[^.?!]{12,}\?/g) || []).some(q => String(b).includes(q.trim()));
// Whether what they said last met what was asked. The opening answer is measured against the opening question.
export function metLast(sc, turns) {
  const t = turns[turns.length - 1], heard = l => said(l.filter(x => clear(sc, x.say))), all = heard(turns), o = opening(sc), a = ((sc.steps && sc.steps.exec) || []).find(x => x.about === t.about); if (!clear(sc, t.say)) return false;
  if (t.about === 'answer' && o.two) return hit(o.kw[hit(o.kw[0], heard(turns.slice(0, -1))) ? 1 : 0], all); // the half they asked for again
  return t.about === 'jargon' ? !jargonIn(t.say, '').length && words(t.say) >= 3 : a ? hit(a.ok_re, all) : !t.about || t.about === 'answer' ? answered(sc, all) : true;
}
// What they say next, given everything said so far: { about, t } or null when they have heard enough. An answer that goes
// around the question gets the same question once more, in fewer words.
export function nextAsk(sc, R, turns, allow = '') {
  if (turns.length >= TURNS) return null; const last = turns[turns.length - 1], all = said(turns.filter(t => clear(sc, t.say))), was = turns.map(t => t.about), ex = sc.executive || {}, asks = (sc.steps && sc.steps.exec) || [], short = k => from(AGAIN[k], sc, R, 'again:' + k, turns.length);
  const j = clear(sc, last.say) ? jargonIn(last.say, allow) : []; if (j.length && !was.includes('jargon')) return { about: 'jargon', t: `Stop there. What's "${j[0]}"?` };
  if (AGAIN[last.about] && was.filter(x => x === last.about).length === 1 && !metLast(sc, turns)) return { about: last.about, t: short(last.about) };
  if (sc.pressure && sc.pressure.push && !was.includes('push')) return { about: 'push', t: sc.pressure.push };
  if (!answered(sc, all) && !was.includes('answer')) { const [lead, q] = backTo(sc, all); return { about: 'answer', t: `${from(lead, sc, R, 'open')} ${q}` }; }
  const heard = `${ex.opener} ${turns.map(t => t.ask || '').join(' ')}`, pick = l => { const a = l[seededOrder(l.length, `${sc.id}:${R.started}:x`)[0]]; return { about: a.about, t: same(a.t, heard) && AGAIN[a.about] ? short(a.about) : a.t }; };
  const open = asks.filter(a => !was.includes(a.about) && !hit(a.ok_re, all)); if (open.length) return pick(open);
  const risk = asks.find(a => a.about === 'risk' && !was.includes('risk')); return turns.length < 2 && risk ? pick([risk]) : null;
}
// How the meeting went: what the first answer already covered, and whether each interruption was met. A turn marked void
// held words that said nothing (core/steps/sensework.js), so whatever they asked wasn't met.
export function readMeeting(sc, w) {
  const T = w.exec.turns.filter(t => t.void || String(t.say || '').trim()); if (!T.length || !w.done.exec) return null; const asks = (sc.steps && sc.steps.exec) || [], first = T[0].say, all = said(T);
  const cover = t => { if (!String(t || '').trim()) return 0; const l = [answered(sc, t), ...asks.map(a => hit(a.ok_re, t))]; return l.filter(Boolean).length / l.length; };
  const met = T.slice(1).filter(t => t.ask).map(t => { const a = asks.find(x => x.about === t.about); if (t.void) return false; return t.about === 'jargon' ? jargonIn(t.say, '').length === 0 && words(t.say) >= 3 : t.about === 'answer' ? answered(sc, all) : a ? hit(a.ok_re, t.say) : words(t.say) >= 8; });
  return { first: cover(first), all: cover(all), met: met.length ? met.filter(Boolean).length / met.length : 1, asks: T.length - 1, open: asks.filter(a => !hit(a.ok_re, all)).map(a => a.about) };
}
// After the note about the slip, the one thing they write back about. parts: badScore's.
const SLIP = {
  hid: from => [`${from} just told me something different. What moved?`, `That isn't what ${from} told me five minutes ago. What changed?`, `I just had ${from} on the phone. Is there something you haven't told me?`],
  blame: () => ['I didn\'t ask whose fault it is. What do we do now?', 'I\'ll deal with them later. What happens next?', 'Leave the who. What are you doing about it?'],
  date: () => ['So when do I actually get it?', 'Give me a date I can put in front of people.', 'What day should I tell my team?'],
  cause: () => ['What caused it?', 'Why did this happen now?', 'What went wrong, in one line?'],
  options: () => ['Is waiting the only way, or do I have a choice?', 'What are my choices here, and what does each one cost me?', 'Suppose I don\'t want to wait. What could we do?'],
  ask: () => ['What do you need from me, and by when?', 'So what are you asking me to do?', 'What happens if I say nothing to this?'],
};
export function badAsk(sc, r, seed = '') {
  const say = k => { const l = SLIP[k](from); return l[seededOrder(l.length, `${sc.id}:${seed}:${k}`)[0]]; };
  const p = (r && r.parts) || {}, from = sc.bad_news ? firstName((sc.cast.find(c => c.id === sc.bad_news.from) || { name: 'them' }).name) : 'them';
  if (!r || r.kind === 'blank' || r.kind === 'hid') return say('hid');
  if (p.blame) return say('blame'); if (p.date === false) return say('date'); if (p.cause === false) return say('cause');
  if (p.options === false || p.cost === false) return say('options'); if (p.ask === false || p.own === false) return say('ask'); return null;
}
