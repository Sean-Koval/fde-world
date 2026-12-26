// The meeting with the executive: 120 words for the whole of it, and they interrupt. No DOM.
import { rx, jargonIn, words, firstName, digits, NUM } from '../text.js';
import { seededOrder } from '../shuffle.js';

export const WORDS = 120, TURNS = 3; // the opening answer and up to two interruptions
export const said = t => t.map(x => x.say).filter(Boolean).join(' ').trim();
const hit = (re, t) => { const r = rx(String(re).replace(/<number>/g, NUM)); return r.test(t) || r.test(digits(t)); };
export const answered = (sc, t) => { const kw = (sc.executive || {}).answer_kw || []; return !kw.length || kw.every(k => hit(k, t)); };
const lastQ = o => { const q = String(o || '').match(/[^.?!]+\?/g); return q ? q[q.length - 1].trim() : 'why should I say yes?'; };
// What they say next, given everything said so far: { about, t } or null when they have heard enough.
export function nextAsk(sc, R, turns, allow = '') {
  if (turns.length >= TURNS) return null; const all = said(turns), was = turns.map(t => t.about), ex = sc.executive || {}, asks = (sc.steps && sc.steps.exec) || [];
  const j = jargonIn(turns[turns.length - 1].say, allow); if (j.length && !was.includes('jargon')) return { about: 'jargon', t: `Stop there. What's "${j[0]}"?` };
  if (sc.pressure && sc.pressure.push && !was.includes('push')) return { about: 'push', t: sc.pressure.push };
  if (!answered(sc, all) && !was.includes('answer')) return { about: 'answer', t: `I still don't have my answer. ${lastQ(ex.opener)}` };
  const open = asks.filter(a => !was.includes(a.about) && !hit(a.ok_re, all)); if (open.length) return pick(open, sc, R);
  const risk = asks.find(a => a.about === 'risk' && !was.includes('risk')); return turns.length < 2 && risk ? { about: 'risk', t: risk.t } : null;
}
const pick = (l, sc, R) => { const a = l[seededOrder(l.length, `${sc.id}:${R.started}:x`)[0]]; return { about: a.about, t: a.t }; };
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
