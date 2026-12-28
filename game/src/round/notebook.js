// The notebook on screen: the row that puts an answer under a heading, the Findings page, and the slips from it beside
// each part of the problem card. What it holds and why nothing here points at an answer: core/steps/notes.js.
import './notebook.css';
import { esc, firstName } from '../core/text.js';
import { person, discoveries } from '../core/round-state.js';
import { staffOf } from '../core/floor.js';
import { workOf } from '../core/steps/work.js';
import { HEADS, headName, notesOf, noteFor, fileNote, writeNote, entries, under, counts, addAsk, sourceOf, logKey, figures } from '../core/steps/notes.js';
import { $, $$, sfx, discTags } from './dom.js';
import { flagged } from './steps/brief.js';
import { serviceLogHTML } from './yard.js';
import { workSoFar } from '../core/joins.js';
import { goLiveOn } from '../core/golive.js';

const whoOf = (C, e) => (e.who ? firstName(person(C.sc, e.who).name) : e.src || 'Seen');

/* ---------- put it under a heading ---------- */
// One line: the five headings, and once one is chosen, that heading and room for a line of your own. Pressing the chosen
// heading opens the five again; pressing it there takes the note out. o.live: the answer in front of you, so it starts open.
// o.note: false where the page has its own box for the line. o.word: what the closed button says.
const five = (C, key, live) => { const it = noteFor(C.R, key), n = counts(C.R); return `${live && !it ? '<span class="nf-l">Put in notebook</span>' : ''}${HEADS.map(([h, t, sub]) => { const on = !!it && it.h === h; return `<button type="button" class="nf-h${on ? ' on' : ''}" data-h="${h}" aria-pressed="${on}" data-tip="${esc(on ? 'Press to take it out' : sub)}">${esc(t)}${n[h] ? `<i>${n[h]}</i>` : ''}</button>`; }).join('')}`; };
const shut = (C, key, word, note) => { const it = noteFor(C.R, key); return `<button type="button" class="nf-open${it ? ' on' : ''}"${it ? ` aria-label="Under ${esc(headName(it.h))}. Press to move it"` : ''}>${it ? esc(headName(it.h)) : word || (key[0] === 'l' && C.R.pins.includes(+key.slice(1)) ? 'Pinned. Put it under a heading' : 'Put in notebook')}</button>${it && note ? `<input class="nf-t" maxlength="240" value="${esc(it.t)}" placeholder="What you take from it, in your own words" aria-label="Your note on this" autocomplete="off">` : ''}`; };
export function fileRow(C, key, { live = false, word = '', note = true } = {}) { const open = live && !noteFor(C.R, key); return `<div class="nf${live ? ' live' : ''}" data-nf="${esc(key)}" data-word="${esc(word)}" data-note="${note ? 1 : ''}" role="group" aria-label="Your notebook">${open ? five(C, key, live) : shut(C, key, word, note)}</div>`; }
// after(why, key): 'file' when it moved, 'type' while a line is being written.
export function bindFiles(C, root, after = () => {}) {
  $$('.nf', root).forEach(el => {
    const { nf: key, word, note } = el.dataset, live = el.classList.contains('live');
    const draw = (open, focus) => { el.innerHTML = open ? five(C, key, live) : shut(C, key, word, note); wire(); const b = focus && $(focus, el); if (b) b.focus({ preventScroll: true }); };
    const wire = () => {
      const o = $('.nf-open', el); if (o) o.onclick = () => { sfx('click'); draw(true, noteFor(C.R, key) ? '.nf-h.on' : '.nf-h'); };
      $$('.nf-h', el).forEach(b => { b.onclick = () => { const on = fileNote(C.R, key, b.dataset.h); sfx(on ? 'paper' : 'click'); C.save(); draw(live && !on, on ? '.nf-t' : '.nf-h'); after('file', key); }; });
      const t = $('.nf-t', el); if (t) { t.oninput = () => { writeNote(C.R, key, t.value); C.save(); after('type', key); }; t.onkeydown = e => { if (e.key !== 'Enter' || e.isComposing) return; e.preventDefault(); sfx('click'); const q = live && $('#q', C.main); if (q) q.focus(); else t.blur(); }; }
    };
    wire();
  });
}
// The five headings with how much is under each, for the walking list: what you have, and what is still open.
export function headsHTML(R) { const n = counts(R), left = HEADS.filter(h => !n[h[0]]).length; return `<button type="button" class="nb-mini" data-nb aria-label="Open your notebook. ${left ? `${left} of ${HEADS.length} headings have nothing under them` : 'Something under every heading'}"><b>Your notebook</b>${HEADS.map(([h, t]) => `<span class="${n[h] ? 'on' : ''}">${esc(t)}<i>${n[h] || 'nothing yet'}</i></span>`).join('')}</button>`; }
export const bindHeads = C => { const b = $('[data-nb]', C.main); if (b) b.onclick = () => C.notebook('findings'); };

/* ---------- the sheet ---------- */
const TABS = [['findings', 'Findings'], ['log', 'Log'], ['brief', 'Brief'], ['work', 'Cards'], ['systems', 'Systems']];
const canAsk = (C, id) => C.R.scr === 'discovery' && C.R.budget > 0 && C.sc.cast.some(c => c.id === id) && C.R.with !== id;
const slip = (C, e) => `<div class="find nb-e${e.src ? ' seen' : ''}" data-e="${esc(e.key)}"><b>${esc(whoOf(C, e))}${e.news ? ', news' : ''}</b><p>${esc(e.t)}</p>${e.full !== e.t ? `<details><summary>What they said</summary><p>${esc(e.full)}</p></details>` : ''}${e.h ? `<input class="nf-t" data-own maxlength="240" value="${esc(e.own)}" placeholder="What you take from it, in your own words" aria-label="Your note on this" autocomplete="off">` : ''}<div class="nb-do">${fileRow(C, e.key, { word: 'Put it under a heading', note: false })}${e.who && canAsk(C, e.who) ? `<button type="button" class="nb-ask" data-go="${esc(e.who)}">Ask ${esc(whoOf(C, e))} more</button>` : ''}</div></div>`;
function findings(C) {
  const { sc, R } = C, all = entries(sc, R), loose = all.filter(e => !e.h), n = notesOf(R), flags = flagged(sc, R), asks = [...flags.map(f => ({ id: f.id, t: f.t, done: n.ok.includes(f.id) })), ...n.asks.map((a, k) => ({ k, t: a.t, done: a.done }))];
  const heard = (R.heard || []).map(id => staffOf(sc, id)).filter(Boolean);
  return `${loose.length ? `<h2>Not under a heading yet (${loose.length})</h2>${loose.map(e => slip(C, e)).join('')}` : ''}
    ${HEADS.map(([h, t, sub]) => { const l = all.filter(e => e.h === h); return `<section class="nb-s${l.length ? '' : ' none'}"><h2>${esc(t)}${l.length ? ` (${l.length})` : ''}</h2>${l.length ? l.map(e => slip(C, e)).join('') : `<p>Nothing yet. ${esc(sub)}.</p>`}</section>`; }).join('')}
    <section class="nb-s"><h2>Still to find out</h2>${asks.length ? `<ul class="nb-q">${asks.map(a => `<li><label><input type="checkbox" ${a.id ? `data-ok="${a.id}"` : `data-done="${a.k}"`}${a.done ? ' checked' : ''}><span>${esc(a.t)}${a.id ? '<small>From the brief</small>' : ''}</span></label>${a.id ? '' : `<button type="button" data-cut="${a.k}" aria-label="Take out: ${esc(a.t)}">Take out</button>`}</li>`).join('')}</ul>` : ''}
      <form class="nb-add"><input maxlength="160" placeholder="Something you want to find out" aria-label="Something you want to find out" autocomplete="off"><button class="ui-btn sm">Add</button></form></section>
    ${heard.length ? `<h2>Said in passing</h2>${heard.map(p => `<div class="note2"><b>${esc(p.name)}</b>, ${esc(p.role)}<br>${esc(p.lines.join(' '))}</div>`).join('')}` : ''}`;
}
function logPage(C) {
  const { sc, R } = C, disc = discoveries(sc, R), name = l => esc(firstName(person(sc, l.to).name)); if (!R.log.length) return '<p class="mute">No questions asked yet.</p>';
  return R.log.map(l => `<div class="note2${disc[l.i] ? ' found' : ''}"><div class="q2">${l.q ? `To ${name(l)}: ${esc(l.q)}` : `${name(l)}, unprompted`}</div>${esc(l.a)}${disc[l.i] ? `<div>${discTags(disc[l.i])}</div>` : ''}<div class="nb-do">${fileRow(C, logKey(l.i))}</div></div>`).join('');
}
function briefPage(C) {
  const sc = C.sc, b = sc.brief, hunch = workOf(C.R).brief.hunch;
  return `${hunch.trim() ? `<div class="find"><b>Your first guess</b>${esc(hunch)}</div>` : ''}<div class="find"><b>What they asked for</b>${esc(b.stated_ask)}</div>${b.public_numbers.map(n => `<div class="note2">${esc(n)}</div>`).join('')}<h2>People</h2>${sc.cast.map(c => `<div class="note2">${C.portraitImg(c.id)} <b>${esc(c.name)}</b>, ${esc(c.role)}</div>`).join('')}`;
}
// Every card locked so far, to read again while the next one is written (core/joins.js).
function cardsPage(C) {
  const l = workSoFar(C.R, goLiveOn(C.sc));
  return l.length ? l.map(s => `<section class="nb-w" data-step="${esc(s.step)}"><h2>${esc(s.step)}</h2><dl>${s.rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></section>`).join('') : '<p class="mute">Each card you lock is kept here, so you can read it again while you write the next one.</p>';
}
export function notebookHTML(C, tab) {
  return `<div class="tabs" role="tablist">${TABS.map(([t, l]) => `<button role="tab" aria-selected="${t === tab}" class="${t === tab ? 'on' : ''}" data-tab="${t}">${l}</button>`).join('')}</div>${tab === 'findings' ? findings(C) : tab === 'log' ? logPage(C) : tab === 'work' ? cardsPage(C) : tab === 'systems' ? serviceLogHTML() : briefPage(C)}`;
}
export function bindNotebook(C, pane, tab) {
  const redraw = () => { const b = $('#shB', pane), y = pane.scrollTop; b.innerHTML = notebookHTML(C, tab); bindNotebook(C, pane, tab); pane.scrollTop = y; }, told = () => { C.save(); if (C.onNotes) C.onNotes(); };
  $$('[data-tab]', pane).forEach(b => { b.onclick = () => C.notebook(b.dataset.tab); });
  bindFiles(C, pane, (why, key) => { if (C.onNotes) C.onNotes(); if (why === 'file' && tab === 'findings') { redraw(); const e = $(`[data-e="${key}"] [data-own]`, pane); if (e) { e.focus({ preventScroll: true }); e.scrollIntoView({ block: 'nearest' }); } } });
  $$('[data-own]', pane).forEach(t => { t.oninput = () => { writeNote(C.R, t.closest('[data-e]').dataset.e, t.value); told(); }; t.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); t.blur(); } }; });
  $$('[data-go]', pane).forEach(b => { b.onclick = () => { const id = b.dataset.go; C.closeSheet(); C.pickPerson(id); }; });
  const n = notesOf(C.R);
  $$('[data-ok]', pane).forEach(x => { x.onchange = () => { n.ok = x.checked ? [...n.ok, x.dataset.ok] : n.ok.filter(q => q !== x.dataset.ok); sfx('click'); told(); }; });
  $$('[data-done]', pane).forEach(x => { x.onchange = () => { n.asks[+x.dataset.done].done = x.checked; sfx('click'); told(); }; });
  $$('[data-cut]', pane).forEach(x => { x.onclick = () => { n.asks.splice(+x.dataset.cut, 1); sfx('paper'); told(); redraw(); }; });
  const f = $('.nb-add', pane); if (f) f.onsubmit = e => { e.preventDefault(); if (addAsk(C.R, $('input', f).value)) { sfx('paper'); told(); redraw(); $('.nb-add input', pane).focus({ preventScroll: true }); } };
}

/* ---------- beside a part of the problem card ---------- */
// What you put under these headings, next to the boxes it is for. Your own line goes in with a click; what somebody else
// said is there to read, and only its figures can be picked up, so the card is still written by you.
export function slipsHTML(C, heads, { nums = false, more = '' } = {}) {
  const l = heads.flatMap(h => under(C.sc, C.R, h)), names = heads.map(h => `"${headName(h)}"`).join(' or ');
  if (!l.length && !more) return `<p class="nb-none">Nothing in your notebook under ${esc(names)}. <button type="button" data-nbopen>Look through your notebook</button></p>`;
  return `<div class="nb-slips">${more}${l.map(e => { const own = e.own.trim(), f = nums ? figures(`${own} ${e.full}`, 4) : []; return `<div class="nb-slip"><small>${esc(whoOf(C, e) || sourceOf(C.sc, e.key))}</small><p title="${esc(e.full)}">${esc(e.t)}</p>${own ? `<button type="button" class="own" data-own="${esc(own)}"><span>${esc(own)}</span><i>Use my line</i></button>` : ''}${f.length ? `<div>${f.map(x => `<button type="button" class="fig" data-fig="${esc(x)}">${esc(x)}</button>`).join('')}</div>` : ''}</div>`; }).join('')}</div>`;
}
export function bindSlips(C, el, { line, fig }) {
  $$('[data-nbopen]', el).forEach(b => { b.onclick = () => C.notebook(C.R.log.length ? 'log' : 'findings'); });
  $$('[data-own]', el).forEach(b => { b.onmousedown = e => e.preventDefault(); b.onclick = () => line(b.dataset.own); });
  $$('[data-fig]', el).forEach(b => { b.onmousedown = e => e.preventDefault(); b.onclick = () => fig(b.dataset.fig); });
}
