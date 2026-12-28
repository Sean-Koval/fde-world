// What bites at the end of Harbor Park's long pier, and the harbour log that remembers it. For fun and practice only: no
// points, no badges, no grading, and nothing here knows a company in the game. The notes in the bottles are general field
// notes about the job. Pure but for storage: world/pierline.js draws it, tests/round/harbourlog.test.mjs reads it.
import { store } from './storage.js';

export const LOG_KEY = 'harbour';
// when: only then (a season, 'night' or 'rain'). w: how common.
export const FINDS = [
  { id: 'brinkle', name: 'Common brinkle', w: 5, text: 'Small, silver and in a hurry. The harbor sees more of these than of anything else.' },
  { id: 'dab', name: 'Plank dab', w: 4, text: 'Flat as the pier and about as talkative.' },
  { id: 'eel', name: 'Rope eel', w: 3, text: 'You were sure it was rope. It was sure you were rope.' },
  { id: 'crab', name: 'Thimble crab', w: 3, text: 'Let go of the line before you did. Good judgment, for a crab.' },
  { id: 'boot', name: 'Left boot', w: 2, text: 'Size nine, left foot. The right one is having its own adventure.' },
  { id: 'kettle', name: 'Dented kettle', w: 2, text: 'Still whistles, a little off key. Somebody misses this.' },
  { id: 'perch', name: 'Petal perch', w: 4, when: 'spring', text: 'Turns pink when the trees do. Nobody has told it that it’s a fish.' },
  { id: 'jack', name: 'Noon jack', w: 4, when: 'summer', text: 'Only bites when it’s too warm to be fishing.' },
  { id: 'bream', name: 'Rust bream', w: 4, when: 'fall', text: 'The color of a wet leaf, which is how it gets away with it.' },
  { id: 'smelt', name: 'Frost smelt', w: 4, when: 'winter', text: 'Cold hands, cold fish. You both agree to keep this short.' },
  { id: 'goby', name: 'Lantern goby', w: 5, when: 'night', text: 'Brings its own light and is still late for everything.' },
  { id: 'ray', name: 'Drizzle ray', w: 5, when: 'rain', text: 'Comes up to feel the rain. You were already wet, so it’s even.' },
];
export const NOTES = [
  { id: 'n1', text: 'Ask about the last time it happened, not how it usually goes. “Usually” leaves out the interesting part.' },
  { id: 'n2', text: 'Whoever does the job knows where it hurts. Whoever pays knows what it costs. Talk to both.' },
  { id: 'n3', text: 'Say the problem back in their words. If they correct you, that was the best minute of the meeting.' },
  { id: 'n4', text: 'If nobody can say how they’d notice it working, you don’t have a goal yet. You have a wish.' },
  { id: 'n5', text: 'A number with no baseline is decoration. Ask what it is today.' },
  { id: 'n6', text: 'Write the “not doing” list in the first week. It’s a much harder list to write in the sixth.' },
  { id: 'n7', text: 'Make the first piece useful by itself. Nobody ever moved into a foundation.' },
  { id: 'n8', text: 'Cut the work where one person hands it to another. That’s where the waiting is, too.' },
  { id: 'n9', text: 'Try the part you’re least sure of first, while changing your mind is still cheap.' },
  { id: 'n10', text: 'Decide what happens when the model is wrong before you argue about how often it may be.' },
  { id: 'n11', text: 'If a plain rule gets it right every time, use the rule. Keep the model for the part that needs judgment.' },
  { id: 'n12', text: 'Collect real examples before you write a prompt. Twenty messy ones beat two hundred tidy ones you made up.' },
  { id: 'n13', text: 'Draw where the data comes from before you draw the screen. The screen is the easy half.' },
  { id: 'n14', text: 'Every box in a design is something that can break at night. Make each one earn its place.' },
];
export const TOTAL = FINDS.length + NOTES.length;
export const WHEN = { spring: 'Spring', summer: 'Summer', fall: 'Fall', winter: 'Winter', night: 'After dark', rain: 'In the rain' };
const BOTTLES = 0.36;                         // how often it's a bottle
export const BITE = 1.25, WAIT = [2, 6];      // seconds: how long a bite lasts, how long one takes
const byId = new Map([...FINDS.map(f => [f.id, { ...f, kind: 'find' }]), ...NOTES.map(n => [n.id, { ...n, kind: 'note', name: 'A note in a bottle' }])]);
export const catchById = id => byId.get(id) || null;

// now: { season, night, rain }
export const biting = now => FINDS.filter(f => !f.when || f.when === now.season || (f.when === 'night' && now.night) || (f.when === 'rain' && now.rain));
export const waitOf = (rand = Math.random) => WAIT[0] + rand() * (WAIT[1] - WAIT[0]);
// What takes the hook. Something you haven't had yet is likelier; a bottle always holds a note you haven't read while there is one.
export function pick(log, now, rand = Math.random) {
  const fresh = NOTES.filter(n => !log.got[n.id]), notes = fresh.length ? fresh : NOTES;
  if (rand() < (fresh.length ? BOTTLES : BOTTLES / 3)) return byId.get(notes[Math.min(notes.length - 1, Math.floor(rand() * notes.length))].id);
  const list = biting(now), w = f => f.w * (log.got[f.id] ? 1 : 2.5); let at = rand() * list.reduce((s, f) => s + w(f), 0);
  for (const f of list) if ((at -= w(f)) < 0) return byId.get(f.id);
  return byId.get(list[list.length - 1].id);
}
// The log: { got: { id: how many times } }. Anything else in storage is dropped.
export function cleanLog(v) {
  const got = {}, src = v && typeof v === 'object' && v.got && typeof v.got === 'object' ? v.got : {};
  for (const id of byId.keys()) { const n = src[id]; if (Number.isFinite(n) && n >= 1) got[id] = Math.min(9999, Math.floor(n)); }
  return { got };
}
export const loadLog = () => cleanLog(store.get(LOG_KEY, null));
export const found = log => Object.keys(log.got).length;
// Write one down. Returns { log, first }.
export function keep(id) {
  const log = loadLog(); if (!byId.has(id)) return { log, first: false };
  const first = !log.got[id]; log.got[id] = (log.got[id] || 0) + 1; store.set(LOG_KEY, log);
  return { log, first };
}
