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

export const PROPOSE = /\b(we could|we can|we should|i'?d|i would|let'?s|what if we|i propose|i recommend|how about we|you should|you could|why not)\b[^?.]{0,30}\b(build|use|deploy|automate|put|have|create|make|add|ship|try|plug|run|give)\b/;
export const TECHW = /\b(agent|agents|chatbot|llm|gpt|claude|rag|model|ai|automation|automate)\b/;
export const QSTART = /^(who|what|when|where|why|how|which|is|are|do|does|did|can|could|would|will|have|has|tell|walk|describe|show)\b/;
// "..., so we could build a test set?" and "to see if we could use it" inside a question are a reason for asking,
// not a pitch.
const PURPOSE = /\b(so( that)?|to see if)\s+$/;
export function isPitch(q) {
  const t = lc(q).trim(), asking = QSTART.test(t);
  for (const m of t.matchAll(new RegExp(PROPOSE.source, 'g'))) if (!(asking && PURPOSE.test(t.slice(0, m.index)))) return true;
  if (!TECHW.test(t) || QSTART.test(t)) return false;
  return !(/\?\s*$/.test(t) && t.split(/[,;:]\s*/).some(x => QSTART.test(x.trim())));
}
export const BROAD = /^(tell me (about|more)|what do you do|how('?s| is) it going|anything else|what('?s| is) going on|hi|hello|hey|what should i know)|^(so,? |and |ok,? )?(what|how) (does|would|do) (success|good|a win|winning) look|^(what|how) (are|is) (your|the) (main |big |top )?(goals?|priorit|objectives?|pain points?|biggest problem|challenges?)|^(what|anything) (worries|keeps you up|concerns) you|^(do|does) (you|your team|the team) have (any |much |good )?data\b|^what data do you have\??$/;

// Problem card: refuse a "problem" that is really a solution.
export const TECH = /\b(ai|agents?|chat ?bots?|llms?|gpt\w*|claude|models?|rag|bots?|machine learning|neural|ocr|openai|anthropic|prompts?|embeddings?)\b/i;
// A problem statement that names technology is refused, but a customer constraint about it ("where the client allows
// AI", "no AI use without consent") is the customer's own words and stays.
const TECH_OK = /\b(allow\w*|permit\w*|consent\w*|opt\w* (in|out)( of| to)?|approv\w*|no|without|ban\w*|forbid\w*)\s+(to\s+)?(the\s+)?(use\s+of\s+)?(ai|models?|llms?|ai tools?)\b|\b(ai|llm|model)\s+(use|usage|policy|policies|consent|clause|ban)\b/gi;
export const techProblem = t => TECH.test(String(t || '').replace(TECH_OK, ' '));

export const JARGON = ['llm', 'llms', 'rag', 'agent', 'agents', 'agentic', 'kappa', 'eval', 'evals', 'token', 'tokens', 'embedding', 'embeddings', 'vector', 'fine-tune', 'fine-tuning', 'prompt', 'prompts', 'api', 'apis', 'latency', 'inference', 'precision', 'recall', 'f1', 'hallucination', 'hallucinations', 'orchestration', 'pipeline', 'json', 'endpoint', 'endpoints', 'model', 'models', 'ocr', 'pii', 'shadow mode', 'holdout', 'false-pass', 'mcp', 'schema', 'idempotent'];
export function jargonIn(t) { const l = ' ' + lc(t).replace(/[^a-z0-9\- ]/g, ' ') + ' '; return JARGON.filter(j => l.includes(' ' + j + ' ')); }
// Word-level jargon spans for highlighting: returns [{start,end,word}]
export function jargonSpans(t) {
  const out = [], s = String(t || ''), set = new Set(JARGON);
  const re = /[A-Za-z][A-Za-z0-9\-]*/g; let m;
  while ((m = re.exec(s))) {
    const w = m[0].toLowerCase();
    if (set.has(w)) out.push({ start: m.index, end: m.index + m[0].length, word: w });
  }
  return out;
}

const STOP = new Set('the and for with that this from into each their what when then them they your have will only about which would there where while been more most than what draft check member members staff'.split(' '));
export const cw = s => lc(s).replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => w.length >= 4 && !STOP.has(w)).map(w => w.slice(0, 6));
export function covers(ref, txt) { const a = new Set(cw(ref)), b = new Set(cw(txt)); let n = 0; a.forEach(w => { if (b.has(w)) n++; }); return n >= 2 || (a.size && n / a.size >= 0.4); }
export function money(s) { const m = String(s || '').replace(/,/g, '').match(/\$\s?(\d+(?:\.\d+)?)\s*(k|thousand)?/i); if (!m) return null; return +m[1] * (m[2] ? 1000 : 1); }
export const firstName = n => String(n || '').split(' ')[0];
export const clamp = v => Math.max(1, Math.min(4, v));
export const today = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
