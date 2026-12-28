// The Spire on a sheet: the tower with a window for every floor, five wings high, and the floors of one wing beside it.
// The lift, the plain floor list and the result page all draw it. A window is gold once cleared, blue when it is next.
import './tower-map.css';
import { esc } from '../core/text.js';
import { FLOORS, TOP, TOWER, canClimb, nextFloor, floorLabel, floorOf, masterOf, rulesOf, WINGS, starsOf, jobOf } from '../core/tower.js';
import { $$, sfx, icon } from './dom.js';
import { sealFor } from './tower-case.js';

const state = n => (n <= TOWER.top ? (starsOf(n) === 3 ? 'done full' : 'done') : n === nextFloor() ? 'next' : 'shut');
const word = { 'done full': 'cleared, all three stars', done: 'cleared', next: 'next', shut: 'not reached' };
export const wingAt = n => WINGS.find(w => n >= w.from && n <= w.to) || WINGS[0];
// at: the floor you stand on. lit: a floor to light up now. wing: the wing whose floors are listed (its windows are framed).
export function towerPic({ at = 0, lit = 0, wing = 0, small = false } = {}) {
  const tiers = [...WINGS].reverse().map(w => `<div class="tv-wing w${w.id}${w.id === wing ? ' on' : ''}${TOWER.top >= w.to ? ' whole' : ''}">${[2, 1, 0].map(row => `<div>${[0, 1, 2, 3].map(k => { const n = w.from + row * 4 + k, s = state(n), cls = `${s}${n === at ? ' at' : ''}${n === lit ? ' lit' : ''}${n % 4 ? '' : ' boss'}`;
    return small ? `<i class="${cls}"></i>` : `<button class="${cls}" data-look="${n}" aria-label="Floor ${n}, ${esc(floorOf(n).name)}: ${word[s]}" title="${n}. ${esc(floorOf(n).name)}">${n}</button>`; }).join('')}</div>`).join('')}</div>`).join('');
  return `<div class="tv${small ? ' small' : ''}${TOWER.top >= TOP ? ' crowned' : ''}"${small ? ` role="img" aria-label="${TOWER.top} of ${TOP} floors lit"` : ''}><b class="tv-roof"></b>${tiers}<b class="tv-foot"></b></div>`;
}
// The floors of one wing, top one first. act: 'ride' in the lift, 'floor' in the plain list.
export function wingHTML(id, act, here = 0) {
  const w = WINGS[id - 1], { count, clear } = rulesOf(w.from), got = FLOORS.slice(w.from - 1, w.to), stars = got.reduce((t, f) => t + starsOf(f.n), 0), hands = got.filter(f => jobOf(f.n)).length;
  const rows = [...got].reverse().map(f => {
    const open = canClimb(f.n), cleared = f.n <= TOWER.top, best = TOWER.best[f.n];
    const btn = f.n === here ? '<span class="tw-st sm">You are here</span>' : !open ? '<span class="tw-st sm">Not reached</span>' : `<button class="btn sm${cleared ? ' ghost' : ''}" data-${act}="${f.n}">${act === 'ride' ? 'Go' : cleared ? 'Again' : 'Climb'}</button>`;
    return `<div class="tw-floor${cleared ? ' done' : open ? ' next' : ''}${f.boss ? ' boss' : ''}${f.n === here ? ' here' : ''}"><span class="tw-n">${f.n}</span><span class="tw-name"><b>${esc(f.name)} <span class="tw-stars" aria-label="${starsOf(f.n)} of 3 stars">${[1, 2, 3].map(k => icon(k <= starsOf(f.n) ? 'star' : 'star_off')).join('')}</span>${sealFor(f.n)}</b><span class="mute sm">${esc(masterOf(f.n).name)}, ${esc(floorLabel(f))}${best != null ? `, best ${best} of ${rulesOf(f.n).count}` : ''}</span></span>${btn}</div>`;
  }).join('');
  return `<div class="tv-list"><header><b>${esc(w.name)}</b><span>${stars} of ${got.length * 3} stars</span></header><p class="mute sm">Floors ${w.from} to ${w.to}: ${clear} of ${count} opens the stairs. ${hands} are hands-on, 3 are live cases.${w.id === 5 ? ' The last floor asks 7 of 8.' : ''}</p>${rows}</div>`;
}
export const mapHTML = (wing, act, here) => `<div class="tv-room"><div class="tv-side">${towerPic({ at: here, wing })}<p class="tv-key sm"><span><i class="done"></i>cleared</span><span><i class="next"></i>next</span><span><i class="shut"></i>not reached</span></p></div>${wingHTML(wing, act, here)}</div>`;
export function bindMap(pane, look) {
  $$('[data-look]', pane).forEach(b => b.onclick = () => { sfx('click'); look(+b.dataset.look); });
}
