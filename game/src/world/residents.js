// Who lives here, what they feel like doing at this hour, and what they say. Pure: no Phaser, no DOM, so tests can run it.
// The words are in data/street.json. A business's own news still comes from core/town.js, said by people coming out of it.
import STREET from '../data/street.json';

export const RESIDENTS = STREET.residents;
export const residentAt = i => RESIDENTS[((i % RESIDENTS.length) + RESIDENTS.length) % RESIDENTS.length];
export const residentNames = RESIDENTS.map(r => r.name);
export const status = { bench: 'Taking a break', meal: 'Having a bite', chat: 'Catching up', group: 'Catching up', fish: 'Fishing off the pier', look: 'Having a look', wait: 'Waiting for the tram' };

// Lines come off a shuffled deck: nothing comes round again until the rest of its deck has been said, and the last one
// said never opens the next shuffle. A deck lives as long as the page, so a tram ride doesn't start it over.
const decks = new Map();
export function draw(name, list, rnd = Math.random) {
  if (!list?.length) return null;
  let d = decks.get(name);
  if (!d || d.n !== list.length) decks.set(name, d = { n: list.length, left: [], last: -1 });
  if (!d.left.length) {
    d.left = list.map((_, i) => i);
    for (let i = d.left.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [d.left[i], d.left[j]] = [d.left[j], d.left[i]]; }
    if (d.left.length > 1 && d.left.at(-1) === d.last) d.left.unshift(d.left.pop());
  }
  d.last = d.left.pop();
  return list[d.last];
}
export const reshuffle = () => { decks.clear(); told.clear(); };

// For lines made elsewhere (core/town.js, core/medals.js): of a few tries, the one that was said longest ago.
const lately = [];
export function unsaid(make, tries = 6) {
  let line = make(), at = lately.lastIndexOf(line?.text);
  for (let i = 1; i < tries && at >= 0; i++) { const l = make(), k = lately.lastIndexOf(l?.text); if (k < at) { line = l; at = k; } }
  if (line?.text) { lately.push(line.text); if (lately.length > 14) lately.shift(); }
  return line;
}

// What someone would like to do now. Their own habits come first, then what everybody does at that hour.
const HOURS = {
  morning: ['errand', 'wait', 'look', 'chat', 'meal'], lunch: ['meal', 'bench', 'group', 'chat'], afternoon: ['bench', 'look', 'wait', 'group', 'chat'],
  evening: ['chat', 'group', 'wait', 'meal', 'look'], night: ['home', 'chat', 'look', 'home'],
};
export const wishes = (r, period) => [r.day[period], ...(HOURS[period] || HOURS.afternoon)].filter(Boolean);
// In the wet nobody sits down or stands about in a crowd. Those with an umbrella carry on, the rest look for a door.
const DRY = new Set(['bench', 'meal', 'group']);
export const suits = (kind, sky) => !(sky === 'rain' && DRY.has(kind));
export const hasUmbrella = i => i % 3 !== 1;
// How many of the town are indoors, out of all of them. Most people play in the evening, so a night street stays lively.
export function indoors(period, sky) { return Math.min(0.42, (period === 'night' ? 0.24 : period === 'morning' ? 0.1 : 0) + (sky === 'rain' ? 0.2 : 0)); }

export const skyOf = now => (/rain/.test(now) ? 'rain' : /snow/.test(now) ? 'snow' : /fog/.test(now) ? 'fog' : 'clear');

// A few lines from someone you stop to talk to. met: how many times you have talked before.
export function residentLines(p, { period = 'afternoon', sky = 'clear', met = 0, need = null, rnd = Math.random } = {}) {
  const r = residentAt(p.index + (p.from || 0)), plan = p.activity?.phase === 'active' ? p.activity : null;
  const doing = plan && STREET.doing[plan.spot.kind];
  // what they are doing first, then stories; every third time only a word about the day
  if (doing && met % 2 === 0) return draw(`do:${plan.spot.kind}`, doing, rnd);
  if (met % 3 === 2) {
    const small = sky !== 'clear' && rnd() < 0.6 ? STREET.small[sky] : STREET.small[period];
    return [draw(`small:${small === STREET.small[sky] ? sky : period}`, small, rnd)];
  }
  // the skill your last rounds were weakest in comes first, once, if this neighbour's work has something to say about it
  const apt = need && !told.has(r.name + need) && r.stories.findIndex(s => s.topic === TOPIC[need]);
  if (apt === 0 || apt > 0) { told.add(r.name + need); return pull(`story:${r.name}`, r.stories, apt, rnd).lines; }
  return draw(`story:${r.name}`, r.stories, rnd).lines;
}
// The five graded skills (core/scoreline.js) and the kind of story that goes with each.
const TOPIC = { discovery: 'ask', problem: 'scope', plan: 'split', design: 'design', evals: 'test' }, told = new Set();
// Take one card out of a deck by name, wherever it lies.
function pull(name, list, i, rnd) {
  let d = decks.get(name); if (!d) { draw(name, list, rnd); d = decks.get(name); d.left = list.map((_, k) => k); }
  d.left = d.left.filter(k => k !== i); d.last = i; return list[i];
}
export const hello = (rnd) => draw('again', STREET.again, rnd);
// Two or three people already talking. They say theirs, and you can join in.
export function exchange({ period, sky, park = false }, rnd = Math.random) {
  const fits = STREET.chats.filter(c => c.when.includes(period) || (park && c.when.includes('park')) || c.when.includes(sky));
  return draw(`chat:${period}:${sky}:${park}`, fits, rnd);
}

// What you have just done, as the street sees it. what: a verdict from a round, or where you have been.
const GOOD = new Set(['Lean hire', 'Hire', 'Strong hire']), LOW = new Set(['Strong no']);
export function newsKind({ verdict, scenarioId, zone, medal, left } = {}) {
  if (medal) return 'medal';
  if (zone) return STREET.after[zone] ? zone : null;
  if (scenarioId === 'learn') return 'learn';
  if (verdict) return GOOD.has(verdict) ? 'good' : LOW.has(verdict) ? 'low' : 'mixed';
  return left ? 'left' : null;
}
export function newsLine(kind, company = '', rnd = Math.random) {
  const pool = (STREET.after[kind] || []).filter(l => company || !l.includes('{company}'));
  const l = draw(`after:${kind}:${company ? 1 : 0}`, pool, rnd);
  return l && l.replace(/\{company\}/g, company);
}
// Said in passing, to whoever is near: a scrap of good sense from somebody's own week.
export const passingLine = rnd => ({ text: draw('passing', STREET.passing, rnd), tone: '' });
export const runLine = rnd => draw('run', STREET.run, rnd);
export const STREET_WORDS = STREET;
