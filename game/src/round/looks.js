// What an object shows when you look at it. Each kind has its own look (a live screen, a wall chart, a pile you go
// through, a binder, a corkboard, a notice, a few minutes beside someone at work). Esc, the cross and a tap outside all
// close it. Reading it puts a line in your notebook with where it came from (core/floor.js has the rules).
import { bus } from '../bus.js';
import { esc, firstName } from '../core/text.js';
import { SET } from '../core/settings.js';
import { person } from '../core/round-state.js';
import { takeLook, argues, staffOf } from '../core/floor.js';
import { world } from '../world/state.js';
import { glyph } from '../ui/ui.js';
import './looks.css';
import { $, sfx } from './dom.js';

const flag = v => { const s = String(v), hot = s.startsWith('!'); return [esc(hot ? s.slice(1) : s), hot]; };
const PAGES = { pile: d => d.cards || [], binder: d => d.pages || [], shadow: d => d.steps || [] };

// The same rows look like what they are written on: a lit screen, a whiteboard, a chalkboard, a corkboard or a sheet of paper.
export function surface(look) {
  const t = `${look.title} ${look.source || ''}`.toLowerCase();
  if (look.kind === 'screen') return /pinned|clipboard|printout|printed|reference page|sign-off/.test(t) ? 'sheet' : 'lit';
  if (/chalk|painted board|price board/.test(t)) return 'chalk'; if (/whiteboard|training board|war room|route board/.test(t)) return 'white'; if (/corkboard|sticky|wall board|wall map/.test(t)) return 'cork'; return 'sheet';
}
const DRAW = {
  screen: (d, i, C, look) => `<div class="lk-screen on-${surface(look)}"><table><thead><tr>${(d.cols || []).map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${(d.rows || []).map(r => `<tr>${r.map(v => { const [t, hot] = flag(v); return `<td${hot ? ' class="hot"' : ''}>${t}</td>`; }).join('')}</tr>`).join('')}</tbody></table>${d.foot ? `<p>${esc(d.foot)}</p>` : ''}</div>`,
  chart: d => `<div class="lk-chart">${chart(d)}${d.foot ? `<p>${esc(d.foot)}</p>` : ''}</div>`,
  board: (d, i, C, look) => `<div class="lk-board on-${surface(look)}">${(d.lines || []).map((l, i) => { const [a, b] = String(l).split(/\s{2,}(.+)/); return `<div class="pin p${i % 4}"><span>${esc(a)}</span>${b ? tally(b) : ''}</div>`; }).join('')}</div>`,
  notice: d => `<div class="lk-paper">${d.head ? `<b>${esc(d.head)}</b>` : ''}<p>${esc(d.text || '')}</p></div>`,
  pile: (d, i) => { const c = d.cards[i], bad = /back|fail|no|reject|late|hold|miss|wrong/i.test(c.stamp || ''); return `<div class="lk-pile"><div class="sheet"><b>${esc(c.head)}</b>${(c.lines || []).map(l => `<p>${esc(l)}</p>`).join('')}${c.stamp ? `<em class="${bad ? 'bad' : ''}">${esc(c.stamp)}</em>` : ''}</div></div>`; },
  binder: (d, i) => { const p = d.pages[i]; return `<div class="lk-binder"><i></i><i></i><i></i><b>${esc(p.title)}</b><p>${esc(p.text)}</p></div>`; },
  shadow: (d, i, C, look) => { const s = d.steps[i], st = staffOf(C.sc, look.at); return `<div class="lk-shadow"><div class="t">${esc(s.t || '')}</div><div class="d"><p>${esc(s.do)}</p>${s.say ? `<blockquote><b>${esc(firstName(st ? st.name : ''))}</b>${esc(s.say)}</blockquote>` : ''}</div></div>`; },
};
// "|||| |||" as drawn tallies
function tally(t) { if (!/^[|\s]+$/.test(t)) return `<span class="v">${esc(t)}</span>`; const n = (t.match(/\|/g) || []).length; return `<span class="tl" aria-label="${n}">${t.trim().split(/\s+/).map(g => `<i class="${g.length >= 5 ? 'x' : ''}">${'<u></u>'.repeat(Math.min(5, g.length))}</i>`).join('')}</span>`; }
// A long label under a narrow bar goes on two lines, and gets smaller only if a single word still won't fit.
function label(t, x, w) {
  const fit = s => s.length * 6.8 <= w - 4, words = t.split(' '), lines = [t]; if (!fit(t) && words.length > 1) { let k = 1, best = 1e9; for (let j = 1; j < words.length; j++) { const m = Math.max(words.slice(0, j).join(' ').length, words.slice(j).join(' ').length); if (m < best) { best = m; k = j; } } lines.splice(0, 1, words.slice(0, k).join(' '), words.slice(k).join(' ')); }
  const long = Math.max(...lines.map(l => l.length)), px = Math.max(9, Math.min(13, Math.floor((w - 4) / long / 0.52)));
  return lines.map((l, j) => `<text x="${x}" y="${lines.length > 1 ? 177 + j * 13 : 182}"${px < 13 ? ` style="font-size:${px}px"` : ''}>${esc(l)}</text>`).join('');
}
function chart(d) {
  const v = d.values || [], n = v.length || 1, max = d.max || Math.max(...v, 1), W = 480, H = 194, b = 30, w = W / n, mark = new Set(d.mark || []), y = q => H - b - (q / max) * (H - b - 14);
  const lab = (d.labels || []).map((l, i) => label(String(l), (i + 0.5) * w, w)).join('');
  const body = d.type === 'line' ? `<polyline points="${v.map((q, i) => `${(i + 0.5) * w},${y(q)}`).join(' ')}"/>${v.map((q, i) => `<circle class="${mark.has(i) ? 'm' : ''}" cx="${(i + 0.5) * w}" cy="${y(q)}" r="4"/>`).join('')}`
    : v.map((q, i) => `<rect class="${mark.has(i) ? 'm' : ''}" x="${i * w + 3}" y="${y(q)}" width="${w - 6}" height="${H - b - y(q)}"/>`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(d.unit || 'Chart')}"><path d="M0 ${H - b}H${W}"/>${body}${lab}</svg>${d.unit ? `<small>${esc(d.unit)}</small>` : ''}`;
}

export function openLook(C, id) {
  const sc = C.sc, R = C.R; if (!sc || !R) return; const r = takeLook(sc, R, id); if (!r) return;
  const { look, first, found } = r, easy = sc.tier <= 2, d = look.data || {}, pages = PAGES[look.kind] ? PAGES[look.kind](d) : null, n = pages ? pages.length : 1; let i = 0;
  const a = easy && argues(sc, R, look); if (first) { if (easy || !found) C.newNotes++; C.save(); bus.emit('floor:seen', { id }); }
  C.looking = id; sfx('paper');
  const after = () => { C.looking = null; C.render(); };
  const pic = world.office?.pictureOf?.(id);
  C.overlay(`<div class="look k-${look.kind}" role="dialog" aria-modal="true" aria-label="${esc(look.title)}"><div class="lk-top">${pic ? `<img class="lk-pic" alt="" src="${pic}">` : ''}<span><b>${esc(look.title)}</b><small>${esc(look.source || '')}</small></span><button type="button" class="lk-x" aria-label="Close">${glyph('close')}</button></div>
    <div class="lk-body" id="lkB"></div><div class="lk-foot"><div class="lk-note" id="lkN"></div><div class="row">${n > 1 ? '<button class="btn ghost sm" id="lkP">Back</button><span class="lk-n" id="lkC"></span><button class="btn sm" id="lkF">Next</button>' : ''}<button class="btn sm" id="lkD">Done</button></div></div></div>`, ov => {
    const draw = () => {
      const last = i === n - 1; $('#lkB', ov).innerHTML = (DRAW[look.kind] || DRAW.notice)(d, i, C, look); $('#lkB', ov).scrollTop = 0;
      if (n > 1) { $('#lkC', ov).textContent = `${i + 1} of ${n}`; $('#lkP', ov).disabled = i === 0; $('#lkF', ov).hidden = last; } $('#lkD', ov).hidden = !last;
      $('#lkN', ov).innerHTML = !last ? '' : `${look.remark ? `<p>${esc(look.remark)}</p>` : ''}${a ? `<p class="odd">That doesn't sit with what ${esc(firstName(person(sc, a.to).name))} told you.</p>` : ''}<span class="kind${easy && found ? ' new' : ''}">${easy && found ? 'New finding, in your notebook' : 'In your notebook'}</span>`;
    };
    const step = k => { const j = Math.max(0, Math.min(n - 1, i + k)); if (j !== i) { i = j; sfx('paper'); draw(); } };
    if (n > 1) { $('#lkP', ov).onclick = () => step(-1); $('#lkF', ov).onclick = () => { step(1); if (i === n - 1) $('#lkD', ov).focus(); }; }
    $('#lkD', ov).onclick = $('.lk-x', ov).onclick = () => C.closeOverlay();
    ov.lookKey = e => { const k = e.key.toLowerCase(); if (k === 'arrowright') step(1); else if (k === 'arrowleft' || k === 'backspace' || k === 'q') step(-1); else if (k === 'e' || (k === ' ' || k === 'enter') && !(e.target.closest && e.target.closest('button'))) { if (e.repeat) return true; if (i < n - 1) step(1); else C.closeOverlay(); } else return false; return true; };
    draw(); const f = n > 1 ? $('#lkF', ov) : $('#lkD', ov); try { f.focus({ preventScroll: true }); } catch (e) { /* jsdom */ }
  }, true);
  C.overlayEl.onGone = after; C.stage();
  if (first && found && easy) setTimeout(() => sfx('success'), 250);
}
