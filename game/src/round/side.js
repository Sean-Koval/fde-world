// Pieces of screen the side areas share: what the customer told you, the star line with a reason each, the running
// log, and "defend your choices". Logic in core/side.js; look in side.css.
import './side.css';
import { esc } from '../core/text.js';
import { SET, calmMotion } from '../core/settings.js';
import { $, $$, sfx, portraitURL, People, glyph } from './dom.js';

export const starRow = (n, max = 3) => `<span class="sd-stars" role="img" aria-label="${n} of ${max} stars">${'<i class="on"></i>'.repeat(n)}${'<i></i>'.repeat(Math.max(0, max - n))}</span>`;
export const seal = (on = true) => (on ? '<span class="sd-seal" title="You sailed through it and could say why">Defended</span>' : '');
export const faceOf = (id, role, seed, mood = 'neutral', name = '') => { let spec = null; try { spec = People.mod ? People.mod.lookFor(id, role, { seed }) : null; } catch (e) { spec = null; } return `<img class="por" src="${portraitURL(spec, mood, name, id)}" alt="">`; };
export const still = () => calmMotion() || !!SET.fast;

// facts: [{ who, says, fresh }]: notes from the customer, pinned in a row. `fresh` marks one you just asked for.
export const factsHTML = (facts, title = 'What the customer told you') => `<div class="sd-facts"><div class="sd-cap">${esc(title)}</div>${facts.length
  ? facts.map(f => `<figure class="sd-note${f.fresh ? ' fresh' : ''}"><blockquote>${esc(f.says)}</blockquote>${f.who ? `<figcaption>${esc(f.who)}</figcaption>` : ''}</figure>`).join('') : '<p class="mute sm">Nothing yet.</p>'}</div>`;

// lines: [{ on, label, why }], one per star: each says what earned or lost it.
export function scoreHTML({ title, sub = '', lines, best, defended }) {
  const n = lines.filter(l => l.on).length;
  return `<div class="sd-score${n >= 2 ? ' ok' : ''}"><div class="sd-sh"><b>${esc(title)}</b>${starRow(n, lines.length)}${best ? '<span class="sd-new">New best</span>' : ''}${seal(defended)}</div>
    ${sub ? `<p class="sm">${esc(sub)}</p>` : ''}<ul class="sd-lines">${lines.map(l => `<li class="${l.on ? 'on' : 'off'}"><i aria-hidden="true"></i><span><b>${esc(l.label)}</b> ${esc(l.why)}</span><span class="sr">${l.on ? 'earned' : 'not earned'}</span></li>`).join('')}</ul></div>`;
}

// The run, told line by line. events: [{ t, text, tone: 'ok'|'warn'|'bad'|'' }]. onStep(k) fires as each shows;
// onDone when the last has. Press Skip (or fast mode, reduced motion) to see it all at once.
export const feedHTML = (cap = 'What happened') => `<div class="sd-feed"><div class="sd-cap">${esc(cap)}<button class="btn ghost sm" data-skip>Skip ahead</button></div><ol aria-live="polite"></ol></div>`;
export const feedLine = e => `<li class="${e.tone || ''}"><span class="sd-t">${esc(e.t)}</span><span>${esc(e.text)}</span></li>`;
export function runFeed(pane, events, { ms = 280, onStep, onDone } = {}) {
  const ol = $('.sd-feed ol', pane), skip = $('[data-skip]', pane); let k = 0, timer = 0, over = false;
  const show = () => { ol.insertAdjacentHTML('beforeend', feedLine(events[k])); ol.scrollTop = ol.scrollHeight; onStep?.(k, events[k]); k++; };
  const end = () => { if (over) return; over = true; clearTimeout(timer); while (k < events.length) show(); if (skip) skip.remove(); onDone?.(); };
  const tick = () => { if (over || !ol.isConnected) { over = true; return; } if (k >= events.length) { end(); return; } const e = events[k]; show(); if (e.tone) sfx(e.tone === 'bad' ? 'fail' : e.tone === 'ok' ? 'pop' : 'blip'); timer = setTimeout(tick, e.hold || ms); };
  if (skip) skip.onclick = end;
  if (still()) end(); else tick();
  return { end, stop: () => { over = true; clearTimeout(timer); } };
}

// Two questions about your own choices. st: { qs, picks: [], i: 0 }.
export function defendHTML(st, who = '') {
  const q = st.qs[st.i], pick = st.picks[st.i], done = pick != null;
  return `<div class="sd-defend"><div class="sd-cap">${esc(who || 'They ask you why')} · ${st.i + 1} of ${st.qs.length}</div><p class="sd-q">${esc(q.q)}</p>
    <div class="sd-opts">${q.options.map((o, k) => `<button data-why="${k}" class="${done ? (k === q.answer ? 'right' : k === pick ? 'wrong' : 'dim') : ''}"${done ? ' disabled' : ''}><kbd>${done && k === q.answer ? glyph('check') : done && k === pick ? glyph('close') : k + 1}</kbd><span>${esc(o)}</span></button>`).join('')}</div>
    ${done ? `<div class="sd-because ${pick === q.answer ? 'ok' : 'no'}" role="status"><b>${pick === q.answer ? 'That holds up.' : 'They aren\'t convinced.'}</b> ${esc(q.why)}</div><div class="row"><button class="btn" data-whynext>${st.i + 1 < st.qs.length ? 'Next question' : 'See the result'}</button></div>` : ''}</div>`;
}
// redraw() draws the sheet again; done() runs after the last one.
export function bindDefend(pane, st, redraw, done) {
  const choose = k => { if (st.picks[st.i] != null || !(k >= 0 && k < st.qs[st.i].options.length)) return; st.picks[st.i] = k; sfx(k === st.qs[st.i].answer ? 'success' : 'fail'); redraw('[data-whynext]'); };
  $$('[data-why]', pane).forEach(b => { b.onclick = () => choose(+b.dataset.why); });
  const nx = $('[data-whynext]', pane); if (nx) nx.onclick = () => { sfx('paper'); if (st.i + 1 < st.qs.length) { st.i++; redraw('[data-why="0"]'); } else done(); };
  return e => { if (e.ctrlKey || e.metaKey || e.altKey) return false; if (/^[1-4]$/.test(e.key)) { e.preventDefault(); choose(+e.key - 1); return true; } return false; };
}
// Draw a sheet again and put the keyboard back where it was. sel: one selector or several to try in order.
export function refocus(sel) { const p = $('#round .rd-sheet .pane'); const el = p && sel ? [].concat(sel).map(q => $(q, p)).find(Boolean) : null; if (el) try { el.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
