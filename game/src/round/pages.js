// Pages outside the round: calm company list, progress ladder, notebook and menu sheets.
import { flagged } from './steps/brief.js';
import { placeOf } from '../world/places.js';
import { seenNotes, staffOf, lookOf } from '../core/floor.js';
import { esc, firstName } from '../core/text.js';
import { SET } from '../core/settings.js';
import { AI, aiLabel } from '../core/ai.js';
import { boardOn, boardName } from '../core/board.js';
import { PRO, TIERS, listCompanies, lastPlay } from '../core/progress.js';
import { DIMS, WEAK } from '../core/scoring.js';
import { noteOf, person, discoveries } from '../core/round-state.js';
import { getScenario } from '../core/scenarios.js';
import { $, $$, sfx, icon, discTags } from './dom.js';
import { calmGuideHTML } from './learn.js';
import { serviceLogHTML } from './yard.js';

export function pageList(C) {
  const list = listCompanies();
  const saved = C.savedRound();
  const byTier = [1, 2, 3, 4, 5].map(t => [t, list.filter(c => c.tier === t)]).filter(([, l]) => l.length);
  C.main.innerHTML = `<div class="wrap"><div class="hero"><h1>Forward Deployed</h1><p class="mute">Tier ${PRO.tier}, ${TIERS[PRO.tier - 1]}. Pick a company to start an engagement.</p>
    <div class="row"><button class="btn ghost sm" id="goProg">${icon('icon_star')} Career</button><button class="btn ghost sm" id="goDrill">5-minute drill</button><button class="btn ghost sm" id="goLearn">Learning Center</button><button class="btn ghost sm" id="goTeam">Team board</button><button class="btn ghost sm" id="goMenu">${icon('icon_menu')} Menu</button></div></div>
    ${saved ? '' : calmGuideHTML()}
    ${saved ? `<div class="frame resume"><div class="tag">Round in progress</div><p style="margin:4px 0 8px"><b>${esc(saved.sc.company)}</b>, ${esc(saved.R.scr)} phase.</p><div class="row"><button class="btn" id="resume">Resume</button><button class="btn ghost" id="drop">Leave it</button></div></div>` : ''}
    ${byTier.map(([t, l]) => `<h2>Tier ${t} · ${TIERS[t - 1]}</h2><div class="co-list" role="list">${l.map(c => `<button role="listitem" class="co-item${c.unlocked ? '' : ' locked'}${c.weekly ? ' weekly' : ''}" data-id="${c.id}" aria-label="${esc(c.company)}, tier ${c.tier}${c.unlocked ? '' : ', locked'}${c.verdict ? ', best verdict ' + esc(c.verdict) : ''}">
      <span class="tier">T${c.tier}</span><span><span class="nm">${esc(c.company)}</span><br><span class="sub">${esc(c.title.replace(c.company + ', ', ''))} · ${esc(c.vertical)}${placeOf(c) === 'park' ? ' · Harbor Park' : ''}${getScenario(c.id)?.quality === 'auto' ? ' · best with Claude' : ''}</span></span>
      <span class="st">${c.weekly ? `${icon('icon_star')} This week<br>` : ''}${c.unlocked ? (c.verdict ? esc(c.verdict) : 'Open') : `${icon('icon_lock')} Locked`}</span></button>`).join('')}</div>`).join('')}
    <p class="foot">Companies, people and numbers are made up. Plain list look: no animation, no canvas. Switch to the pixel city in the menu.</p></div>`;
  $$('.co-item', C.main).forEach(b => b.onclick = () => { sfx('door'); C.enter(b.dataset.id); });
  $('#goProg', C.main).onclick = () => C.progress();
  $('#goDrill', C.main).onclick = () => C.career('drills');
  $('#goMenu', C.main).onclick = () => C.menu();
  $('#goLearn', C.main).onclick = () => { sfx('paper'); C.learn(); };
  { const g = $('#calmGuide', C.main); if (g) g.onclick = () => C.startGuided(); }
  { const g = $('#calmLearn', C.main); if (g) g.onclick = () => { sfx('paper'); C.learn(); }; }
  { const t = $('#goTeam', C.main); if (t) t.onclick = () => C.career('team'); }
  const r = $('#resume', C.main); if (r) r.onclick = () => C.resume();
  const d = $('#drop', C.main); if (d) { let armed = false; d.onclick = () => { if (!armed) { armed = true; d.textContent = 'Tap again to drop it'; return; } C.dropSaved(); C.render(); }; }
  C.dock([]);
}

export function progressHTML() {
  const h = PRO.hist;
  const ladder = [5, 4, 3, 2, 1].map(t => `<div class="${t === PRO.tier ? 'cur' : t < PRO.tier ? 'past' : ''}"><b>T${t}</b><span>${TIERS[t - 1]}${t === PRO.tier ? ' · you are here' : ''}</span></div>`).join('');
  const series = DIMS.map(([k, l]) => { const v = h.slice(-8).map(x => x.fin && x.fin[k]).filter(n => n != null); return `<div class="spark"><div>${l}<div class="mute" style="font-size:12px">${v.length ? 'Last ' + v[v.length - 1].toFixed(2) : 'No rounds yet'}</div></div><span>${v.map(n => `<i style="height:${Math.max(3, n / 4 * 28)}px"></i>`).join('')}</span></div>`; }).join('');
  const weak = WEAK.map(([k, l]) => { const v = h.map(x => x.weak && x.weak[k]).filter(n => n != null); const a = v.length ? v.reduce((s, n) => s + n, 0) / v.length : null; return a === null ? '' : `<div class="spark"><span style="height:auto">${a >= 3 ? 'Solid' : 'Work on'}</span><div style="flex:1">${l}</div></div>`; }).join('');
  const sg = h.filter(x => x.self); let agree = '';
  if (sg.length) { let n = 0, t = 0; sg.forEach(x => DIMS.forEach(([k]) => { if (x.self[k]) { t++; if (Math.abs(x.self[k] - x.fin[k]) <= 0.5) n++; } })); agree = `<p>Your grades matched the committee's within half a point on ${n} of ${t} phases.</p>`; }
  return `<h2 style="margin-top:4px">Tier ${PRO.tier} · ${TIERS[PRO.tier - 1]}</h2><div class="ladder">${ladder}</div>
    <p class="mute" style="font-size:13px">Move up after two Hire rounds or better on different days. Move down after two Lean no rounds in a row.${(PRO.up || []).length ? ` You have ${PRO.up.length} of 2 toward the next tier.` : ''}</p>
    <h2>Skills</h2>${series}<h2>Weak areas</h2>${weak || '<p class="mute">Play a round to see these.</p>'}${agree ? '<h2>Judging yourself</h2>' + agree : ''}
    <h2>Rounds</h2>${h.length ? h.slice().reverse().map(x => `<div class="note2"><div class="q2">${esc(x.date)} · ${esc(x.verdict)} · ${(+x.avg).toFixed(2)}${x.mode === 'claude' ? ' · Claude' : ''}</div>${esc(x.name)}${x.take ? `<div class="mute" style="font-size:13px">Takeaway: ${esc(x.take)}</div>` : ''}</div>`).join('') : '<p class="mute">No rounds yet.</p>'}`;
}

// What you saw and heard walking round, each with where it came from.
function seenHTML(C) {
  const { sc, R } = C, s = seenNotes(sc, R), h = (R.heard || []).map(id => staffOf(sc, id)).filter(Boolean); if (!s.length && !h.length) return '';
  return `${s.length ? `<h2>Seen (${s.length})</h2>${s.map(x => `<div class="find seen"><b>${esc(x.look.source)}</b>${esc(x.look.note)}</div>`).join('')}` : ''}${h.length ? `<h2>Said in passing</h2>${h.map(p => `<div class="note2"><b>${esc(p.name)}</b>, ${esc(p.role)}<br>${esc(p.lines.join(' '))}</div>`).join('')}` : ''}`;
}
export function notebookHTML(C, tab) {
  const R = C.R, sc = C.sc;
  if (!R) return progressHTML();
  const tabs = ['findings', 'log', 'brief', 'systems'];
  let h = `<div class="tabs" role="tablist">${tabs.map(t => `<button role="tab" aria-selected="${t === tab}" class="${t === tab ? 'on' : ''}" data-tab="${t}">${{ findings: 'Findings', log: 'Log', brief: 'Brief', systems: 'Systems' }[t]}</button>`).join('')}</div>`;
  if (tab === 'findings') {
    const chg = R.found.filter(id => String(id).startsWith('S'));
    if (chg.length) h += `<h2>News</h2>` + chg.map(id => { const n = noteOf(sc, id); return n ? `<div class="find"><b>${esc(firstName(person(sc, n.who).name))}, news</b>${esc(n.short)}</div>` : ''; }).join('');
    if (sc.tier <= 2) {
      const fs = R.found.filter(id => !String(id).startsWith('S'));
      h += `<h2>Findings (${fs.length})</h2>` + (fs.length ? fs.map(id => { const n = noteOf(sc, id), by = (R.foundBy || {})[id], l = by && lookOf(sc, by); return n ? `<div class="find"><b>${l ? esc(l.source) : esc(firstName(person(sc, n.who).name))}${n.kind === 'follow-up' ? ', follow-up' : ''}</b>${esc(n.short)}</div>` : ''; }).join('') : '<p class="mute">Nothing yet. Findings appear here when someone tells you something that matters.</p>');
    } else {
      h += `<h2>Pinned (${R.pins.length})</h2>` + (R.pins.length ? R.pins.map(i => { const l = R.log[i]; return l ? `<div class="find"><b>${esc(firstName(person(sc, l.to).name))}</b>${esc(l.a)}</div>` : ''; }).join('') : '<p class="mute">At tier 3 and up nothing is flagged for you. Pin answers that matter.</p>');
    }
    h += seenHTML(C);
  } else if (tab === 'log') {
    const disc = discoveries(sc, R);
    h += R.log.length ? R.log.map(l => `<div class="note2${disc[l.i] ? ' found' : ''}"><div class="q2">${l.q ? `To ${esc(firstName(person(sc, l.to).name))}: ${esc(l.q)}` : `${esc(firstName(person(sc, l.to).name))}, unprompted`}</div>${esc(l.a)}${disc[l.i] ? `<div>${discTags(disc[l.i])}</div>` : ''}</div>`).join('') : '<p class="mute">No questions asked yet.</p>';
  } else if (tab === 'systems') {
    h += serviceLogHTML();
  } else {
    const b = sc.brief, fl = flagged(sc, R);
    h += `${fl.length ? `<h2>You flagged</h2>${fl.map(l => `<div class="find">${esc(l.t)}</div>`).join('')}` : ''}<div class="find"><b>Ask</b>${esc(b.stated_ask)}</div>${b.public_numbers.map(n => `<div class="note2">${esc(n)}</div>`).join('')}<h2>People</h2>${sc.cast.map(c => `<div class="note2">${C.portraitImg(c.id)} <b>${esc(c.name)}</b>, ${esc(c.role)}</div>`).join('')}`;
  }
  return h;
}

const tog = (label, key, opts, note) => `<div class="tog"><div class="lab">${label}${note ? `<small>${note}</small>` : ''}</div><span class="opt" role="radiogroup" aria-label="${esc(label)}">${opts.map(([v, l]) => `<button role="radio" aria-checked="${String(SET[key]) === String(v)}" data-set="${key}" data-v="${v}" class="${String(SET[key]) === String(v) ? 'on' : ''}">${l}</button>`).join('')}</span></div>`;
export function menuHTML(C) {
  return `<div class="row cr-menu" style="margin-bottom:12px"><button class="btn sm" data-cr="overview">Career</button><button class="btn ghost sm" id="mLearn">Learning Center</button><button class="btn ghost sm" data-cr="team">Team board</button><button class="btn ghost sm" data-cr="profile">Profile</button><button class="btn ghost sm" data-cr="drills">Drills</button><button class="btn ghost sm" data-cr="history">Past rounds</button><button class="btn ghost sm" data-cr="skills">Skills</button><button class="btn ghost sm" data-cr="save">Save file</button></div>
    ${tog('Look', 'look', [['pixel', 'Pixel city'], ['calm', 'Plain list']], 'Plain list hides the city and plays the round as pages.')}
    ${tog('Stakeholders', 'mode', [['claude', AI.backend === 'artifact' ? 'Claude' : 'AI'], ['scripted', 'Scripted']], 'Now: ' + esc(aiLabel(SET)) + '.')}
    ${boardOn() ? tog('Team server', 'ranked', [['true', 'Ranked'], ['false', 'Practice']], `Ranked: the ${esc(boardName())} decides what each question earns and scores the round. Practice: played here and uploaded as self-reported.`) : ''}
    ${tog('Sound', 'sound', [['true', 'On'], ['false', 'Off']])}
    ${tog('Reduced motion', 'reducedMotion', [['true', 'On'], ['false', 'Off']], 'No stamps, envelopes or screen shake.')}
    ${tog('Season', 'season', [['auto', 'Auto'], ['spring', 'Spring'], ['summer', 'Summer'], ['fall', 'Fall'], ['winter', 'Winter']], 'Auto follows the month: trees, grass and roofs change with it.')}
    ${tog('Weather', 'weather', [['auto', 'Auto'], ['clear', 'Clear'], ['rain', 'Rain'], ['snow', 'Snow']], "Auto picks each day's weather for the season. R toggles rain.")}
    ${tog('Fast mode', 'fast', [['true', 'On'], ['false', 'Off']], 'Skips walking and typing animations.')}
    ${tog('Hints', 'hints', [['easy', 'Easy'], ['hard', 'Hard']], 'Easy: ask for as many hints as you need, each one more specific. Hard: one hint a round. Each hint costs a little discovery score, and a fact you find from a hint that names who and what to ask counts for less.')}
    ${tog('Curveball at tier 2', 'curveT2', [['true', 'On'], ['false', 'Off']])}
    ${tog('Practice any company', 'practiceAll', [['true', 'On'], ['false', 'Off']], 'Unlocks all 15 companies.')}
    ${tog('Testing tools', 'testing', [['true', 'On'], ['false', 'Off']], 'Sample answers and quick questions, for trying the round.')}
    <div class="row" style="margin-top:14px">${C.R ? '<button class="btn ghost" id="mLeave">Leave this round</button>' : C.sc || (typeof document !== 'undefined' && document.body.classList.contains('in-round')) ? '<button class="btn ghost" id="mLeave">Leave</button>' : ''}<button class="btn ghost" id="mReset">Reset progress</button></div>
    <p class="foot">A training game. Companies, people and numbers are made up. With Claude on, people are role-played from hidden fact sheets and a separate referee decides what each question earns; scripted mode matches keywords instead. ${AI.backend === 'artifact' ? 'Your text goes to Claude only in Claude mode.' : `Your text goes to ${esc(AI.label)} only when AI stakeholders are on.`}${boardOn() ? ` Finished rounds (your questions and cards, not the stakeholders' lines) upload to the ${esc(boardName())}.` : ''}</p>`;
}
export function bindMenu(C, pane) {
  $$('[data-set]', pane).forEach(b => b.onclick = () => {
    const k = b.dataset.set, v = b.dataset.v; const val = v === 'true' ? true : v === 'false' ? false : v;
    if (k === 'mode' && v === 'claude' && AI.state === 'refused') AI.state = AI.fn ? 'on' : 'unavailable';
    sfx('click'); C.setSetting(k, val); C.menu();
  });
  $$('[data-cr]', pane).forEach(b => b.onclick = () => { sfx('click'); C.histSel = null; C.career(b.dataset.cr); });
  const lc = $('#mLearn', pane); if (lc) lc.onclick = () => { sfx('paper'); C.learn(); };
  const l = $('#mLeave', pane); if (l) l.onclick = () => { C.closeSheet(); C.leaveAsk(); };
  let armed = false; const r = $('#mReset', pane);
  r.onclick = () => { if (!armed) { armed = true; r.textContent = 'Tap again to erase all rounds and drills'; r.classList.add('danger'); return; } C.resetAll(); };
}
export { lastPlay };
