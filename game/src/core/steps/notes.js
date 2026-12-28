// The notebook the player keeps: answers put under plain headings, with a line of their own, and what they still want to
// find out. No DOM. The headings are the same at every company and are filled only by the player: nothing here knows
// which answers matter, where one belongs, or what nobody has mentioned yet. Nothing here is scored.
// Saved in R.work.notes: { items: { <key>: { h, t } }, asks: [{ t, done }], ok: [flag ids already checked] }.
import { discoveries, noteOf } from '../round-state.js';
import { lookOf, seenNotes } from '../floor.js';
import { workOf } from './work.js';

export const HEADS = [
  ['wrong', 'What goes wrong', 'Who it hurts, and how often'],
  ['number', 'The number', 'What they count, and where it stands'],
  ['work', 'How the work runs', 'Who does what, in what order'],
  ['limit', 'What must not break', 'Rules, promises, what people rely on'],
  ['way', 'What stands in the way', 'Who decides, access, dates'],
];
export const headName = h => (HEADS.find(x => x[0] === h) || [, ''])[1];
const OK = new Set(HEADS.map(h => h[0])), one = (t, n = 240) => String(t || '').replace(/\s+/g, ' ').trimStart().slice(0, n);
export const notesOf = R => workOf(R).notes;
export const logKey = i => 'l' + i;
export const noteFor = (R, key) => notesOf(R).items[key] || null;

// Put something under a heading, or take it out when it is already there. An answer in the notebook is a pinned answer too.
export function fileNote(R, key, h) {
  const n = notesOf(R), was = n.items[key], i = /^l\d+$/.test(key) ? +key.slice(1) : null;
  if (!OK.has(h) || (was && was.h === h)) { delete n.items[key]; if (i !== null) R.pins = R.pins.filter(x => x !== i); return null; }
  n.items[key] = { h, t: was ? was.t : '' }; if (i !== null && !R.pins.includes(i)) R.pins.push(i); return n.items[key];
}
export function writeNote(R, key, t) { const it = notesOf(R).items[key]; if (it) it.t = one(t); }

// Everything the notebook can show, oldest first: { key, who, t, src, i, h, own }. Tier 1 and 2 bring what the game has
// flagged as a finding; from tier 3 up only what the player kept, news, and what they saw for themselves.
export function entries(sc, R) {
  const n = notesOf(R), disc = discoveries(sc, R), easy = sc.tier <= 2, out = [];
  for (const l of R.log || []) {
    const key = logKey(l.i), it = n.items[key], tags = disc[l.i] || [], kept = it || (R.pins || []).includes(l.i);
    if (!kept && l.kind !== 'shift' && !(easy && tags.length)) continue;
    const short = easy || l.kind === 'shift' ? tags.map(t => (noteOf(sc, t.id) || {}).short).filter(Boolean).join(' ') : '';
    out.push({ key, i: l.i, who: l.to, t: short || l.a, full: l.a, q: l.q, news: l.kind === 'shift', h: it ? it.h : '', own: it ? it.t : '' });
  }
  for (const s of seenNotes(sc, R)) { const key = 's' + s.id, it = n.items[key]; out.push({ key, who: null, src: s.look.source, t: s.look.note, full: s.look.note, h: it ? it.h : '', own: it ? it.t : '' }); }
  return out;
}
export const under = (sc, R, h) => entries(sc, R).filter(e => e.h === h);
// How many notes each heading holds. Counted from what was filed, so it never touches the scenario.
export function counts(R) { const c = Object.fromEntries(HEADS.map(h => [h[0], 0])); for (const it of Object.values(notesOf(R).items)) if (c[it.h] !== undefined) c[it.h]++; return c; }
// Said once, when they are about to stop asking: the headings they left empty. Silent for a player who doesn't use the notebook.
export function emptyLine(R) { const c = counts(R), l = HEADS.filter(h => !c[h[0]]).map(h => `"${h[1]}"`); return !l.length || l.length === HEADS.length ? '' : `Nothing in your notebook under ${l.length > 1 ? `${l.slice(0, -1).join(', ')} or ${l[l.length - 1]}` : l[0]}.`; }
export const sourceOf = (sc, key) => (key[0] === 's' ? (lookOf(sc, key.slice(1)) || {}).source || '' : '');

// What they still want to find out: lines flagged on the brief, and questions of their own.
export function addAsk(R, t) { const n = notesOf(R), v = one(t, 160).trim(); if (!v || n.asks.length >= 12 || n.asks.some(a => a.t === v)) return false; n.asks.push({ t: v, done: false }); return true; }

// Notes from outside this page: the right types and sizes, nothing else.
export function cleanNotes(v) {
  const o = v && typeof v === 'object' ? v : {}, items = o.items && typeof o.items === 'object' && !Array.isArray(o.items) ? o.items : {}, list = x => (Array.isArray(x) ? x : []);
  return { items: Object.fromEntries(Object.entries(items).filter(([k, x]) => /^[ls][\w-]{1,40}$/.test(k) && x && OK.has(x.h)).slice(0, 60).map(([k, x]) => [k, { h: x.h, t: typeof x.t === 'string' ? one(x.t) : '' }])),
    asks: list(o.asks).filter(a => a && typeof a.t === 'string' && a.t.trim()).slice(0, 12).map(a => ({ t: one(a.t, 160), done: !!a.done })), ok: list(o.ok).filter(x => typeof x === 'string').slice(0, 12).map(x => x.slice(0, 12)) };
}

// Figures in a line somebody said, as they said them. For a click that saves typing one out.
const NUMS = /\$\d[\d,.]*\d ?(?:k|m|million|thousand)?\b|\b\d[\d,.]*(?: to \d[\d,.]*)? ?(?:%|percent\b|(?:business |working )?(?:days?|hours?|minutes?|weeks?|months?|seconds?)\b)/gi;
export const figures = (t, n = 3) => [...new Set((String(t).match(NUMS) || []).map(x => x.trim()))].slice(0, n);
