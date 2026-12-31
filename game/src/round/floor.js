// Walking the floor, the DOM side: who is here, what to look round, the prompt over what E would do, the numbered
// talks with staff, and what happens when you use a person, a thing, the whiteboard or the door. The scene is
// scenes/Office.js; the two talk over the bus (docs/FLOORS.md). Without a canvas (calm look) the same people and
// things are a plain list.
import { uiK, uiW, rectOf } from '../ui/scale.js';
import './floor.css';
import { bus } from '../bus.js';
import { esc, firstName } from '../core/text.js';
import { SET, calmMotion } from '../core/settings.js';
import { world } from '../world/state.js';
import { person } from '../core/round-state.js';
import { floorData, looksOf, lookOf, staffOf, hasSeen, seenCount, backLine } from '../core/floor.js';
import { planFor, floorOf } from '../floors/index.js';
import { speech } from '../hud/speech.js';
import { $, $$, sfx } from './dom.js';
import { openLook } from './looks.js';

export const floorOn = () => SET.look !== 'calm';
// Which steps are a document you can put down to walk round the building.
const DOCS = { framing: 'the problem card', plan: 'the plan', design: 'the design', review: "Sam's questions", exec: 'the note', selfgrade: 'your own grade' };
export const canRoam = C => !!(C.R && floorOn() && DOCS[C.R.scr]);
export const docName = scr => DOCS[scr] || 'your work';
export const walking = C => !!(C.R && floorOn() && !C.looking && ((C.R.scr === 'discovery' && !C.R.with) || C.roaming));

// Tell the scene what is going on. Called from every render.
export function stage(C) {
  const R = C.R, was = world.floorMode; let m = { mode: 'wait', id: null };
  if (R && floorOn()) {
    if (C.looking) m = { mode: 'look', id: C.looking }; else if (walking(C)) m = { mode: 'walk', id: null };
    else if (R.scr === 'discovery') m = { mode: 'talk', id: R.with }; else if (R.scr !== 'brief') m = { mode: 'desk', id: null };
  }
  const b = document.body.classList; b.toggle('rd-walk', m.mode === 'walk'); b.toggle('rd-look', m.mode === 'look');
  world.floorRound = R; world.floorDesk = !R ? null : R.scr === 'discovery' ? 'Write the problem card' : canRoam(C) ? `Back to ${DOCS[R.scr]}` : null;
  world.floorMode = m;
  if (!was || was.mode !== m.mode || was.id !== m.id) { if (m.mode !== 'walk') speech().endScript(); bus.emit('floor:mode', m); }
}
export const spotOf = C => { const o = world.office; if (!o || !C.sc || !C.R || o.plan !== planFor(C.sc.id) || !(C.R.scr === 'discovery' || C.roaming)) return null; const w = o.where(); return { x: w.x, y: w.y, facing: w.facing }; };

/* ---------- the walking HUD ---------- */
const roomOf = (sc, id) => { const f = floorOf(sc.id), q = (f.plan.people || {})[id]; return q ? q.room || f.roomAt(q.x * 16, q.y * 16 - 2) : ''; };
// Where someone is, in one set of words for the brief, the walking list and the talk: the room they are in.
export const placeOf = (sc, c) => roomOf(sc, c.id) || c.place;
export function walkHUD(C, { por, hint = '', budget = '' }) {
  const sc = C.sc, R = C.R, disc = R.scr === 'discovery', s = seenCount(sc, R);
  const chips = sc.cast.map((c, k) => { const n = R.log.filter(l => l.to === c.id && l.q).length, room = placeOf(sc, c);
    return `<button class="chip" data-id="${c.id}" aria-label="Go and talk to ${esc(c.name)}, ${esc(c.role)}, ${esc(room)}">${por(C, c.id, 'neutral')}<span><span class="nm">${esc(firstName(c.name))}</span><span class="rl">${esc(c.role)}</span><span class="rm">${esc(room)}${n ? ` · asked ${n}` : ''}</span></span>${k < 9 ? `<span class="key" aria-hidden="true">${k + 1}</span>` : ''}${R.log.some(l => l.to === c.id && l.fresh) ? '<span class="dot" title="New"></span>' : ''}</button>`; }).join('');
  return `<div class="wrap fl-hud">${disc && !R.log.some(l => l.q) ? '<p class="fl-goal">Find out what is really going wrong here before you write anything down.</p>' : ''}${budget}
    <div class="chips" role="group" aria-label="Stakeholders">${chips}</div>
    ${s.of ? `<div class="fl-seen" aria-label="Looked at ${s.n} of ${s.of} things here"><span>Looked at ${s.n} of ${s.of}</span><span class="pips">${looksOf(sc).map((l, i) => `<i class="${i < s.n ? 'on' : ''}"></i>`).join('')}</span></div>` : ''}
    ${hint}<div class="fl-how">${disc ? (world.touch ? 'Walk with the stick, or tap where to go.' : 'Arrows or WASD to walk. E to talk or look. Numbers go straight to someone.') : `You put down ${DOCS[R.scr]}. It's saved.`}</div></div>
    <button type="button" class="fl-prompt" id="flPrompt" hidden></button>`;
}
export function bindWalk(C) {
  $$('.chip', C.main).forEach(el => el.onclick = () => useFloor(C, { kind: 'person', id: el.dataset.id, chip: true }));
  const p = $('#flPrompt', C.main); if (p) { p.onclick = () => bus.emit('hud:interact', {}); paintPrompt(C); }
}
const VERB = { person: 'Talk to', staff: 'Talk to', look: 'Look at', desk: '', door: '' };
let NEAR = null, raf = 0;
export function onNear(C, n) { NEAR = n; paintPrompt(C); }
function paintPrompt(C) {
  const el = C.main && $('#flPrompt', C.main), act = document.querySelector('#hud .act'), on = !!(NEAR && el && walking(C) && !speech().live);
  if (act) { act.classList.toggle('show', !!(on && world.touch)); world.hud?.setAct?.(on ? (NEAR.kind === 'look' ? 'Look' : NEAR.kind === 'desk' ? 'Write' : 'Talk') : 'Enter'); }
  if (!el) return; el.hidden = !on; if (!on) return;
  const seen = NEAR.kind === 'look' && hasSeen(C.R, NEAR.id);
  el.innerHTML = `${world.touch ? '' : '<kbd>E</kbd>'}<span>${VERB[NEAR.kind] ? VERB[NEAR.kind] + ' ' : ''}<b>${esc(NEAR.kind === 'staff' || NEAR.kind === 'person' ? firstName(NEAR.label) : NEAR.label)}</b>${NEAR.sub ? `<small>${esc(NEAR.sub)}</small>` : seen ? '<small>seen</small>' : ''}</span>`;
  place(C); if (!raf) raf = requestAnimationFrame(function f() { raf = 0; if (place(C)) raf = requestAnimationFrame(f); });
}
function place(C) {
  const el = C.main && $('#flPrompt', C.main), o = world.office, t = o && o.near; if (!el || el.hidden) return false; if (!t) return true;
  const a = o.anchorAt(t.x, t.kind === 'look' || t.kind === 'desk' ? (t.top ?? t.y - 30) - 6 : t.y - 40)(), w = el.offsetWidth, h = el.offsetHeight, K = uiK();
  el.style.left = Math.round(Math.max(8, Math.min(uiW() - w - 8, a.x / K - w / 2))) + 'px'; el.style.top = Math.round(Math.max(topOf() + 6, a.top / K - h)) + 'px'; return true;
}
const topOf = () => { const e = document.querySelector('#round .rd-top'); return e ? rectOf(e).bottom : 0; };

/* ---------- using things ---------- */
export function useFloor(C, u) {
  const R = C.R, sc = C.sc; if (!R || C.busy || !u) return;
  if (u.kind === 'door') { stepOut(C); return; }
  if (u.kind === 'away') { stepAway(C); return; }
  if (!walking(C) && !(u.kind === 'person' && R.scr === 'discovery')) return;
  if (u.kind === 'desk') { atDesk(C); return; }
  if (u.kind === 'look') { openLook(C, u.id); return; }
  if (u.kind === 'staff') { staffTalk(C, u.id); return; }
  if (u.kind === 'person') { if (R.scr === 'discovery') C.pickPerson(u.id); else if (u.chip) bus.emit('floor:go', { kind: 'person', id: u.id }); else recap(C, u.id); }
}
const nearTo = (key, d = 46) => () => { const o = world.office; if (!o) return false; const p = o.staff.find(s => s.staffId === key) || o.people.get(String(key).toLowerCase().replace(/[^a-z0-9]+/g, '')); return !!p && Math.hypot(o.px - p.s.x, o.py - p.s.y) < d; };
function talk(C, o) {
  const scene = world.office; if (!scene) return null; scene.hold?.(o.id, true);
  const t = speech().script({ ...o, key: 'floor', anchor: scene.anchorFor(o.id), bounds: scene.bubbleBounds(60), near: nearTo(o.id), reduced: calmMotion(),
    portrait: scene.faceOf?.(o.id), onLine: (i) => { sfx('blip'); bus.emit('floor:said', { id: o.id }); setTimeout(() => { const el = document.querySelector('#speech .script .sp-text'); if (el) bus.emit('face:talk', { el, ms: Math.min(5000, String(o.lines[i] || '').length * 42) }); }, 0); }, onClose: done => { world.office?.hold?.(o.id, false); o.done && o.done(done); paintPrompt(C); } });
  paintPrompt(C); return t;
}
function staffTalk(C, id) {
  const sc = C.sc, R = C.R, st = staffOf(sc, id); if (!st) return; const look = st.look && lookOf(sc, st.look);
  talk(C, { id, name: st.name, role: st.role, speaker: id, lines: st.lines, action: look ? { label: look.kind === 'shadow' ? 'Pull up a chair' : 'Take a look', fn: () => openLook(C, look.id) } : null,
    done: all => { if (!all) return; R.heard = Array.isArray(R.heard) ? R.heard : []; if (!R.heard.includes(id)) { R.heard.push(id); C.save(); } } });
}
// After discovery nobody takes new questions, but anyone will tell you again what they told you.
function recap(C, id) {
  const sc = C.sc, R = C.R, p = person(sc, id), got = R.log.filter(l => l.to === id && l.q && (l.hits || []).length).slice(-5);
  talk(C, { id, name: p.name, role: p.role, speaker: id, lines: got.length ? [`${backLine(sc, id).split(/(?<=[.!?])\s/)[0]} I can go over what I told you.`, ...got.map(l => l.a)] : ["We didn't get to talk about much, and I'm on my way into something. Go with what you've got."] });
}
function atDesk(C) {
  const R = C.R; if (R.scr !== 'discovery') { roam(C, false); return; }
  C.overlay(`<div class="frame" role="dialog" aria-modal="true" aria-label="Finish discovery" style="max-width:420px"><div class="tag">Project room</div><h1>Write the problem card?</h1>
    <p>${R.budget > 0 ? `You have ${R.budget} question${R.budget === 1 ? '' : 's'} left. Once you start writing, nobody takes new ones. You can still walk round and look at things.` : 'You have asked everything you can. Time to write down what the problem is.'}</p>
    <div class="row" style="margin-top:12px"><button class="btn" id="dkGo">Start writing</button><button class="btn ghost" id="dkNo">${R.budget > 0 ? 'Keep asking' : 'Not yet'}</button></div></div>`, ov => {
    $('#dkGo', ov).onclick = () => { C.closeOverlay(); C.endDiscovery(); }; $('#dkNo', ov).onclick = () => C.closeOverlay(); $('#dkGo', ov).focus();
  }, true);
}
export function roam(C, on) { if (on && !canRoam(C)) return; C.roaming = !!on; sfx(on ? 'step' : 'paper'); C.save(true); C.render(); }
export function stepAway(C) { const R = C.R; if (!R || C.busy || R.scr !== 'discovery' || !R.with) return; C.speaker(R.with, 'idle'); R.with = null; C.typeNext = null; sfx('step'); C.save(); C.render(); }
export function stepOut(C) {
  const co = C.sc && C.sc.company, go = () => { C.exitOffice(); C.toast(`Saved. ${co} will be as you left it.`); };
  if (C.save(true)) go(); else C.saveProblem(go);
}

/* ---------- the plain list (calm look) ---------- */
export function plainFloor(C) {
  const sc = C.sc, R = C.R, d = floorData(sc); if (!d) return '';
  const looks = looksOf(sc).map(l => `<button class="btn ghost sm" data-look="${l.id}">${esc(l.title)}${hasSeen(R, l.id) ? ' (seen)' : ''}</button>`).join('');
  const staff = (d.staff || []).filter(s => s.lines && s.lines.length).map(s => `<details class="history"><summary>${esc(s.name)}, ${esc(s.role)}</summary><ol class="fl-lines">${s.lines.map(x => `<li>${esc(x)}</li>`).join('')}</ol></details>`).join('');
  return `<div class="frame fl-plain"><div class="tag">Look around</div>${looks ? `<div class="row">${looks}</div>` : ''}${staff ? `<div class="tag" style="margin-top:12px">Others in the building</div>${staff}` : ''}</div>`;
}
export const bindPlain = C => $$('[data-look]', C.main).forEach(b => b.onclick = () => openLook(C, b.dataset.look));
