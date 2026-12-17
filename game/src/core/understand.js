// Second-chance understanding for the scripted referee. The keyword pass in referee.js always runs first; this only
// helps when that pass found nothing useful. Everything here is deterministic word matching, no model calls.
//   stems()         words reduced to short stems, with small synonym groups mapped to one stem
//   overlapMatch()  the fact whose own words (triggers and short line) best overlap the question
//   isFollow()      "why?", "how many?", "is that normal?": a question that leans on the last answer
//   numberContext() a number quoted from the brief or from an earlier answer
import { lc } from './text.js';

const STOP = new Set(`a an the and or but if of to in on at by for with from into onto about over under than then that this
these those there here where when what which who whom whose why how is are was were be been being am do does did done
doing have has had having can could would should will shall may might must not no nor so too very just also only even
still it its they them their we us our you your i me my he she his her him one ones any some all each every both more
most much many few lot lots other another such same own as up out off again once tell walk describe show please get
gets got go goes going come comes came make makes made take takes took see look know think say says said want wants
like really actually today day days week weeks month months year years time times thing things way ways part parts bit
happen happens happened usually often typical typically currently right now new last next first general overall big
biggest main whole real stuff someone something anyone anything everything mean means whether per let lets ok okay
yes kind sort sorts kinds type types percent percentage share number numbers rate many much long work worked
working change start started else talk here person personally job role thanks`.split(/\s+/));

// Small synonym groups. Every word or phrase in a group counts as the group's first word.
const SYN = [
  ['wait', 'delay', 'stall', 'stuck', 'sit', 'sits', 'sitting', 'linger', 'queue', 'bottleneck', 'longest', 'slow', 'slower', 'slowest', 'hold up', 'held up'],
  ['unanswer', 'no response', 'never answered', 'nobody answers', 'backlog', 'fall through', 'go unanswered', 'left behind', 'ignored'],
  ['incomplet', 'need more info', 'needs more info', 'more information', 'missing info', 'missing document', 'missing documents', 'chase', 'chasing'],
  ['triage', 'order', 'choose', 'pick', 'worked first', 'work first', 'what first', 'do first', 'sequence', 'first come'],
  ['declin', 'reject', 'deny', 'denied', 'deni', 'refus', 'turn down', 'turned down'],
  ['categor', 'type', 'types', 'kind', 'kinds', 'sort', 'mix', 'breakdown', 'what sort', 'classes', 'class', 'lines'],
  ['fraud', 'scam', 'fake', 'spoof', 'phish', 'impersonat', 'forg'],
  ['approv', 'sign off', 'signs off', 'signoff', 'authoriz', 'authoris', 'final say'],
  ['unread', 'illegib', 'blurry', 'blurr', 'unclear', 'expired'],
  ['arriv', 'come in', 'comes in', 'coming in', 'receiv', 'intake', 'land', 'channel'],
  ['appetite', 'want to write', 'like to write', 'prefer to write', 'kind of business', 'type of business', 'types of business', 'line of business'],
  ['regul', 'rule', 'rules', 'requir', 'law', 'legal', 'legally', 'kyc', 'complian', 'examin', 'exam'],
  ['minut', 'per file', 'per application', 'per submission', 'per invoice', 'per day', 'spend', 'spends'],
  ['abandon', 'drop off', 'drop out', 'give up', 'quit', 'never finish'],
  ['trigger', 'why now', 'what changed', 'board', 'prompted'],
  ['match', 'three way', '3 way', 'po match', 'purchase order'],
  ['format', 'pdf', 'edi', 'paper', 'scan', 'email'],
  ['permiss', 'access', 'key', 'keys', 'credential', 'scope'],
  ['urgent', 'emergenc', 'red flag', 'risky', 'dangerous', 'clinically'],
];
const SUFFIX = ['ations', 'ation', 'ments', 'ment', 'ings', 'ing', 'ions', 'ion', 'ers', 'ies', 'ied', 'able', 'ible', 'es', 'ed', 'er', 'ly', 's'];
export function stem(w) {
  for (const s of SUFFIX) if (w.endsWith(s) && w.length - s.length >= 4) { w = w.slice(0, -s.length); break; }
  return w.slice(0, 6);
}
// Common short forms players type.
const ABBR = { apps: 'applications', app: 'application', docs: 'documents', doc: 'document', info: 'information',
  msgs: 'messages', msg: 'message', acct: 'account', accts: 'accounts', avg: 'average', reqs: 'requests', req: 'request',
  mgr: 'manager', pct: 'percent', rx: 'prescription', rxs: 'prescriptions', subs: 'submissions', inv: 'invoice',
  invs: 'invoices', hrs: 'hours', mins: 'minutes', wks: 'weeks', w: 'with', bc: 'because', thru: 'through', u: 'you', ur: 'your' };
export const expand = s => lc(s).replace(/[’']/g, '').replace(/[a-z0-9]+/g, w => ABBR[w] || w);
const toks = s => expand(s).match(/[a-z0-9]+/g) || [];

const SYNSTEM = new Map(), SYNPHRASE = [], GROUP = new Set();
for (const g of SYN) {
  const canon = stem(g[0]); GROUP.add(canon);
  for (const w of g) if (w.includes(' ')) SYNPHRASE.push([' ' + w + ' ', canon]); else SYNSTEM.set(stem(w), canon);
}
export function stems(text) {
  const out = new Set(), words = toks(text), padded = ' ' + words.join(' ') + ' ';
  for (const [ph, canon] of SYNPHRASE) if (padded.includes(ph)) out.add(canon);
  for (const w of words) {
    if (STOP.has(w) || /^\d+$/.test(w) || w.length < 3) continue;
    const s = stem(w); out.add(SYNSTEM.get(s) || s);
  }
  return out;
}

// Per scenario: each fact's own stems, how many facts share each stem, and the background stems. Words from the brief
// (company, situation, the ask, public numbers) and cast roles describe the whole engagement, so they say little
// about any one fact. A synonym group is a deliberate concept and is never background.
const CACHE = new WeakMap();
function index(sc) {
  if (CACHE.has(sc)) return CACHE.get(sc);
  const b = sc.brief || {};
  const common = stems([b.company, b.situation, b.stated_ask, ...(b.public_numbers || []), ...sc.cast.map(c => c.role)].join(' '));
  GROUP.forEach(s => common.delete(s));
  const facts = sc.facts.map(f => ({ f, own: stems([...(f.triggers || []), f.short || ''].join(' ')) }));
  const df = new Map(); facts.forEach(x => x.own.forEach(s => df.set(s, (df.get(s) || 0) + 1)));
  const idx = { facts, df, common };
  CACHE.set(sc, idx); return idx;
}

// The fact whose own stems best overlap the question, weighted by rarity (1 / facts sharing the stem). It needs two
// shared stems with at least one not from the brief, or one stem of 5+ letters that only this fact uses. A stem shared
// by more than half the facts never counts; a brief stem counts a third and never on its own.
export function overlapMatch(sc, q) {
  const { facts, df, common } = index(sc), qs = stems(q), cap = Math.max(2, facts.length / 2);
  let best = null;
  for (const x of facts) {
    let score = 0, shared = 0, own = 0, rare = false;
    for (const s of x.own) {
      if (!qs.has(s)) continue;
      const d = df.get(s); if (d > cap) continue;
      const bg = common.has(s);
      score += (bg ? 1 / 3 : 1) / d; shared++;
      if (!bg) { own++; if (d === 1 && s.length >= 5) rare = true; }
    }
    if (((shared >= 2 && own >= 1) || rare) && (!best || score > best.score)) best = { f: x.f, score };
  }
  return best && best.f;
}

// Is this keyword only one of the words the whole brief is about ("invoice" at an AP team)?
export const briefWord = (sc, w) => { const st = stems(w); return st.size > 0 && [...st].every(s => index(sc).common.has(s)); };

// "why?", "how many?", "where does that number come from?", "is that normal?", or a short question pointing back
// with "that" or "it": the player is asking about the last answer.
const FOLLOW = /^(and |so |ok,? |okay,? |hmm,? )?(why( is that| not| so)?|how come|how so|how many|how much|how often|how long|since when|what for|says who|who|which ones?|what else|is that (normal|a lot|typical|good|bad|new)|where (does|did) (that|this|the [\w%,.$]+)( number| figure| stat| data| estimate)? come from|how do you know( that)?|how (is|was) (that|it) (counted|measured|calculated))[?.! ]*$/;
const DEIXIS = /\b(that|this|it|those|these|them|there)\b|^where does (the|all the|all that) time go/;
export const isFollow = q => { const t = lc(q).trim(); return FOLLOW.test(t) || (toks(t).length <= 6 && DEIXIS.test(t)); };

// Numbers the player quotes ("where does the 41% come from?"). extra: the brief's public-number lines that contain
// one, to read with the question. said: the latest fact or follow-up answer in the log that contains one.
// A number matches whole ("5" is not found inside "$380,000").
const numRe = n => new RegExp(`(^|[^\\d.,])${n.replace(/[.$]/g, '\\$&')}(?!\\d)`);
export function numberContext(sc, R, q) {
  const nums = (String(q).match(/\d[\d,.]*/g) || []).map(x => x.replace(/[.,]+$/, '')).filter(Boolean);
  if (!nums.length) return { extra: '', said: null };
  const extra = ((sc.brief || {}).public_numbers || []).filter(p => nums.some(n => numRe(n).test(p)));
  const said = [...(R.log || [])].reverse().find(l => l.a && (l.kind === 'fact' || l.kind === 'follow') && nums.some(n => numRe(n).test(l.a))) || null;
  return { extra: extra.length ? ' ' + extra.join(' ') : '', said };
}
