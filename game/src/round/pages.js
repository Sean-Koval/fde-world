// Pages outside the round: calm company list, progress ladder, notebook and menu sheets.
import { flagged } from './steps/brief.js';
import { placeOf } from '../world/places.js';
import { seenNotes, staffOf, lookOf } from '../core/floor.js';
import { esc, firstName } from '../core/text.js';
import { SET } from '../core/settings.js';
import { AI, aiLabel } from '../core/ai.js';
import '../ui/settings.css';
import { boardOn, boardName } from '../core/board.js';
import { PRO, TIERS, listCompanies, lastPlay } from '../core/progress.js';
import { DIMS, WEAK } from '../core/scoring.js';
import { noteOf, person, discoveries } from '../core/round-state.js';
import { getScenario } from '../core/scenarios.js';
import { bus } from '../bus.js';
import { world } from '../world/state.js';
import { isMusicOn } from '../audio/audio.js';
import { twoTap } from '../ui/ui.js';
import { $, $$, sfx, icon, discTags } from './dom.js';
import { calmGuideHTML } from './learn.js';
import { serviceLogHTML } from './yard.js';
import { workSoFar } from '../core/joins.js';
import { goLiveOn } from '../core/golive.js';

export function pageList(C) {
  const list = listCompanies();
  const saved = C.savedRound(), open = C.engagements();
  const byTier = [1, 2, 3, 4, 5].map(t => [t, list.filter(c => c.tier === t)]).filter(([, l]) => l.length);
  const st = c => c.open ? 'In progress' : c.unlocked ? (c.verdict ? `<span class="cr-v ${/hire/i.test(c.verdict) && !/lean/i.test(c.verdict) ? 'g1' : /lean hire/i.test(c.verdict) ? 'm' : 'b'}">${esc(c.verdict)}</span>` : 'Open') : `${icon('lock')} Locked`;
  C.main.innerHTML = `<div class="wrap"><div class="hero"><h1>Forward Deployed</h1><p class="mute">Tier ${PRO.tier}, ${TIERS[PRO.tier - 1]}. Pick a company to start an engagement.</p>
    <div class="row"><button class="btn ghost sm" id="goProg">${icon('brief')} Career</button><button class="btn ghost sm" id="goDrill">${icon('cards')} 5-minute drill</button><button class="btn ghost sm" id="goLearn">${icon('cap')} Learning Center</button><button class="btn ghost sm" id="goTeam">${icon('team_board')} Team board</button><button class="btn ghost sm" id="goMenu">${icon('gear')} Menu</button></div></div>
    ${saved ? '' : calmGuideHTML()}
    ${saved ? `<div class="frame resume"><div class="tag">${open.length === 1 ? 'Round in progress' : `${open.length} rounds in progress`}</div><div class="open-list">${open.map((x, i) => `<div class="open-row"><span><b>${esc(x.company)}</b><small>${esc(x.step)}</small></span><button class="btn${i ? ' ghost' : ''} sm" ${i ? '' : 'id="resume"'} data-go="${esc(x.id)}">Resume</button><button class="btn ghost sm" ${i ? '' : 'id="drop"'} data-drop="${esc(x.id)}">Drop</button></div>`).join('')}</div></div>` : ''}
    ${byTier.map(([t, l]) => `<h2>Tier ${t}, ${TIERS[t - 1]}</h2><div class="co-list" role="list">${l.map(c => `<button role="listitem" class="co-item${c.unlocked ? '' : ' locked'}${c.weekly ? ' weekly' : ''}" data-id="${c.id}" aria-label="${esc(c.company)}, tier ${c.tier}${c.unlocked ? '' : ', locked'}${c.verdict ? ', best verdict ' + esc(c.verdict) : ''}">
      <span class="tier">${c.tier}</span><span><span class="nm">${esc(c.company)}</span><br><span class="sub">${[esc(c.title.replace(c.company + ', ', '').replace(/^./, x => x.toUpperCase())), esc(c.vertical), placeOf(c) === 'park' ? 'Harbor Park' : '', getScenario(c.id)?.quality === 'auto' ? 'best with Claude' : ''].filter(Boolean).join(', ')}</span></span>
      <span class="st">${c.weekly ? `<span class="wk">${icon('flag')} This week</span>` : ''}${st(c)}</span></button>`).join('')}</div>`).join('')}
    <p class="foot">Companies, people and numbers are made up. This is the plain list: no animation. The pixel city is in the menu, under Look.</p></div>`;
  $$('.co-item', C.main).forEach(b => b.onclick = () => { sfx('door'); C.enter(b.dataset.id); });
  $('#goProg', C.main).onclick = () => C.progress();
  $('#goDrill', C.main).onclick = () => C.career('drills');
  $('#goMenu', C.main).onclick = () => C.menu();
  $('#goLearn', C.main).onclick = () => { sfx('paper'); C.learn(); };
  { const g = $('#calmGuide', C.main); if (g) g.onclick = () => C.startGuided(); }
  { const g = $('#calmLearn', C.main); if (g) g.onclick = () => { sfx('paper'); C.learn(); }; }
  { const t = $('#goTeam', C.main); if (t) t.onclick = () => C.career('team'); }
  $$('[data-go]', C.main).forEach(b => b.onclick = () => C.pickUp(b.dataset.go));
  $$('[data-drop]', C.main).forEach(b => { let armed = false; b.onclick = () => { if (!armed) { armed = true; b.textContent = 'Click again to drop it'; return; } C.dropRound(b.dataset.drop); C.render(); }; });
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
  const tabs = ['findings', 'log', 'brief', 'work', 'systems'];
  let h = `<div class="tabs" role="tablist">${tabs.map(t => `<button role="tab" aria-selected="${t === tab}" class="${t === tab ? 'on' : ''}" data-tab="${t}">${{ findings: 'Findings', log: 'Log', brief: 'Brief', work: 'Cards', systems: 'Systems' }[t]}</button>`).join('')}</div>`;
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
  } else if (tab === 'work') {
    const l = workSoFar(R, goLiveOn(sc));
    h += l.length ? l.map(s => `<section class="nb-w" data-step="${esc(s.step)}"><h2>${esc(s.step)}</h2><dl>${s.rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></section>`).join('') : '<p class="mute">Each card you lock is kept here, so you can read it again while you write the next one.</p>';
  } else if (tab === 'systems') {
    h += serviceLogHTML();
  } else {
    const b = sc.brief, fl = flagged(sc, R);
    h += `${fl.length ? `<h2>You flagged</h2>${fl.map(l => `<div class="find">${esc(l.t)}</div>`).join('')}` : ''}<div class="find"><b>Ask</b>${esc(b.stated_ask)}</div>${b.public_numbers.map(n => `<div class="note2">${esc(n)}</div>`).join('')}<h2>People</h2>${sc.cast.map(c => `<div class="note2">${C.portraitImg(c.id)} <b>${esc(c.name)}</b>, ${esc(c.role)}</div>`).join('')}`;
  }
  return h;
}

/* ---------- settings, and the menu you get inside a round ---------- */
const sw = (label, opts, now, attrs, note, ic) => `<div class="tog">${ic ? icon(ic) : ''}<div class="lab">${label}${note ? `<small>${note}</small>` : ''}</div><span class="opt" role="radiogroup" aria-label="${esc(label)}">${opts.map(([v, l]) => { const on = String(now) === String(v); return `<button type="button" role="radio" aria-checked="${on}" tabindex="${on ? 0 : -1}" ${attrs} data-v="${v}" class="${on ? 'on' : ''}">${l}</button>`; }).join('')}</span></div>`;
const tog = (label, key, opts, note, ic) => sw(label, opts, SET[key], `data-set="${key}"`, note, ic);
const ONOFF = [['true', 'On'], ['false', 'Off']];
// Kept by the street display, not in the settings object: the same switches as its buttons, for phones where those are hidden.
const live = (label, key, now, note, ic) => sw(label, ONOFF, now, `data-hud="${key}"`, note, ic);
const inOffice = () => typeof document !== 'undefined' && document.body.classList.contains('in-round');
export const menuTitle = C => (C.R || C.sc || inOffice() || SET.look === 'calm' ? 'Menu' : 'Settings');
const go = (attr, ic, label, note) => ({ attr, ic, label, note });
// each place has a number key, as in the game menu
const tiles = list => list.filter(Boolean).map((t, i) => `<button type="button" class="ui-tile" ${t.attr} data-key="${i + 1}" aria-keyshortcuts="${i + 1}">${icon(t.ic)}<span>${t.label}</span><small>${t.note}</small><kbd class="ui-key dim" aria-hidden="true">${i + 1}</kbd></button>`).join('');
export function menuHTML(C) {
  const round = !!C.R, inside = round || !!C.sc || inOffice(), calm = SET.look === 'calm', full = typeof document !== 'undefined' && document.fullscreenEnabled && !world.touch;
  // Inside an office, and in the plain list, this sheet is the whole menu. In the city the game menu has these places.
  const places = inside ? `<div class="set-now ui-box${round ? ' gold' : ''}"><div><b>${esc((C.sc && C.sc.company) || 'In the office')}</b><p>${round ? 'Your round saves as you play.' : 'No round open here.'}</p></div>
      <button type="button" class="ui-btn go" id="mBack">${round ? 'Back to the round' : 'Back'}</button><button type="button" class="ui-btn" id="mLeave">${icon('exit')}${round ? 'Leave this round' : 'Leave'}</button></div>` : '';
  const more = inside || calm ? `<div class="set-go">${tiles([round && go('id="mNotes"', 'notes', 'Notebook', 'What you found'), go('data-cr="overview"', 'brief', 'Career', 'Title and rounds'), go('id="mLearn"', 'cap', 'Learning Center', 'Lessons'), go('data-cr="skills"', 'target', 'Skills', 'What to practice'), go('data-cr="team"', 'team_board', 'Leaderboard', "Your team's points"), calm && go('data-cr="profile"', 'person', 'Character', 'Your name and look')])}</div>` : '';
  const progress = `<section class="set-g"><h2>Your progress</h2><div class="set-end"><button type="button" class="ui-btn sm" data-cr="save">${icon('save')}Save file</button><button type="button" class="ui-btn flat sm" id="mReset">${icon('reset')}Reset progress</button></div></section>`;
  // Two columns. Up and Down go from switch to switch (data-rows, ui.js), Left and Right change the one you are on.
  return `${places}${more}<div class="set-cols" data-rows><div>
    <section class="set-g"><h2>Screen and sound</h2>
      ${tog('Look', 'look', [['pixel', 'Pixel city'], ['calm', 'Plain list']], 'Plain list hides the city and plays the round as pages.', 'eye')}
      ${tog('Sound', 'sound', ONOFF, '', 'sound')}
      ${live('Music', 'music', isMusicOn(), '', 'music')}
      ${tog('Reduced motion', 'reducedMotion', ONOFF, 'No stamps, envelopes or screen shake.', 'still')}
      ${tog('Fast mode', 'fast', ONOFF, 'Skips walking and typing animations.', 'run')}
      ${full ? live('Full screen', 'full', !!document.fullscreenElement, '', 'full') : ''}</section>
    <section class="set-g"><h2>Practice and testing</h2>
      ${tog('Practice any company', 'practiceAll', ONOFF, 'Opens every company, whatever your tier.', 'lock')}
      ${tog('Testing tools', 'testing', ONOFF, 'Sample answers and quick questions, for trying the round.', 'flask')}</section>
    </div><div>
    ${calm ? '' : `<section class="set-g"><h2>The city</h2>
      ${tog('Season', 'season', [['auto', 'Auto'], ['spring', 'Spring'], ['summer', 'Summer'], ['fall', 'Fall'], ['winter', 'Winter']], 'Auto follows the month.', 'leaf')}
      ${tog('Weather', 'weather', [['auto', 'Auto'], ['clear', 'Clear'], ['rain', 'Rain'], ['snow', 'Snow']], `Auto changes by the day.${world.touch ? '' : ' R for rain.'}`, 'rain')}
      ${live('Small map', 'map', world.minimap, 'The map in the corner of the street.', 'map')}</section>`}
    <section class="set-g"><h2>Rounds</h2>
      ${tog('Stakeholders', 'mode', [['claude', AI.backend === 'artifact' ? 'Claude' : 'AI'], ['scripted', 'Scripted']], 'Now: ' + esc(aiLabel(SET)) + '.', 'chat')}
      ${boardOn() ? tog('Team server', 'ranked', [['true', 'Ranked'], ['false', 'Practice']], `Ranked: the ${esc(boardName())} decides what each question earns and scores the round. Practice: played here and uploaded as self-reported.`, 'team_board') : ''}
      ${tog('Hints', 'hints', [['easy', 'Easy'], ['hard', 'Hard']], 'Hard: one a round. Each hint costs a little discovery score, and a fact found from it counts for less.', 'bulb')}
      ${tog('Curveball at tier 2', 'curveT2', ONOFF, 'News in the middle of a round, as at tier 3 and up.', 'bolt')}</section>
    ${progress}</div></div>
    <p class="foot">A training game. Companies, people and numbers are made up. With Claude on, people are role-played from hidden fact sheets and a separate referee decides what each question earns; scripted mode matches keywords instead. ${AI.backend === 'artifact' ? 'Your text goes to Claude only in Claude mode.' : `Your text goes to ${esc(AI.label)} only when AI stakeholders are on.`}${boardOn() ? ` Finished rounds (your questions and cards, not the stakeholders' lines) upload to the ${esc(boardName())}.` : ''}</p>`;
}
export function bindMenu(C, pane) {
  // every switch redraws the sheet: the keyboard stays on the one you changed
  const back = (at, k, v) => $(`.rd-sheet [${at}="${k}"][data-v="${v}"]`)?.focus({ preventScroll: true });
  const first = () => $('#mBack', pane) || $('[role=radio][aria-checked=true]', pane);
  if (!pane.parentElement.dataset.f && !world.touch) setTimeout(() => { if (C.sheet === 'menu') first()?.focus({ preventScroll: true }); }, 0);
  pane.onkeydown = e => {
    const b = /^[1-9]$/.test(e.key) && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && $(`[data-key="${e.key}"]`, pane);
    if (b) { e.preventDefault(); e.stopPropagation(); b.click(); return; }
    if (e.key === 'ArrowDown' && !e.target.closest('[role=radio]')) { e.preventDefault(); $('[role=radio][aria-checked=true]', pane)?.focus(); }
  };
  $$('[data-set]', pane).forEach(b => b.onclick = () => {
    const k = b.dataset.set, v = b.dataset.v; const val = v === 'true' ? true : v === 'false' ? false : v;
    if (k === 'mode' && v === 'claude' && AI.state === 'refused') AI.state = AI.fn ? 'on' : 'unavailable';
    sfx('click'); C.setSetting(k, val); C.menu(); back('data-set', k, v);
  });
  $$('[data-hud]', pane).forEach(b => b.onclick = () => {
    if (b.classList.contains('on')) return;
    sfx('click'); bus.emit('hud:toggle' + b.dataset.hud, {}); setTimeout(() => { if (C.sheet === 'menu') { C.menu(); back('data-hud', b.dataset.hud, b.dataset.v); } }, b.dataset.hud === 'full' ? 250 : 0);
  });
  $$('[data-cr]', pane).forEach(b => b.onclick = () => { sfx('click'); C.histSel = null; C.career(b.dataset.cr); });
  const on = (id, f) => { const b = $(id, pane); if (b) b.onclick = f; };
  on('#mLearn', () => { sfx('paper'); C.learn(); });
  on('#mNotes', () => C.notebook());
  on('#mBack', () => { sfx('click'); C.closeSheet(); });
  on('#mLeave', () => { C.closeSheet(); C.leaveAsk(); });
  // in the city it also puts you back at your own front door; inside an office resetAll sees you out
  twoTap($('#mReset', pane), 'Click again to erase every round, drill and your place in the city', () => { const out = !C.R && !C.sc && !inOffice(); world.city?.forgetPosition?.(); C.resetAll(); if (out) world.city?.backToHQ?.(); });
}
export { lastPlay };
