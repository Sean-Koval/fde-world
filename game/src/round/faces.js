// Live faces: any portrait on the page made by art/people.js blinks now and then, and moves its mouth while its person
// is talking. Nothing to call for blinking; mark who talks with talkFace(img, ms) or a data-talk="1" on the image.
// It swaps the picture's address between ready-made drawings of the same face, so layouts never move.
import { bus } from '../bus.js';
import { People, $$ } from './dom.js';
import { calmMotion } from '../core/settings.js';

const TICK = 70;
const live = new WeakMap();       // img -> { base, next, step, talkTo, mouth }
let timer = null;

const BLINK = [['half', 1], ['shut', 1], ['half', 1]];
const MOUTHS = [1, 2, 0, 3, 1, 0, 2, 1, 3, 0];

function variant(face, o) { try { return People.mod.portraitURL(face.spec, face.mood, o); } catch (e) { return null; } }
function visible(img) { const r = img.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.top < innerHeight; }

function tick() {
  const m = People.mod;
  if (!m || !m.faceOf || document.hidden || calmMotion()) return;
  const now = performance.now();
  for (const img of $$('img.por, img.tm-por, img[data-face]')) {
    let s = live.get(img);
    // the page may have put another face or mood here since: start again from that
    if (!s || (img.src !== s.shown && img.src !== s.base)) {
      if (!m.faceOf(img.src)) continue;
      s = { base: img.src, shown: img.src, face: m.faceOf(img.src), next: now + 600 + Math.random() * 3800, step: -1, m: 0, talkTo: s ? s.talkTo : 0 };
      live.set(img, s);
    }
    const talking = now < s.talkTo || img.dataset.talk === '1';
    const due = s.step >= 0 || now >= s.next;
    if (!talking && !due && s.shown === s.base) continue;
    if (!visible(img)) continue;
    const o = {};
    if (due) {
      s.step++;
      if (s.step >= BLINK.length) { s.step = -1; s.next = now + (Math.random() < 0.18 ? 180 : 2200 + Math.random() * 3600); } else o.eyes = BLINK[s.step][0];
    }
    if (talking) { s.m += 0.5 + Math.random() * 0.4; o.mouth = MOUTHS[Math.floor(s.m) % MOUTHS.length]; }
    const u = o.eyes || o.mouth != null ? variant(s.face, o) : s.base;
    if (u && u !== s.shown) { s.shown = u; img.src = u; s.shown = img.src; }
  }
}
export function startFaces() {
  if (timer || typeof document === 'undefined') return;
  timer = setInterval(tick, TICK);
  // a line being typed out: the portrait beside it speaks until the line is done
  bus.on('face:talk', ({ el, ms }) => { const box = el && el.closest && el.closest('.dlg, .react, .memo, .frame, .town-script, .sp-bubble.script'); talkFace(box && box.querySelector('.por, img[data-face]'), ms); });
}
/** This person is speaking for the next ms milliseconds (0 stops them). */
export function talkFace(img, ms = 1500) {
  if (!img) return;
  let s = live.get(img); if (!s && People.mod && People.mod.faceOf && People.mod.faceOf(img.src)) { s = { base: img.src, shown: img.src, face: People.mod.faceOf(img.src), next: performance.now() + 2000, step: -1, m: 0, talkTo: 0 }; live.set(img, s); }
  if (s) s.talkTo = ms > 0 ? performance.now() + ms : 0;
}
/** How long a line takes to say, for talkFace: a little under reading speed. */
export const talkMs = text => Math.max(700, Math.min(6000, String(text || '').length * 42));
