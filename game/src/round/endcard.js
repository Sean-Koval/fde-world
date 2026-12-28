// The end of an engagement: one card on the street with your result, what it earned and the one thing to do next, until
// you close it. It takes the place of the promotion card and of the notes that used to pile up over the city.
import './endcard.css';
import { esc } from '../core/text.js';
import { bus } from '../bus.js';
import { world } from '../world/state.js';
import { SET, calmMotion } from '../core/settings.js';
import { PROFILE, DEFAULT_LOOK } from '../core/profile.js';
import { PRO } from '../core/progress.js';
import { freshMedals, nextMedals } from '../core/medals.js';
import { freshUnlocks, RARITY } from '../core/cosmetics.js';
import { badges, titleOf } from '../core/career.js';
import { standing } from '../core/standing.js';
import { awardImg, awardMeter, nearLine, nextName } from './award.js';
import { unread } from '../core/debriefs.js';
import { startDrill } from './career.js';
import { lookPortrait } from './team.js';
import { $, $$, sfx } from './dom.js';

const tone = v => (/hire/i.test(v) && !/lean/i.test(v) ? 'good' : /no/i.test(v) ? 'bad' : 'mid');
// This round against your earlier ones at the same company.
function against(sid, avg, rep) {
  if (rep) return 'You had seen its answers, so it counts as practice.';
  const best = Math.max(0, ...PRO.hist.filter(x => x.sid === sid).slice(0, -1).map(x => x.avg || 0));
  if (!best) return '';
  return avg > best ? `Your best here yet, up from ${best.toFixed(2)}.` : `Your best here is still ${best.toFixed(2)}.`;
}
function rewards(badgesBefore) {
  const md = freshMedals(), un = freshUnlocks(), bg = badges().filter(b => b.got && !badgesBefore.includes(b.id));
  if (md.items.length) bus.emit('medal:earned', { ids: md.items.map(i => i.id) });
  if (un.items.length) bus.emit('wardrobe:unlocked', { ids: un.items.map(i => i.id) });
  return { medals: md.items, badges: bg, wear: un.items.slice().sort((a, b) => RARITY[b.rarity].rank - RARITY[a.rarity].rank) };
}
const some = (l, n, more) => l.slice(0, n).map(x => `<span class="ui-badge">${esc(x.label || x)}</span>`).join('') + (l.length > n ? `<span class="ec-more">and ${l.length - n} ${more}</span>` : '');

// Where to go from here, as buttons: the next company or drill, and a five-minute drill beside a company. What and why comes from
// where you stand (core/standing.js). A side area is a walk, so its line says the way and the city is the button.
function nextSteps(st) {
  const n = st.now, l = n.kind === 'zone' ? [] : [{ kind: n.kind, id: n.id, label: n.kind === 'drill' ? n.label.replace('Drill:', 'Start the drill:') : n.kind === 'round' ? n.label : `Go to ${n.label}` }];
  const d = n.kind === 'drill' ? null : st.todo.flatMap(t => t.go).find(g => g.kind === 'drill'); if (d) l.push({ kind: 'drill', id: d.id, label: `${d.label}, 5 min` });
  return l;
}
function cardHTML({ sc, res, R, kept, moved, open }, w, st) {
  const last = PRO.hist[PRO.hist.length - 1] || {}, t = tone(res.verdict), P = PROFILE.p, said = against(sc.id, res.avg, last.rep), next = st.now;
  const tier = moved === 'up' ? `<p class="ec-up"><b>Promoted to tier ${PRO.tier}</b>${esc(titleOf(PRO.tier))}</p>`
    : moved === 'down' ? `<p class="ec-down">Back to tier ${PRO.tier} for now. Two strong rounds move you up again.</p>` : '';
  const doors = moved === 'up' && open.length ? `<section><b>${open.length} new compan${open.length === 1 ? 'y' : 'ies'} open</b><p>${some(open, 6, 'more')}</p></section>` : '';
  const medals = w.medals.length ? `<div class="ec-med">${w.medals.slice(0, 4).map(m => `<span>${awardImg(m)}<small>${esc(m.label)}</small></span>`).join('')}</div>${w.medals.length > 4 ? `<p><span class="ec-more">and ${w.medals.length - 4} more</span></p>` : ''}` : '';
  const wear = w.wear.length ? `<p class="ec-wear">${some(w.wear, 3, 'more')}<button type="button" class="ui-btn sm" data-wear>Try ${w.wear.length === 1 ? 'it' : 'them'} on</button></p>` : '';
  const earned = medals || wear || w.badges.length ? `<section class="ec-got"><b>You earned</b>${medals}${w.badges.length ? `<p>${some(w.badges, 3, w.badges.length === 4 ? 'more badge' : 'more badges')}</p>` : ''}${wear}</section>` : '';
  const n = nextMedals(1)[0], near = n && n.close > 0 ? `<section><b>Almost yours</b><div class="ec-near">${awardImg(n, 'aw-s')}<span><b>${esc(nextName(n))}</b>${awardMeter(n)}${esc(nearLine(n))}</span></div></section>` : '';
  const go = nextSteps(st), more = kept && R && (unread(R) || !String(R.take || '').trim());
  return `<div class="promo-card"><div class="promo-badge ui-doc"><p class="promo-k">${esc(sc.company)}</p>
      <img alt="" src="${lookPortrait(P ? P.look : DEFAULT_LOOK, t === 'bad' ? 'neutral' : 'happy', P ? P.name : 'FDE')}">
      <h1 id="promoT" class="ec-v ${t}">${esc(res.verdict)}</h1><p class="mute">${res.avg.toFixed(2)} of 4${said ? `. ${esc(said)}` : ''}</p>${tier}</div>
    <div class="promo-open ui-win">${doors}${earned}${near}
      <section class="ec-next"><b>Next</b><p>${esc(next.kind === 'company' ? `Visit ${next.label}` : next.label)}</p><p class="ec-why">${esc(next.why)}</p>${st.gate ? `<p class="ec-why">${esc(st.gate.line)}</p>` : ''}</section>
      ${more ? `<p class="ec-more-db">${unread(R) ? 'The rest of your debrief is kept with this round.' : 'You can still write your takeaway.'} <button type="button" class="ui-btn flat sm" data-more>Finish the debrief</button></p>` : ''}
      <div class="ec-row">${go.map((g, i) => `<button type="button" class="ui-btn${i ? '' : ' go'}" data-go="${g.kind}:${esc(g.id)}">${esc(g.label)}</button>`).join('')}<button type="button" class="ui-btn${go.length ? ' flat' : ' go'}" data-ok>Back to the city</button></div></div></div>`;
}

export function endCard(C, { sc, res, R, kept, moved, badgesBefore = [], open = [], onClose }) {
  const host = C.root || document.body, w = rewards(badgesBefore);
  const wrap = document.createElement('div'); wrap.className = 'rd rd-float ec-wrap';
  const ov = document.createElement('div'); ov.className = `rd-promo ec${calmMotion() ? ' still' : ''}`;
  ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'promoT');
  ov.innerHTML = cardHTML({ sc, res, R, kept, moved, open }, w, standing());
  wrap.append(ov);
  const prev = document.activeElement;
  const close = (then = onClose) => {
    if (C.endCard !== wrap) return;
    C.endCard = null; wrap.replaceWith(); document.removeEventListener('keydown', key, true);
    try { if (prev && prev.isConnected) prev.focus(); } catch (e) { /* ignore */ }
    if (then) then();
  };
  const key = e => { if (e.key !== 'Tab') e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); close(); } }; // the street stays put meanwhile
  $('[data-ok]', ov).onclick = () => { sfx('click'); close(); }; ov.onclick = e => { if (e.target === ov) close(); };
  // On to the next thing: whatever closing sets off still happens, then you're on your way.
  const on = fn => () => { sfx('click'); close(() => { if (onClose) onClose(); fn(); }); };
  $$('[data-go]', ov).forEach(b => { const [kind, id] = b.dataset.go.split(':'); b.onclick = on(() => (kind === 'drill' ? startDrill(C, id) : C.enter(id))); });
  const more = $('[data-more]', ov); if (more) more.onclick = on(() => C.reopen(R.awardId));
  const wear = $('[data-wear]', ov); if (wear) wear.onclick = () => close(() => C.career('wardrobe'));
  // Up once the street is back in view: under the door's wipe nobody would see it land.
  const t0 = Date.now(), ready = () => SET.look === 'calm' || Date.now() - t0 > 4000 || (world.mode === 'city' && world.hud && !world.hud.irisClosed);
  const show = () => {
    if (C.endCard !== wrap) return;
    if (C.R) { C.endCard = null; return; }
    if (!ready()) { setTimeout(show, 16); return; }
    host.append(wrap); document.addEventListener('keydown', key, true);
    sfx(moved === 'up' ? 'levelup' : tone(res.verdict) === 'good' ? 'success' : 'paper');
    setTimeout(() => { const b = $('.ec-row .go', ov); if (b) b.focus({ preventScroll: true }); }, 30);
  };
  C.endCard = wrap; C.closeEndCard = () => close(null); show();
}
