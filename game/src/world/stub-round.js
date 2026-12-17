// WORLD STUB of the round UI. Used only when game/src/round/index.js is missing or fails to start, so the world
// can be played and tested on its own. The real round owner replaces all of this.
import { bus } from '../bus.js';
import index from '../data/index.json';

export function initStubRound({ root }) {
  bus.on('world:enter', ({ scenarioId }) => {
    const s = index.scenarios.find(x => x.id === scenarioId);
    if (!s) return;
    const cast = s.cast.map(c => ({ ...c }));
    const exec = { id: 'exec', name: s.executive?.name || 'Executive', role: s.executive?.role || 'CEO' };
    bus.emit('round:open', { scenarioId, cast, executive: exec });
    root.innerHTML = `<div style="padding:18px;font-family:var(--pixel);color:var(--ink);max-width:560px">
      <div style="font-size:14px;margin-bottom:8px">${s.company}</div>
      <div style="font-family:var(--body);font-size:14px;line-height:1.5;color:var(--ink-dim)">The round UI is not loaded in this build (world stub).
      You are inside the office with ${cast.map(c => c.name).join(', ')}.</div>
      <button id="stub-leave" style="margin-top:14px;font-family:var(--pixel);padding:8px 12px;background:#f2c14e;border:2px solid #0b0c14;cursor:pointer">Leave the office</button></div>`;
    root.querySelector('#stub-leave').onclick = () => { root.innerHTML = ''; bus.emit('round:closed', { scenarioId, verdict: null }); };
  });
}
