// "Where you stand", at the top of the Career screen: good at, work on, and the one thing to do now (core/standing.js).
import './path.css';
import { esc } from '../core/text.js';
import { standing } from '../core/standing.js';
import { SET } from '../core/settings.js';
import { world } from '../world/state.js';
import { startJourney, whereNow } from '../world/journey.js';
import { icon, $$ } from './dom.js';

const IC = { round: 'door', company: 'door', drill: 'cards', zone: 'map' };
const bar = l => `<span class="cr-lv" aria-label="Level ${l} of 5">${[1, 2, 3, 4, 5].map(k => `<i class="${k <= l ? 'on' : ''}"></i>`).join('')}</span>`;
// The practice places at the city's edges: one press walks you there, the same way a map does (world/journey.js). On the plain
// list, or inside an office, there is nowhere to walk from, so the page says where it is instead.
export const canGo = () => SET.look !== 'calm' && (world.mode === 'city' || (world.mode === 'zone' && !!world.zone?.player && !world.zone.room && !world.zone.floor));
export function goZone(C, id) { C.closeSheet(); if (whereNow() === id) C.toast("You're already there."); else startJourney({ region: id }); }
const act = (g, cls) => (g.kind === 'zone' && canGo() ? `<button type="button" class="btn ${cls} sm" data-pago="zone:${esc(g.id)}">Go to ${esc(g.label)}</button>` : g.kind === 'zone' ?`<span class="pa-zone">${icon('map')}<span><b>${esc(g.label)}</b><small>${esc(g.why)}</small></span></span>` : `<button type="button" class="btn ${cls} sm" data-pago="${g.kind}:${esc(g.id)}">${g.kind === 'company' ? 'Visit ' : ''}${esc(g.label)}</button>`);
export function pathHTML(top = '') {
  const c = standing();
  return `<section class="pa" aria-label="Where you stand">${top}
    <div class="cr-card sug cr-row pa-now">${icon(IC[c.now.kind] || 'flag', { size: 48 })}<div><span class="pa-k">Play next</span><b>${esc(c.now.label)}</b><p class="sm">${esc(c.now.why)}</p></div>${c.now.lesson ? `<button type="button" class="btn ghost sm" data-palesson="${c.now.lesson}">Read the lesson</button>` : ''}${c.now.kind === 'zone' && !canGo() ? '' : `<button type="button" class="btn" data-pago="${c.now.kind}:${esc(c.now.id)}">${c.now.kind === 'round' ? 'Carry on' : c.now.kind === 'drill' ? 'Start' : 'Go there'}</button>`}</div>
    ${c.risk ? `<p class="sm pa-risk">${icon('warn')}<span>${esc(c.risk)}</span></p>` : ''}
    <div class="pa-two">
      <div class="cr-card"><h3>What you're good at</h3>${c.strong.length ? `<ul>${c.strong.map(s => `<li><div class="cr-skt"><b>${esc(s.label)}</b>${bar(s.level)}</div><p class="sm">${esc(s.why)}</p></li>`).join('')}</ul>` : `<p class="sm mute">${c.rounds ? 'Nothing averages 2.8 of 4 yet. The first one that does shows up here, with the round that proved it.' : 'Finish a round and your strongest skills show up here, with the proof.'}</p>`}</div>
      <div class="cr-card"><h3>What to work on</h3>${c.rounds ? `<ol>${c.todo.map(s => `<li><div class="cr-skt"><b>${esc(s.label)}</b>${bar(s.level)}</div><p class="sm">${esc(s.why)}</p><p class="sm cr-hint">${esc(s.tip)}</p><div class="pa-go">${s.go.filter(g => g.id !== c.now.id).map(g => act(g, 'ghost')).join('')}</div></li>`).join('')}</ol>` : '<p class="sm mute">Your first debrief fills this in: the skills that held you back, why, and where to practice each one.</p>'}</div>
    </div></section>`;
}
export function bindPath(C, pane, { drill, lesson }) {
  $$('[data-palesson]', pane).forEach(b => b.onclick = () => lesson(b.dataset.palesson));
  $$('[data-pago]', pane).forEach(b => b.onclick = () => {
    const [kind, id] = b.dataset.pago.split(':');
    if (kind === 'drill') { drill(id); return; }
    if (kind === 'zone') { goZone(C, id); return; }
    C.closeSheet(true); if (kind === 'round' && C.R && C.R.sid === id) return; C.enter(id);
  });
}
