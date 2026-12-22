// Who looks like what. lookFrom() reads the short notes in cast.js; seeded() makes up a steady look for anyone who has
// none, from their id and job. A look is plain JSON: the old fields (skin, hair, hairColor, outfit, top, inner, accent,
// bottom, shoes, acc, tie) mean what they always did, and everything else is optional.
import { SKIN } from './colours.js';

export const HAIR_STYLES = ['crop', 'sidepart', 'bob', 'long', 'curly', 'bun', 'ponytail', 'buzz', 'afro', 'wavy', 'braids', 'bald',
  'slick', 'quiff', 'spiky', 'pixie', 'shag', 'curlylong', 'afropuff', 'twists', 'locs', 'braidbun', 'lowbun', 'highpony', 'halfup', 'mohawk'];
export const OUTFITS = ['blazer', 'suit', 'sweater', 'cardigan', 'scrubs', 'coat', 'buttondown', 'hoodie', 'dress', 'vest',
  'turtleneck', 'tee', 'polo', 'blouse', 'bomber', 'varsity', 'trench', 'parka', 'overshirt', 'hivis', 'coverall', 'apron'];
export const ACCESSORIES = ['glasses', 'lanyard', 'earrings', 'beard', 'headscarf', 'turban'];

export const PLAYER_SPEC = Object.freeze({
  v: 2, id: 'player', role: 'Forward Deployed Engineer', exec: false, player: true,
  skin: 2, hair: 'sidepart', hairColor: 'darkbrown', outfit: 'blazer', top: 'teal', inner: 'white',
  accent: 'orange', bottom: 'denim', shoes: 'orange', acc: ['lanyard'], tie: false, rest: 'content',
});

// "s3 h=lowbun.salt o=coat.white.teal.red p=charcoal.dark a=old b=soft gl=round lip=rose ear lash hold=folder.red"
const LISTS = { gear: 1 };
export function lookFrom(note, id = '', role = '') {
  const s = { v: 2, id, role, skin: 2, hair: 'crop', hairColor: 'brown', outfit: 'buttondown', top: 'sky', inner: 'white', accent: 'navy', bottom: 'charcoal', shoes: 'dark', acc: [], tie: false };
  const acc = a => { if (!s.acc.includes(a)) s.acc.push(a); };
  for (const tok of note.trim().split(/\s+/)) {
    const [k, v = ''] = tok.split('='), d = v.split('.');
    if (/^s\d$/.test(k)) s.skin = +k[1] % SKIN.length;
    else if (k === 'h') { s.hair = d[0]; if (d[1]) s.hairColor = d[1]; }
    else if (k === 'o') { s.outfit = d[0]; if (d[1]) s.top = d[1]; if (d[2]) s.inner = d[2]; if (d[3]) s.accent = d[3]; if (s.outfit === 'suit' && !/\bp=/.test(note)) s.bottom = s.top; if (s.outfit === 'scrubs' && !/\bp=/.test(note)) s.bottom = s.top; }
    else if (k === 'p') { s.bottom = d[0]; if (d[1]) s.shoes = d[1]; }
    else if (k === 'b') s.build = v; else if (k === 't') s.tall = +v; else if (k === 'f') s.face = v; else if (k === 'a') s.age = v; else if (k === 'e') s.eyes = v;
    else if (k === 'gl') { acc('glasses'); s.glasses = v || 'dark'; } else if (k === 'lip') s.lips = v || 'rose'; else if (k === 'brow') s.brows = v; else if (k === 'rest') s.rest = v; else if (k === 'way') s.way = v;
    else if (k === 'beard') { s.beard = v || 'full'; if (s.beard === 'full') acc('beard'); } else if (k === 'stoop') s.stoop = +v; else if (k === 'pat') s.pattern = v; else if (k === 'hat') { s.hat = d[0]; if (d[1]) s.hatColor = d[1]; }
    else if (k === 'hold') { s.hold = d[0]; if (d[1]) s.holdColor = d[1]; } else if (k === 'bag') { s.bag = d[0]; if (d[1]) s.bagColor = d[1]; } else if (k === 'back') { s.back = d[0]; if (d[1]) s.bagColor = d[1]; } else if (k === 'scarf') { acc('headscarf'); s.scarfColor = v; } else if (k === 'turban') { acc('turban'); s.scarfColor = v; }
    else if (k === 'neck') { s.scarfColor = v; s.gear = (s.gear || []).concat('scarf'); } else if (LISTS[k]) s[k] = (s[k] || []).concat(d); else if (k === 'fit') s.fit = v; else if (k === 'tights') s.tights = v; else if (k === 'lan') { acc('lanyard'); s.lanyard = v || s.accent; }
    else if (k === 'ear') acc('earrings'); else if (k === 'lash') s.lashes = 1; else if (k === 'tie') s.tie = true; else if (k === 'bust') s.bust = 1; else if (k === 'skirt' || k === 'longskirt') s.legs = k; else if (k === 'roll') s.sleeves = 'rolled'; else if (k === 'short') s.sleeves = 'short'; else if (k === 'shell') s.shirt = 'shell'; else if (k === 'collar') s.shirt = 'collar'; else if (k === 'boots') s.footwear = 'boots'; else if (k === 'watch') s.watch = 1; else if (k === 'freckles') s.freckles = 1;
    else if (typeof console !== 'undefined') console.warn('[people] unknown look note', tok, 'for', id);
  }
  return s;
}

// ------------------------------------------------------------ made-up looks ---
export function hashStr(s) { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; }
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// What a job wears. First match wins; each entry is a set of notes to pick from.
const JOBS = [
  [/ceo|cfo|coo|cto|cio|chief (?!drafts|stat|arch)|president|partner|board chair|sponsor|general counsel|executive|director of the/i, ['o=suit.navy.white.burgundy tie', 'o=suit.charcoal.sky.navy tie', 'o=blazer.burgundy.cream shell', 'o=suit.plum.cream shell', 'o=blazer.camel.black shell', 'o=suit.slateblue.white.red tie gear=brooch']],
  [/judge|justice|magistrate|bailiff|court/i, ['o=suit.black.white.white tie', 'o=vest.black.white.burgundy tie', 'o=trench.black.white']],
  [/guard|warden|gate|sentinel|security|watch|commander|major|general/i, ['o=bomber.navy.white hat=workcap.navy gear=radio p=navy.dark', 'o=trench.forest.cream gear=radio p=charcoal.dark boots', 'o=parka.charcoal p=black.dark boots gear=radio']],
  [/nurs|clinic|physician|doctor|medical|pharm|surgeon|therap/i, ['o=scrubs.teal gear=stethoscope', 'o=coat.white.sky gear=stethoscope', 'o=scrubs.plum lan=cream']],
  [/lab|evaluation|scientist|research|metrolog|measur|examiner|auditor|audit/i, ['o=coat.white.teal gear=penpocket', 'o=vest.charcoal.white.teal tie gl=round', 'o=coat.white.cream gl=clear']],
  [/engineer|platform|server|on-call|architect|tool|switch|operator|locksmith|foreman|line worker|line chief|technic|tech\b|deckhand|dock|harbou?r|porter|cutter|stacker|keeper of tools/i, ['o=coverall.denim p=denim.brown gear=toolbelt', 'o=overshirt.olive.white p=khaki.brown roll', 'o=hoodie.charcoal lan=orange p=denim.white', 'o=hivis.hivis.navy hat=helmet gear=radio p=navy.brown boots', 'o=overshirt.rust.cream p=denim.tan gear=toolbelt']],
  [/design|draft|cartograph|artist|editor|writer|chart/i, ['o=turtleneck.black p=grey.white gl=round', 'o=apron.white.sky.navy p=denim.brown hold=rolls', 'o=cardigan.mustard.cream p=forest.brown', 'o=blouse.lilac.white.plum p=navy']],
  [/archiv|records|librar|clerk|scribe|bookkeep|secretary|counter|teller|account/i, ['o=vest.brown.cream.forest tie gl=half', 'o=cardigan.sage.white p=brown.brown gl=round', 'o=vest.burgundy.white.black gear=bowtie hat=eyeshade', 'o=cardigan.plum.cream skirt p=charcoal']],
  [/guide|climb|altitude|bridge|summit|hermit|lookout|ice|wind|star|astronom|observer|telescope|night/i, ['o=parka.slateblue p=charcoal.brown boots', 'o=parka.rust p=olive.brown boots hat=beanie', 'o=trench.navy.cream neck=mustard', 'o=parka.forest p=brown.brown boots back=pack.camel']],
  [/director|head of|manager|lead\b|strategist|planner|facilitator|interviewer/i, ['o=blazer.teal.white', 'o=blazer.grey.pink', 'o=cardigan.navy.white', 'o=sweater.sage collar', 'o=blazer.rust.cream', 'o=vest.navy.sky.mustard']],
];
const PLAIN = ['o=sweater.mustard', 'o=cardigan.sage.cream', 'o=buttondown.sky', 'o=blazer.camel.white', 'o=dress.teal.white.cream', 'o=hoodie.plum', 'o=tee.red', 'o=polo.forest', 'o=parka.mustard', 'o=bomber.olive.white', 'o=blouse.coral.white.cream skirt', 'o=turtleneck.burgundy', 'o=overshirt.rust.cream', 'o=trench.camel.navy', 'o=sweater.navy pat=stripe', 'o=sweater.cream pat=band', 'o=varsity.royal.cream.mustard', 'o=buttondown.pink', 'o=dress.plum.white.mustard pat=dots', 'o=hoodie.grey', 'o=cardigan.coral.white', 'o=tee.white p=denim.white'];
const MAN = [['crop', 3], ['sidepart', 3], ['buzz', 2], ['slick', 1.5], ['quiff', 1.5], ['curly', 1.4], ['afro', 0.8], ['twists', 1], ['locs', 0.7], ['spiky', 0.7], ['bald', 0.8], ['shag', 0.6]];
const WOM = [['bob', 2.4], ['long', 2], ['wavy', 2], ['ponytail', 1.8], ['bun', 1.6], ['lowbun', 1.4], ['pixie', 1.4], ['curlylong', 1.4], ['braids', 1], ['highpony', 0.8], ['halfup', 1], ['afropuff', 0.9], ['braidbun', 0.9], ['shag', 0.7], ['afro', 0.6]];
const SALT = 's24';   // chosen so the regulars of each map are a good mix of ages, builds, hair and clothes
export function seeded(id, role = '', opts = {}) {
  const r = rng(hashStr(id + '|' + (opts.company || '') + '|' + (opts.seed || '') + (role ? '' : SALT))), pick = a => a[Math.floor(r() * a.length) % a.length];
  const w = l => { let t = 0; for (const [, k] of l) t += k; let x = r() * t; for (const [v, k] of l) { x -= k; if (x <= 0) return v; } return l[0][0]; };
  const job = opts.exec ? JOBS[0] : JOBS.find(([re]) => re.test(role)), note = pick(job ? job[1] : PLAIN);
  const s = lookFrom(note, id, role), fem = r() < 0.5, old = r() < (opts.exec ? 0.4 : 0.14), midA = !old && r() < 0.35;
  s.skin = Math.floor(r() * SKIN.length); s.hair = w(fem ? WOM : MAN);
  s.hairColor = old ? w([['grey', 3], ['white', 2], ['salt', 2]]) : s.skin > 3 && s.skin !== 6 ? w([['black', 6], ['darkbrown', 4], ['brown', 1], ['plum', 0.3], ['teal', 0.15]]) : w([['black', 4], ['darkbrown', 5], ['brown', 4], ['auburn', 1.6], ['copper', 1], ['blonde', 1.8], ['sand', 1.6], ['plum', 0.3], ['rose', 0.2], ['navy', 0.2]]);
  if (old) s.age = 'old'; else if (midA) s.age = 'mid';
  s.build = w([['mid', 4], ['slim', 2.4], ['broad', fem ? 0.5 : 2], ['soft', fem ? 2 : 0.6], ['heavy', 1]]); s.tall = +(0.93 + r() * 0.13 - (fem ? 0.02 : 0)).toFixed(2); s.face = pick(['oval', 'round', 'square', 'long', 'heart', 'strong']);
  s.eyes = s.skin > 2 && s.skin !== 6 ? pick(['brown', 'dark', 'brown', 'hazel']) : pick(['brown', 'hazel', 'blue', 'green', 'grey', 'brown']);
  if (fem) { s.lashes = 1; if (r() < 0.6) s.lips = pick(['rose', 'berry', 'nude', 'red']); if (r() < 0.45) s.acc.push('earrings'); if (s.build !== 'slim' && r() < 0.6) s.bust = 1; if (!s.legs && r() < 0.16 && !job) s.legs = 'skirt'; } else if (r() < 0.42) s.beard = pick(['short', 'full', 'stubble', 'goatee', 'moustache', 'stubble']);
  if (!s.acc.includes('glasses') && r() < (old ? 0.5 : 0.2)) { s.acc.push('glasses'); s.glasses = pick(['dark', 'round', 'tortoise', 'gold', 'half']); }
  if (fem && r() < 0.05) { s.acc.push('headscarf'); s.scarfColor = pick(['teal', 'plum', 'sage', 'sky', 'burgundy']); }
  if (!fem && r() < 0.035) { s.acc.push('turban'); s.scarfColor = pick(['navy', 'orange', 'burgundy', 'white']); s.beard = 'full'; }
  if (!/\bp=/.test(note) && s.outfit !== 'suit' && s.outfit !== 'scrubs') { s.bottom = pick(['charcoal', 'navy', 'khaki', 'denim', 'grey', 'brown', 'black', 'olive']); s.shoes = pick(['dark', 'brown', 'white', 'tan', 'dark', 'red', 'navy']); }
  if (!job) { // passers-by carry the day with them
    const c = r();
    if (c < 0.10) s.bag = 'tote'; else if (c < 0.20) { s.bag = 'messenger'; s.bagColor = pick(['olive', 'navy', 'burgundy']); } else if (c < 0.30) { s.back = 'pack'; s.bagColor = pick(['slateblue', 'rust', 'teal', 'mustard']); } else if (c < 0.38) s.hold = 'cup'; else if (c < 0.43) s.hold = 'briefcase'; else if (c < 0.47 && old) { s.hold = 'cane'; s.stoop = 9; }
    if (r() < 0.12) { s.hat = pick(['cap', 'beanie', 'beret', 'fedora', 'strawhat', 'workcap']); s.hatColor = pick(['navy', 'burgundy', 'forest', 'charcoal', 'mustard']); }
    if (r() < 0.10) { s.gear = ['scarf']; s.scarfColor = pick(['red', 'mustard', 'teal', 'cream', 'plum']); }
  }
  s.exec = !!opts.exec;
  return s;
}
