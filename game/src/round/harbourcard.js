// The card that shows what came up at the end of the long pier, and the harbor log: one small window over the street
// (docs/UI_STYLE.md). It holds the keyboard while it is open, like any sheet, and gives it back when it closes.
import './harbourcard.css';
import { icon, winBar, holdFocus } from '../ui/ui.js';
import { sfx } from '../audio/audio.js';
import { catchURL } from '../art/pierfish.js';
import { FINDS, NOTES, TOTAL, WHEN, loadLog, found } from '../core/harbourlog.js';

let el = null, free = null;
const pic = (id, cls = '') => `<img class="hb-pic ${cls}" src="${catchURL(id)}" alt="" draggable="false">`;
export const cardOpen = () => !!el;
export function closeCard() {
  if (!el) return; el.remove(); el = null;
  if (!document.body.dataset.rdSheet) document.body.classList.remove('rd-sheet-open'); // (a real sheet opened meanwhile keeps it)
  const f = free; free = null; setTimeout(() => f?.(), 0);
}
export function openCard(label, html, bind, focus) {
  const again = !!el;
  if (!el) { el = document.createElement('div'); el.id = 'harbor-card'; el.className = 'ui-back'; document.body.appendChild(el); document.body.classList.add('rd-sheet-open'); }
  el.innerHTML = `<div class="ui-win hb-win" tabindex="-1" role="dialog" aria-modal="true" aria-label="${label}"${again ? ' style="animation:none"' : ''}>${html}</div>`;
  if (!again) {
    free = holdFocus(el); el.addEventListener('pointerdown', (e) => { if (e.target === el) closeCard(); });
    el.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); closeCard(); } if (e.key !== 'Tab') e.stopPropagation(); });
  }
  el.querySelector('[data-ui-close]').onclick = () => { sfx('click'); closeCard(); };
  bind(el); (el.querySelector(focus) || el.querySelector('[data-ui-close]')).focus({ preventScroll: true });
}
const bar = (n) => `<div class="hb-count"><span>${n} of ${TOTAL} found</span><span class="ui-meter"><i style="width:${(100 * n / TOTAL).toFixed(1)}%"></i></span></div>`;

export function catchCard(c, { log = loadLog(), first = true, again } = {}) {
  const note = c.kind === 'note', n = found(log), t0 = performance.now();
  openCard(c.name, `${winBar(note ? 'A note in a bottle' : c.name)}
    <div class="ui-body hb-body"><div class="hb-sea">${pic(note ? 'note' : c.id, 'big')}${first ? '<span class="ui-badge hb-new">New</span>' : ''}</div>
    ${note ? `<div class="ui-doc hb-note"><p>${c.text}</p></div>` : `<p class="hb-text">${c.text}</p>${c.when ? `<p class="hb-when">${icon(ICON[c.when])}<span>${WHEN[c.when]} only</span></p>` : ''}`}
    ${bar(n)}</div>
    <div class="ui-foot"><button type="button" class="ui-btn flat" data-hb="log">Harbor log</button><button type="button" class="ui-btn go" data-hb="go">Cast again</button></div>`, (e) => {
    e.querySelector('[data-hb=log]').onclick = () => { sfx('click'); logCard({ again }); };
    e.querySelector('[data-hb=go]').onclick = () => { if (performance.now() - t0 < 350) return; sfx('click'); closeCard(); again?.(); }; // (the press that landed it is not a press here)
  }, '[data-hb=go]');
}
const ICON = { spring: 'leaf', summer: 'sun', fall: 'leaf', winter: 'snow', night: 'moon', rain: 'rain' };
let tab = 'finds';
export function logCard({ again } = {}) {
  const log = loadLog(), nf = FINDS.filter(f => log.got[f.id]).length, nn = NOTES.filter(f => log.got[f.id]).length;
  const finds = `<ul class="hb-grid">${FINDS.map(f => { const k = log.got[f.id]; return `<li class="ui-box${k ? '' : ' well off'}"${k ? ` data-tip="${f.text.replace(/"/g, '&quot;')}" tabindex="0"` : ''}>${pic(f.id, k ? '' : 'dark')}<b>${k ? f.name : 'Not yet'}</b><span>${k ? (k === 1 ? 'Once' : `${k} times`) : f.when ? `${WHEN[f.when]}` : 'Any day'}</span></li>`; }).join('')}</ul>`;
  const got = NOTES.filter(x => log.got[x.id]), notes = got.length ? `<div class="ui-doc hb-notes"><ol>${got.map(x => `<li>${x.text}</li>`).join('')}</ol></div>${nn < NOTES.length ? `<p class="hb-more">${NOTES.length - nn} more out there somewhere.</p>` : ''}`
    : `<div class="ui-empty hb-none">${pic('note', 'dark')}<p>Bottles drift in with the tide. Each one holds a field note about the job.</p></div>`;
  openCard('Harbor log', `${winBar('Harbor log', { ic: 'book' })}
    <div class="ui-body hb-body log">${bar(nf + nn)}<div class="ui-tabs" role="tablist"><button type="button" class="ui-tab" role="tab" data-tab="finds" aria-selected="${tab === 'finds'}">Finds ${nf}/${FINDS.length}</button><button type="button" class="ui-tab" role="tab" data-tab="notes" aria-selected="${tab === 'notes'}">Field notes ${nn}/${NOTES.length}</button></div>${tab === 'finds' ? finds : notes}</div>
    <div class="ui-foot"><span class="hb-fine">Just for fun. Nothing here is scored.</span><button type="button" class="ui-btn go" data-hb="go">Cast a line</button></div>`, (e) => {
    e.querySelectorAll('[data-tab]').forEach(b => { b.onclick = () => { if (tab === b.dataset.tab) return; tab = b.dataset.tab; sfx('click'); logCard({ again }); el.querySelector(`[data-tab=${tab}]`).focus(); }; });
    e.querySelector('[data-hb=go]').onclick = () => { sfx('click'); closeCard(); again?.(); };
  }, '[data-hb=go]');
}
