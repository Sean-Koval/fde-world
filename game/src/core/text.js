// Pure text helpers shared by the referee, scoring and UI. Mirrors tools/compile_scenarios.py where noted.
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const lc = s => String(s || '').toLowerCase();
export const words = s => (String(s || '').trim().match(/\S+/g) || []).length;
export function rx(src) { try { return new RegExp(src, 'i'); } catch (e) { return /$^/; } }
export const test = (src, txt) => (src ? rx(src).test(txt || '') : false);
// Normalised text: lower case, non-alphanumerics to single spaces, padded with a space at each end.
export const norm = s => ' ' + lc(s).replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
export function normKw(k) {
  const s = lc(k), body = s.replace(/[^a-z0-9]+/g, ' ').trim();
  return (s.startsWith(' ') ? ' ' : '') + body + (s.endsWith(' ') ? ' ' : '');
}
// A keyword matches the raw lower-cased question (v1 behaviour) or the normalised one (word-start stems).
export function has(kws, q) {
  const raw = lc(q), n = norm(q);
  for (const k of kws || []) {
    const kl = lc(k);
    if (kl && raw.includes(kl)) return true;
    const nk = normKw(k);
    if (nk.trim() && n.includes(nk)) return true;
  }
  return false;
}
// Only the first question counts when a player asks two at once.
export const firstQ = q => { q = String(q || '').trim(); const i = q.indexOf('?'); return i >= 0 ? q.slice(0, i + 1) : q; };

export const PROPOSE = /\b(we could|we can|we should|i'd|i would|let'?s|what if we|i propose|i recommend|how about we|you should|you could|why not)\b[^?.]{0,30}\b(build|use|deploy|automate|put|have|create|make|add|ship|try|plug|run|give)\b/;
export const TECHW = /\b(agent|agents|chatbot|llm|gpt|claude|rag|model|ai|automation|automate)\b/;
export const QSTART = /^(who|what|when|where|why|how|which|is|are|do|does|did|can|could|would|will|have|has|tell|walk|describe|show)\b/;
// "..., so we could build a test set?" and "to see if we could use it" inside a question are a reason for asking,
// not a pitch.
const PURPOSE = /\b(so( that)?|to see if)\s+$/;
// "Do you have past decisions we can use?" asks for data; "we can use an agent" pitches.
// A question typed without its question mark: "if the agent gets a fake email what could go wrong", "whats the legal
// situation there". The question has to follow an "if", a comma or "and".
const LEADIN = /^((so|and|ok|okay|but|well|right|hmm|then),? )+/;
const ASKS = /^(did|do|does|is|are|was|have|has)n'?t\b|^(if|when|say|suppose|in case)\b.*\b(is there|are there|what|whats|what's|how|would|could|is that|does that|will|can) (\w+)|(,|;|\band\b)\s*(what|whats|what's|whos|who's|how|hows|would|could|does|do|is|are|has|have|did) (the|that|this|it|you|your|they|we|i|there|any|many|much|often|anything|anyone|supposed)\b/;
const USABLE = /^(do|does|is|are|which|what|where|who|have|has)\b[^,;:.]*\w\s+$/;
export function isPitch(q) {
  const t = lc(q).trim(), asking = QSTART.test(t);
  // Inside a question, a proposal that only gives a purpose or names something usable is part of the asking.
  const partOfAsking = m => { const before = t.slice(0, m.index), who = m[1];
    return (asking && (PURPOSE.test(before) || (/^(we|you) (can|could)$/.test(who) && USABLE.test(before)))) || (who === 'you could' && /^(and |so |ok,? )?if $/.test(before)); };
  for (const m of t.matchAll(new RegExp(PROPOSE.source, 'g'))) if (!partOfAsking(m)) return true;
  if (!TECHW.test(t) || QSTART.test(t.replace(LEADIN, ''))) return false;
  if (/\?\s*$/.test(t) && t.split(/[,;:]\s*/).some(x => QSTART.test(x.trim()))) return false;
  return !ASKS.test(t);
}
export const BROAD = /^(tell me (about|more)|what do you do(?! (when|if|with|about|after|before|once|to|for|on)\b)|how('?s| is) it going|anything else|what('?s| is) going on|hi|hello|hey|what should i know)|^(so,? |and |ok,? )?(what|how) (does|would|do) (success|good|a win|winning) look|^(what|how) (are|is) (your|the) (main |big |top )?(goals?|priorit|objectives?|pain points?|biggest problem|challenges?)|^(what|anything) (worries|keeps you up|concerns) you|^(do|does) (you|your team|the team) have (any |much |good )?data\b|^what data do you have\??$/;

// Problem card: refuse a "problem" that is really a solution.
export const TECH = /\b(ai|agents?|chat ?bots?|llms?|gpt\w*|claude|models?|rag|bots?|machine learning|neural|ocr|openai|anthropic|prompts?|embeddings?)\b/i;
// A problem statement that names technology is refused, but a customer constraint about it ("where the client allows
// AI", "no AI use without consent") is the customer's own words and stays.
const TECH_OK = /\b(allow\w*|permit\w*|consent\w*|opt\w* (in|out)( of| to)?|approv\w*|no|without|ban\w*|forbid\w*)\s+(to\s+)?(the\s+)?(use\s+of\s+)?(ai|models?|llms?|ai tools?)\b|\b(ai|llm|model)\s+(use|usage|policy|policies|consent|clause|ban)\b/gi;
export const techProblem = t => TECH.test(String(t || '').replace(TECH_OK, ' '));

export const JARGON = ['llm', 'llms', 'rag', 'agent', 'agents', 'agentic', 'kappa', 'eval', 'evals', 'token', 'tokens', 'embedding', 'embeddings', 'vector', 'vectors', 'fine-tune', 'fine-tuned', 'fine-tuning', 'prompt', 'prompts', 'api', 'apis', 'latency', 'inference', 'precision', 'recall', 'f1', 'hallucination', 'hallucinations', 'orchestration', 'pipeline', 'json', 'endpoint', 'endpoints', 'model', 'models', 'ocr', 'pii', 'phi', 'baa', 'shadow mode', 'holdout', 'false-pass', 'mcp', 'schema', 'idempotent'];
// Jargon in t. Words in `allow` (the listener's own words, such as the executive's question) don't count: repeating
// what someone just said to you is not jargon to them.
export function jargonIn(t, allow) {
  const pad = x => ' ' + lc(x).replace(/[^a-z0-9\- ]/g, ' ') + ' ', l = pad(t), a = allow ? pad(allow) : '';
  return JARGON.filter(j => l.includes(' ' + j + ' ') && !(a && a.includes(' ' + j + ' ')));
}
// Word-level jargon spans for highlighting: returns [{start,end,word}]
export function jargonSpans(t, allow) {
  const out = [], s = String(t || ''), ok = new Set(allow ? jargonIn(allow) : []), set = new Set(JARGON.filter(j => !ok.has(j)));
  const re = /[A-Za-z][A-Za-z0-9\-]*/g; let m;
  while ((m = re.exec(s))) {
    const w = m[0].toLowerCase();
    if (set.has(w)) out.push({ start: m.index, end: m.index + m[0].length, word: w });
  }
  return out;
}
// A number written as digits or spelled out ("four in ten", "half", "a third"). NUM is a regex source string.
export const NUM = '(?:\\d|\\b(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million|half|a third|a quarter|dozen)\\b)';
// "nine in ten" said as a number: rules that look for digits read both ways of writing it.
const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '), TENS = 'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
export const digits = s => String(s || '').replace(new RegExp(`\\b(${TENS.join('|')})(?:[ -](${ONES.slice(1, 10).join('|')}))?\\b`, 'gi'), (m, t, o) => String((TENS.indexOf(t.toLowerCase()) + 2) * 10 + (o ? ONES.indexOf(o.toLowerCase()) : 0)))
  .replace(new RegExp(`\\b(${ONES.filter(x => x !== 'one').join('|')}|one(?= (?:in|out of) (?:\\d|${ONES.slice(2).join('|')})))\\b`, 'gi'), m => String(ONES.indexOf(m.toLowerCase()))); // "no one" is not a number
export const hasNumber = s => new RegExp(NUM, 'i').test(String(s || ''));

const STOP = new Set('the and for with that this from into each their what when then them they your have will only about which would there where while been more most than what draft check member members staff'.split(' '));
export const cw = s => lc(s).replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => w.length >= 4 && !STOP.has(w)).map(w => w.slice(0, 6));
export function covers(ref, txt) { const a = new Set(cw(ref)), b = new Set(cw(txt)); let n = 0; a.forEach(w => { if (b.has(w)) n++; }); return n >= 2 || (a.size && n / a.size >= 0.4); }
// The monthly cost a player wrote. A breakdown often comes before the total ("$350 input plus $290 output, about $640
// a month"), so prefer the amount closest to (within 20 characters of) total, a month, per month, /mo or monthly; then
// one beside per year or a year (divided by 12); otherwise the largest amount.
const MONTHLY = /\btotal\b|\ba month\b|\bper month\b|\/\s?mo(nth)?\b|\bmonthly\b|\beach month\b/gi, YEARLY = /\bper year\b|\ba year\b|\/\s?y(ea)?r\b|\bannual(ly)?\b|\byearly\b/gi;
export function money(s) {
  const t = String(s || '').replace(/(\d),(?=\d{3})/g, '$1'), re = /\$\s?(\d+(?:\.\d+)?)\s*(k\b|thousand|m\b|mm\b|million)?/gi, all = []; let m;
  while ((m = re.exec(t))) all.push({ v: +m[1] * (!m[2] ? 1 : /^(k|thousand)/i.test(m[2]) ? 1e3 : 1e6), i: m.index, e: m.index + m[0].length });
  if (!all.length) return null;
  const near = kw => {
    const spots = [...t.matchAll(kw)].map(x => [x.index, x.index + x[0].length]); let best = null;
    for (const a of all) for (const [i, e] of spots) {
      const d = i >= a.e ? i - a.e : a.i >= e ? a.i - e : 0;
      if (d <= 20 && (!best || d < best.d || (d === best.d && a.v > best.a.v))) best = { a, d };
    }
    return best && best.a.v;
  };
  const mo = near(MONTHLY); if (mo !== null) return mo;
  const yr = near(YEARLY); if (yr !== null) return Math.round(yr / 12 * 100) / 100;
  return Math.max(...all.map(a => a.v));
}
// First name, skipping a leading title: "Dr. Paul Mendez" is Paul, not "Dr.".
const TITLE = /^(dr|mr|mrs|ms|mx|prof)\.?$/i;
export const firstName = n => { const w = String(n || '').trim().split(/\s+/); while (w.length > 1 && TITLE.test(w[0])) w.shift(); return w[0] || ''; };
export const clamp = v => Math.max(1, Math.min(4, v));
export const today = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
// Grounding helpers, mirrored in tools/compile_scenarios.py (gstem, gnums). A word is cut to a short stem; a number
// is read as written, commas dropped, "48k" as 48000, "2.5%" as 2.5, with 0, 1 and years left out.
const GSUFFIX = ['ations', 'ation', 'ments', 'ment', 'ings', 'ing', 'ions', 'ion', 'ers', 'ies', 'ied', 'able', 'ible', 'es', 'ed', 'er', 'ly', 's'];
export function gstem(w) {
  for (const s of GSUFFIX) if (w.endsWith(s) && w.length - s.length >= 4) { w = w.slice(0, -s.length); break; }
  return w.slice(0, 6);
}
export const gstems = t => new Set((lc(t).replace(/[’']/g, '').match(/[a-z][a-z0-9]*/g) || []).filter(w => w.length >= 4).map(gstem));
const gkey = v => Number.isInteger(v) ? String(v) : String(+v.toFixed(2));
export function gnums(t) {
  const s = String(t || '').replace(/(\d),(?=\d{3})/g, '$1'), out = new Set(), re = /(\d+(?:\.\d+)?)\s*(k\b|thousand\b|m\b|million\b)?/gi; let m;
  while ((m = re.exec(s))) {
    const v = +m[1] * (!m[2] ? 1 : /^[kt]/i.test(m[2]) ? 1e3 : 1e6);
    if (v < 2 || (!m[2] && v >= 1990 && v <= 2040 && Number.isInteger(v))) continue;
    out.add(gkey(Math.round(v * 100) / 100));
  }
  return out;
}
// "Dec 26" from a stored YYYY-MM-DD date; an odd date gives nothing.
export const shortDate = s => { const [y, m, d] = String(s || '').split('-').map(Number); return d ? new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }) : ''; };
