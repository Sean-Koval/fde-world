// The moment you earn something: a card slides in under the map with the badge or medal, what it was for, how near the
// next level is and what it opened. It never takes the keyboard, never stops the walk, and leaves by itself. Click it to
// see it in the wardrobe. Pictures for badges and medals everywhere else come from awardImg().
import './award.css';
import { esc } from '../core/text.js';
import { bus } from '../bus.js';
import { calmMotion } from '../core/settings.js';
import { medals } from '../core/medals.js';
import { rewardsForAward } from '../core/cosmetics.js';
import { badgeImg } from '../art/people/badge-art.js';
import { medalImg } from '../art/people/medal-art.js';
import { keysTaken } from '../world/held.js';
import { sfx } from '../audio/audio.js';

/** An <img> for one of medals(): a craft badge at its level, or a medal. cls 'aw-s': half size. */
export const awardImg = (m, cls = '') => `<img alt="" class="aw-img ${m.levelled ? 'aw-b' : 'aw-m'} ${cls}" src="${m.levelled ? badgeImg(m.id, { level: m.lv || 1, locked: !m.got }) : medalImg(m.id, { locked: !m.got })}">`;
/** Progress to the next level (or to the medal): squares when it is counted, a bar when it is one score. */
export function awardMeter(m) {
  if (m.levelled ? m.lv === 3 : m.got) return '';
  const next = m.levelled ? ['bronze', 'silver', 'gold'][m.lv] : 'gold';
  if (m.need > 1) return `<div class="aw-seg ${next}" role="img" aria-label="${m.have} of ${m.need}">${Array.from({ length: m.need }, (_, i) => `<i${i < m.have ? ' class="on"' : ''}></i>`).join('')}</div>`;
  return `<div class="aw-seg bar ${next}" role="img" aria-label="${Math.round(m.close * 100)}% of the way"><i class="on" style="flex:${m.close}"></i><i style="flex:${1 - m.close}"></i></div>`;
}

/** What the bar means in words, and the name of what you'd earn next. */
export const nearLine = m => (m.near ? m.near : m.levelled ? `${m.have} of ${m.need} ${m.unit}` : m.need > 1 ? `${m.have} of ${m.need}` : '');
export const nextName = m => (m.levelled ? `${m.name}, ${['bronze', 'silver', 'gold'][m.lv] || 'gold'}` : m.label);

let box = null, timer = null;
const queue = [];
// A menu opened over the card: it waits, then has a few seconds of its own once the menu is shut.
function leave(late) { if (keysTaken()) timer = setTimeout(leave, 400, true); else if (late) timer = setTimeout(leave, 4000); else gone(); }
function gone() { clearTimeout(timer); if (!box) return; const b = box; box = null; b.classList.remove('in'); setTimeout(() => { b.remove(); show(); }, calmMotion() ? 0 : 200); }
function show() {
  if (box || !queue.length) return;
  const items = queue.shift(), one = items.length === 1, all = medals(), m = all.find(x => x.id === items[0].id) || items[0];
  const opens = items.flatMap(i => rewardsForAward(i.id, i.lv)), next = one && m.levelled && m.lv < 3;
  box = document.createElement('button'); box.type = 'button'; box.tabIndex = -1;
  box.className = `aw-card${calmMotion() ? ' still' : ''}${one && (m.lv === 3 || (!m.levelled)) ? ' grand' : ''}`; box.setAttribute('aria-label', 'See it in the wardrobe');
  box.innerHTML = `<span class="aw-pics">${items.slice(0, 3).map(i => awardImg({ ...i, got: true }, one ? '' : 'aw-s')).join('')}<i class="aw-shine"></i></span>
    <span class="aw-txt"><small>${one ? (m.levelled ? (m.lv > 1 ? 'Badge level up' : 'Badge earned') : 'Medal earned') : 'You earned'}</small><b>${one ? esc(m.label) : `${items.length} awards`}</b>
      <span>${one ? esc(m.for) : esc(items.slice(0, 3).map(i => i.name || i.label).join(', ')) + (items.length > 3 ? ` and ${items.length - 3} more` : '')}</span>
      ${next ? `<span class="aw-next">Next: ${['', 'silver', 'gold'][m.lv]}, ${m.have} of ${m.need} ${m.unit}${awardMeter(m)}</span>` : ''}
      ${opens.length ? `<span class="aw-open">Opens ${esc(opens.slice(0, 2).map(i => i.label).join(' and '))}${opens.length > 2 ? ` and ${opens.length - 2} more` : ''}</span>` : ''}</span>`;
  box.onclick = () => { const id = items[0].id; queue.length = 0; gone(); bus.emit('hud:career', { tab: 'wardrobe', medal: id }); };
  (document.getElementById('hud') || document.body).append(box);
  void box.offsetWidth; box.classList.add('in'); sfx(one && m.levelled && m.lv < 3 ? 'success' : 'levelup');
  timer = setTimeout(leave, 6500);
}
/** Show what was just earned: the items freshMedals() returned. Several at once share one card. */
export function awardMoment(items) { if (!items || !items.length) return; queue.push(items); show(); }
export const awardShowing = () => !!box;
