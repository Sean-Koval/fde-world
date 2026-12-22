// Live traffic on a drawing (no DOM): requests arrive at the customer's real rate and move along the path, part by part.
// The provider takes so many calls a minute; past that, a queue in front of the model holds a request and without one it
// is dropped. It shows what a part does while you draw. It judges nothing: core/works.js simulate() does that.
//
// The part that answers is the model; where the customer's policy is plain code (k.rules) and there's no model, the rules
// check answers, and the limit is that of the system behind it.
//
// k: { path: [part id or null, ...], perMin, limit, mult, reuse (share of repeats), personal (a reused answer is someone
// else's), bots (a script's requests a minute, 0 for none) }
export const newFlow = (seed = 1) => ({ t: 0, r: (seed >>> 0) || 1, dots: [], oweBot: 0, tokens: 2, log: [] });
const rand = s => { s.r = (Math.imul(s.r, 1664525) + 1013904223) >>> 0; return s.r / 4294967296; };
const wobble = t => 1 + 0.4 * Math.sin(t * 0.7) + 0.2 * Math.sin(t * 1.9 + 1); // rushes and lulls, same average
const answers = k => (k.rules && !k.path.includes('llm') ? 'rules' : 'llm');
export const CROSS = 4;      // seconds from USERS to DONE with nothing in the way
const WINDOW = 12;           // the readout looks back this many seconds
const HOLD_MAX = 400;

export function stepFlow(s, dt, k) {
  const n = k.path.length, brain = answers(k), model = k.path.indexOf(brain), queue = k.path.indexOf('queue'), v = (n + 1) / CROSS, rate = k.limit / 60;
  const held = queue >= 0 && queue < model;
  s.t += dt; s.tokens = Math.min(Math.max(2, rate * 0.5), s.tokens + rate * dt);
  const say = what => s.log.push({ t: s.t, what });
  // People don't take turns: each moment has its own chance of a request, so they bunch up by themselves.
  if (rand(s) < k.perMin * k.mult / 60 * wobble(s.t) * dt) s.dots.push({ x: -1, st: 'go' });
  s.oweBot += (k.bots || 0) / 60 * dt;
  while (s.oweBot >= 1) { s.oweBot--; s.dots.push({ x: -1, st: 'go', bot: true }); }
  // First in line, first out: the queue lets one go for each call the provider will take.
  if (held) for (const d of s.dots) { if (s.tokens < 1) break; if (d.st === 'wait' && d.at === queue) { s.tokens--; d.paid = true; d.st = 'go'; } }
  const batch = Math.floor(s.t / 6) !== Math.floor((s.t - dt) / 6);
  for (const d of s.dots) {
    if (d.st === 'wait') { // a batch is priced and limited on its own, and a part that was moved lets go of what it held
      if (k.path[d.at] === 'batch' ? batch : k.path[d.at] !== 'queue' || !held) { d.paid = k.path[d.at] === 'batch'; d.st = 'go'; } continue; }
    if (d.st !== 'go') { d.age += dt; continue; }
    const from = d.x; d.x += v * dt;
    for (let i = Math.max(0, Math.floor(from) + 1); i <= Math.min(n - 1, Math.floor(d.x)); i++) {
      const p = k.path[i], stop = (st, what) => { d.x = i; d.at = i; d.st = st; d.age = 0; if (what) say(what); };
      if (p === 'gateway' && d.bot && rand(s) < 0.95) { stop('block', 'block'); break; }
      if (p === 'cache' && !d.bot && (model < 0 || i < model) && rand(s) < k.reuse) { stop(k.personal ? 'swap' : 'reuse', k.personal ? 'swap' : 'reuse'); break; }
      if (p === 'batch') { stop('wait'); break; }
      if (p === 'queue' && held && !d.paid) { if (s.tokens >= 1 && !s.dots.some(o => o.st === 'wait' && o.at === i)) { s.tokens--; d.paid = true; } else { stop('wait'); break; } }
      if (p === brain && !d.paid) { if (s.tokens >= 1) { s.tokens--; d.paid = true; } else { stop('drop', d.bot ? '' : 'drop'); break; } }
    }
    if (d.st === 'go' && d.x >= n) { d.st = 'done'; d.age = 0; if (!d.bot) say('done'); }
  }
  s.dots = s.dots.filter(d => (d.st === 'go' || d.st === 'wait' || d.age < 0.9)).slice(-HOLD_MAX);
  while (s.log.length && s.log[0].t < s.t - WINDOW) s.log.shift();
  return s;
}
// What the last few seconds looked like, in words. warn: something is going wrong.
export function readFlow(s, k) {
  const c = { done: 0, drop: 0, reuse: 0, swap: 0, block: 0 }; for (const e of s.log) if (e.what in c) c[e.what]++;
  const wait = s.dots.filter(d => d.st === 'wait' && !d.bot).length, seen = c.done + c.drop + c.reuse + c.swap;
  if (!k.path.some(Boolean)) return { ...c, wait, warn: false, text: 'Requests are coming in. Nothing answers them yet.' };
  const brain = answers(k), at = brain === 'llm' ? 'model' : 'rules check';
  if (!k.path.includes(brain)) return { ...c, wait, warn: false, text: 'Requests go straight through. Nothing answers them yet.' };
  const out = [];
  if (c.drop) { const one = Math.max(1, Math.round(seen / c.drop)); out.push(one <= 1 ? `Most are dropped at the ${at}` : `About 1 in ${one} dropped at the ${at}`); }
  if (c.swap) out.push('Some people get another customer\'s answer');
  if (k.path.includes('batch') && wait) out.push(`${wait} waiting for the next batch`); else if (wait) out.push(`${wait} waiting in the queue`);
  if (c.reuse) out.push('Repeats are answered from the cache');
  if (c.block) out.push('The script is stopped at the gateway');
  return { ...c, wait, warn: !!(c.drop || c.swap), text: `${out.length ? out.join('. ') : seen ? 'Everyone gets through' : 'Requests are coming in'}.` };
}
// The same, worked out at once: for reduced motion, and for tests.
export function settleFlow(k, seconds = 30, seed = 1) { const s = newFlow(seed); for (let i = 0; i < seconds * 30; i++) stepFlow(s, 1 / 30, k); return { s, ...readFlow(s, k) }; }
