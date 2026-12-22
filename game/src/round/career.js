// Career sheet (round owner, DOM only): overview with the city map and next unlock, skill map, round history with
// past debriefs, five-minute drills, and the save file. Opened with C.career(tab) from the menu, the calm list and
// the post-round drill offer.
import './career.css';
import index from '../data/index.json';
import { esc } from '../core/text.js';
import { store } from '../core/storage.js';
import { PRO, TIERS, listCompanies, isUnlocked, openTier } from '../core/progress.js';
import { DIMS, BANDS } from '../core/scoring.js';
import { DRILL_KINDS, kindOf, makeDrill, freshSeed, gradeAnswer } from '../core/drills.js';
import { DRILLS, recordDrill, skillMap, suggestDrill, LEVELS, titleOf, nextUnlock, practiceDays, thisWeek, badges, exportText,
  parseSave, importSave, loadDrills } from '../core/career.js';
import { $, $$, sfx, fx, icon, whenToastsDone } from './dom.js';
import { profileHTML, bindProfile, teamHTML, bindTeam } from './team.js';
import { onTeam, syncSoon } from '../core/team.js';
import { hasProfile } from '../core/profile.js';
import { serviceLogHTML } from './yard.js';
import { wardrobeHTML, bindWardrobe } from './wardrobe.js';
import { rewardsForBadge, reloadWardrobe } from '../core/cosmetics.js';
import { SIDE_LABELS } from '../core/sidesave.js';
import { loadTower } from '../core/tower.js';
import { loadYard } from '../core/yard.js';
import { loadWorks } from '../core/works.js';
import { loadDocks } from '../core/docks.js';
import { reloadLearn } from '../core/lessons.js';
import { PARK_DISTRICTS } from '../world/parkmap.js';
import { placeOf } from '../world/places.js';

export const TABS = [['overview', 'Career'], ['team', 'Team'], ['profile', 'Profile'], ['wardrobe', 'Wardrobe'], ['skills', 'Skills'], ['systems', 'Systems'], ['history', 'Rounds'], ['drills', 'Drills'], ['save', 'Save']];
const VERT = [['financial services', 'Finance row'], ['healthcare', 'Health quarter'], ['insurance', 'Insurance square'], ['legal', 'Legal lane'], ['public sector', 'Civic center']];
// Harbor Park's districts, in the order they stand round the green (parkmap.js)
const PARK_VERT = PARK_DISTRICTS.map(d => [d.vertical, d.name]);
const vcls = v => /strong hire/i.test(v) ? 'g2' : /^hire/i.test(v) ? 'g1' : /lean hire/i.test(v) ? 'm' : v ? 'b' : '';
const lvBar = l => `<span class="cr-lv" aria-label="Level ${l} of 5">${[1, 2, 3, 4, 5].map(k => `<i class="${k <= l ? 'on' : ''}"></i>`).join('')}</span>`;
const fmt = n => (+n).toFixed(2);

/* ---------- drill state (survives closing the sheet and reloads) ---------- */
function liveDrill(C) {
  if (C.drill) return C.drill;
  const s = store.get('drill', null);
  if (s && s.kind && Number.isFinite(s.seed)) { const d = makeDrill(s.kind, s.seed); if (d) { C.drill = { d, i: s.i | 0, res: Array.isArray(s.res) ? s.res : [], raw: '', recorded: !!s.rec }; return C.drill; } }
  return null;
}
const saveDrill = C => { if (C.drill) store.set('drill', { kind: C.drill.d.kind, seed: C.drill.d.seed, i: C.drill.i, res: C.drill.res, rec: !!C.drill.recorded }); else store.del('drill'); };
export function startDrill(C, kind, seed) {
  if (seed === undefined || seed === null) loadDrills();
  const d = makeDrill(kind, seed ?? freshSeed(kind, DRILLS.hist)); if (!d) return;
  C.drill = { d, i: 0, res: [], raw: '' }; saveDrill(C); sfx('paper');
  C.career('drills');
}

/* ---------- open ---------- */
export function openCareer(C, tab) {
  tab = tab || C.crTab || 'overview'; C.crTab = tab;
  loadDrills();
  const body = `<div class="tabs cr-tabs" role="tablist">${TABS.map(([t, l]) => `<button role="tab" aria-selected="${t === tab}" class="${t === tab ? 'on' : ''}" data-crtab="${t}">${l}</button>`).join('')}</div><div class="cr" id="crBody">${tabHTML(C, tab)}</div>`;
  C.openSheet('career', 'Career', body, pane => {
    $$('[data-crtab]', pane).forEach(b => b.onclick = () => { sfx('click'); if (b.dataset.crtab !== 'history') C.histSel = null; openCareer(C, b.dataset.crtab); });
    bindTab(C, tab, pane);
  });
  // The team board fills in and changes live; redraw just the tab body while it is showing.
  if (C.tmOff) { C.tmOff(); C.tmOff = null; }
  if (tab === 'team') C.tmOff = onTeam(() => redrawBody(C, 'team'));
}
function redrawBody(C, tab) {
  const body = typeof document !== 'undefined' && document.getElementById('crBody');
  if (!body || C.sheet !== 'career' || C.crTab !== tab) { if (C.tmOff) { C.tmOff(); C.tmOff = null; } return; }
  const y = body.closest('.pane') ? body.closest('.pane').scrollTop : 0;
  body.innerHTML = tabHTML(C, tab); bindTab(C, tab, body.closest('.pane') || body);
  if (body.closest('.pane')) body.closest('.pane').scrollTop = y;
}
function tabHTML(C, tab) {
  if (tab === 'skills') return skillsHTML();
  if (tab === 'systems') return serviceLogHTML();
  if (tab === 'history') return historyHTML(C);
  if (tab === 'drills') return drillsHTML(C);
  if (tab === 'save') return saveHTML(C);
  if (tab === 'profile') return profileHTML(C);
  if (tab === 'wardrobe') return wardrobeHTML(C);
  if (tab === 'team') return teamHTML(C);
  return overviewHTML(C);
}
function bindTab(C, tab, pane) {
  if (tab === 'overview') bindOverview(C, pane);
  else if (tab === 'history') bindHistory(C, pane);
  else if (tab === 'drills') bindDrills(C, pane);
  else if (tab === 'save') bindSave(C, pane);
  else if (tab === 'profile') bindProfile(C, pane, () => redrawBody(C, 'profile'));
  else if (tab === 'team') bindTeam(C, pane, () => redrawBody(C, 'team'));
  else if (tab === 'wardrobe') bindWardrobe(C, pane, () => redrawBody(C, 'wardrobe'));
  else if (tab === 'skills') $$('[data-drill]', pane).forEach(b => b.onclick = () => startDrill(C, b.dataset.drill));
}

/* ---------- overview: title, unlock, week, map, badges ---------- */
function overviewHTML(C) {
  const nu = nextUnlock(), wk = thisWeek(), pd = practiceDays(), bd = badges(), got = bd.filter(b => b.got).length;
  const sug = suggestDrill();
  const ladder = [5, 4, 3, 2, 1].map(t => `<div class="${t === PRO.tier ? 'cur' : t < PRO.tier ? 'past' : ''}"><b>T${t}</b><span>${titleOf(t)} · ${TIERS[t - 1]}${t === PRO.tier ? ' · you' : ''}</span></div>`).join('');
  return `<div class="cr-card"><div class="cr-tag">Your title</div><div class="cr-title">${esc(titleOf(PRO.tier))}</div>
      <div class="mute">Tier ${PRO.tier} of 5 · ${TIERS[PRO.tier - 1]} · ${PRO.hist.length} round${PRO.hist.length === 1 ? '' : 's'} · ${DRILLS.hist.length} drill${DRILLS.hist.length === 1 ? '' : 's'}</div>
      ${nu ? `<div class="cr-next"><div class="cr-tag">Next: ${esc(nu.title)} (tier ${nu.tier})</div><div class="cr-meter" role="progressbar" aria-valuemin="0" aria-valuemax="2" aria-valuenow="${nu.have}"><i style="width:${nu.have / nu.need * 100}%"></i></div>
        <div class="mute sm">${nu.have} of 2 Hire rounds (3.25+, no auto-fail, different days, at tier ${PRO.tier} or above, first visit to the company). Opens ${nu.companies.map(esc).join(', ') || 'no new companies'}.${openTier() > PRO.tier ? ` You've been to every tier ${PRO.tier} company, so tier ${openTier()} doors are open to you already: a Hire there counts.` : ''}</div></div>` : '<div class="cr-next mute sm">Top tier. Every company is open.</div>'}
    </div>
    <div class="cr-stats">
      <div><b>${wk.rounds ? 'Done' : 'Not yet'}</b><span>This week's round</span></div>
      <div><b>${wk.drills}</b><span>Drills this week</span></div>
      <div><b>${pd.recent}</b><span>Practice days, last 14</span></div>
    </div>
    <div class="cr-card"><div class="cr-tag">Five minutes now?</div><p class="sm" style="margin:4px 0 8px">${esc(sug.label)}: ${esc(sug.blurb)}</p><button class="btn sm" data-drill="${sug.id}">Start ${esc(sug.label)} drill</button></div>
    <h2>The city and Harbor Park</h2>${cityMapHTML(C)}
    <h2>Ladder</h2><div class="ladder">${ladder}</div>
    <h2>Badges · ${got} of ${bd.length}</h2><div class="cr-badges">${bd.map(b => `<div class="cr-badge${b.got ? ' got' : ''}" title="${esc(b.how)}"><span>${b.got ? '★' : '☆'}</span><b>${esc(b.label)}</b><small>${esc(b.how)}</small>${rewardLine(b.id)}</div>`).join('')}</div>`;
}
const rewardLine = id => { const r = rewardsForBadge(id); return r.length ? `<span class="cr-rw">Unlocks: ${r.map(i => esc(i.label)).join(', ')}</span>` : ''; };
function cityMapHTML(C) {
  const list = listCompanies();
  const sel = C.mapSel ? list.find(c => c.id === C.mapSel) : null;
  const block = ([v, name]) => {
    const cos = list.filter(c => c.vertical === v).sort((a, b) => a.tier - b.tier);
    if (!cos.length) return '';
    return `<div class="cr-district v-${v.split(' ')[0]}"><div class="cr-dname">${esc(name)}</div><div class="cr-lots">${cos.map(c => `<button class="cr-lot${c.unlocked ? '' : ' locked'}${c.weekly ? ' weekly' : ''} ${vcls(c.verdict)}${sel && sel.id === c.id ? ' sel' : ''}" data-co="${c.id}" aria-label="${esc(c.company)}, tier ${c.tier}${c.unlocked ? '' : ', locked'}${c.verdict ? ', best ' + esc(c.verdict) : ''}${c.weekly ? ', this week' : ''}">
        <i class="roof"></i><span class="t">T${c.tier}</span>${c.unlocked ? '' : `<span class="lk">${icon('icon_lock') || '🔒'}</span>`}${c.weekly ? '<span class="wk">★</span>' : ''}</button>`).join('')}</div></div>`;
  };
  const blocks = VERT.map(block).join('');
  const park = PARK_VERT.map(block).join('');
  const others = list.filter(c => !VERT.some(([v]) => v === c.vertical) && !PARK_VERT.some(([v]) => v === c.vertical));
  const extra = others.length ? `<div class="cr-district"><div class="cr-dname">Elsewhere</div><div class="cr-lots">${others.map(c => `<button class="cr-lot${c.unlocked ? '' : ' locked'} ${vcls(c.verdict)}" data-co="${c.id}" aria-label="${esc(c.company)}"><i class="roof"></i><span class="t">T${c.tier}</span></button>`).join('')}</div></div>` : '';
  let detail = '<p class="mute sm cr-legend">Tap a building. ★ this week · green Hire or better · amber Lean hire · red Lean no or worse · grey locked.</p>';
  if (sel) {
    const s = index.scenarios.find(x => x.id === sel.id) || {};
    detail = `<div class="cr-card cr-sel"><div class="cr-tag">Tier ${sel.tier} · ${esc(sel.vertical)}${placeOf(sel) === 'park' ? ' · Harbor Park, by tram' : ''}${sel.weekly ? ' · this week' : ''}</div><b>${esc(sel.company)}</b>
      <div class="mute sm">${esc(sel.title.replace(sel.company + ', ', ''))} · ${s.flavor === 'openai' ? 'OpenAI-style round' : 'Anthropic-style round'}${sel.verdict ? ` · best: ${esc(sel.verdict)}${sel.last && sel.last !== sel.verdict ? `, last: ${esc(sel.last)}` : ''}` : ''}</div>
      <div class="row" style="margin-top:8px">${sel.unlocked ? `<button class="btn sm" data-enter="${sel.id}">${C.R && C.R.sid === sel.id ? 'Back to the round' : 'Enter'}</button>` : `<span class="mute sm">Opens at tier ${sel.tier}. ${PRO.tier < sel.tier ? `You're at tier ${PRO.tier}.` : ''}</span><button class="btn ghost sm" data-practice="${sel.id}">Practice it anyway</button>`}</div></div>`;
  }
  return `<div class="cr-map">${blocks}${extra}</div>${park ? `<div class="cr-place mute sm">Harbor Park · by tram from any city stop, or east from the Docks</div><div class="cr-map cr-park">${park}</div>` : ''}${detail}`;
}
function bindOverview(C, pane) {
  $$('[data-drill]', pane).forEach(b => b.onclick = () => startDrill(C, b.dataset.drill));
  $$('[data-co]', pane).forEach(b => b.onclick = () => { sfx('blip'); C.mapSel = C.mapSel === b.dataset.co ? null : b.dataset.co; openCareer(C, 'overview'); setTimeout(() => { const s = $('.cr-sel', pane.ownerDocument); if (s) try { s.scrollIntoView({ block: 'nearest' }); } catch (e) { /* jsdom */ } }, 20); });
  const en = $('[data-enter]', pane); if (en) en.onclick = () => { const id = en.dataset.enter; C.mapSel = null; C.closeSheet(true); C.enter(id); };
  const pr = $('[data-practice]', pane); if (pr) pr.onclick = () => { const id = pr.dataset.practice; C.mapSel = null; C.closeSheet(true); C.setSetting('practiceAll', true); C.enter(id); };
}

/* ---------- skills ---------- */
function skillsHTML() {
  const map = skillMap(); const areas = [...new Set(map.map(s => s.area))];
  const seen = map.filter(s => s.level).length;
  return `<p class="mute sm">Levels come from your debrief scores (recent rounds count most) and your drills. A replay of a company whose answers you've seen counts less, and Interview-ready needs strong work on at least two days. ${seen ? `${seen} of ${map.length} skills have evidence.` : 'Play a round or a drill to light these up.'}</p>
    ${areas.map(a => `<h2>${esc(a)}</h2>${map.filter(s => s.area === a).map(s => `<div class="cr-skill"><div class="cr-skt"><b>${esc(s.label)}</b>${lvBar(s.level)}</div>
      <div class="mute sm">${s.level ? `${LEVELS[s.level]} · ${fmt(s.mean)} avg over ${s.n} score${s.n === 1 ? '' : 's'}${s.trend > 0.2 ? ' · rising' : s.trend < -0.2 ? ' · slipping' : ''}${s.rusty ? ' · rusty: last practised over 30 days ago' : ''}` : LEVELS[0]}</div>
      ${s.level && s.level < 4 ? `<div class="sm cr-hint">${esc(s.hint)}</div>` : ''}${s.yard ? `<div class="mute sm">Practice at the Integration Yard, past the east end of the city's roads.</div>` : s.works ? `<div class="mute sm">Practice at Blueprint Works, past the west end of the city's roads.</div>` : s.docks ? `<div class="mute sm">Practice at the Decomposition Docks, past the south end of the city's roads.</div>` : s.drill && (!s.level || s.level < 5) ? `<button class="btn ghost sm" data-drill="${s.drill}">Drill it · 5 min</button>` : ''}</div>`).join('')}`).join('')}`;
}

/* ---------- history ---------- */
function historyHTML(C) {
  const h = PRO.hist;
  if (C.histSel != null && h[C.histSel]) return histDetailHTML(h[C.histSel], C.histSel);
  if (!h.length) return '<p class="mute">No rounds yet. Your debriefs land here so you can reread them.</p>';
  const dr = DRILLS.hist.slice(-12).reverse();
  return `<p class="mute sm">Tap a round to reread its debrief.</p>${h.map((x, i) => [x, i]).reverse().map(([x, i]) => `<button class="cr-hist" data-h="${i}"><span class="cr-v ${vcls(x.verdict)}">${esc(x.verdict)}</span><span class="cr-hn"><b>${esc(x.name)}</b><small>${esc(x.date)} · T${x.tier} · ${fmt(x.avg)}${x.mode === 'claude' ? ' · Claude' : ''}${x.af ? ' · auto-fail' : ''}${x.rep ? ' · replay' : ''}</small></span><span aria-hidden="true">›</span></button>`).join('')}
    ${dr.length ? `<h2>Recent drills</h2>${dr.map(d => `<div class="note2"><div class="q2">${esc(d.date)}</div>${esc((kindOf(d.kind) || {}).label || d.kind)}: ${d.correct} of ${d.total} · ${fmt(d.score)}</div>`).join('')}` : ''}`;
}
function histDetailHTML(x, i) {
  const b = x.dbf || {};
  const dims = DIMS.map(([k, l]) => { const v = x.fin && x.fin[k]; return `<div class="cr-ph"><div class="cr-skt"><b>${l}</b><span>${v != null ? fmt(v) : '-'}</span></div>${v != null ? `<div class="cr-meter"><i style="width:${v / 4 * 100}%" class="${v < 2.5 ? 'low' : v < 3.25 ? 'mid' : ''}"></i></div>` : ''}${b.gap && b.gap[k] ? `<div class="sm">${esc(b.gap[k])}</div>` : ''}${x.self && x.self[k] ? `<div class="mute sm">You gave yourself ${x.self[k]}.</div>` : ''}</div>`; }).join('');
  return `<button class="btn ghost sm" data-back="1">‹ All rounds</button>
    <div class="cr-card" style="margin-top:8px"><div class="cr-tag">${esc(x.date)} · Tier ${x.tier} · ${x.mode === 'claude' ? 'Claude' : 'Scripted'}${x.judged ? ' · Claude graded' : ''}</div><div class="cr-title" style="font-size:16px">${esc(x.name)}</div>
      <div class="cr-v big ${vcls(x.verdict)}">${esc(x.verdict)}</div><div class="mute sm">Average ${fmt(x.avg)} of 4 · bands: ${BANDS.map(esc).join(' / ')}</div>
      ${(b.afs || []).map(a => `<div class="cr-af">Auto-fail: ${esc(a)}</div>`).join('')}</div>
    <h2>Phase scores</h2>${dims}
    ${(b.flags || []).length ? `<div class="cr-af">Red flags: ${esc(b.flags.join('; '))}</div>` : ''}
    ${b.facts ? `<h2>Discovery</h2><p class="sm">${b.found} of ${b.facts} facts in ${b.q} questions.${b.curve ? ' Curveball fired.' : ''}${b.ship === true ? ' Ship question right.' : b.ship === false ? ' Ship question wrong.' : ''}</p>${(b.missed || []).length ? `<div class="mute sm">Missed key facts:</div>${b.missed.map(m => `<div class="note2">${esc(m)}</div>`).join('')}` : ''}` : ''}
    ${b.problem ? `<h2>Your problem card</h2><div class="note2">${esc(b.problem)}${b.metric ? `<div class="q2">Metric: ${esc(b.metric)}</div>` : ''}</div>${b.pn ? `<p class="mute sm">${esc(b.pn)}</p>` : ''}` : ''}
    ${b.xn ? `<h2>Your explanation</h2><p class="mute sm">${esc(b.xn)}</p>` : ''}
    ${b.d2 ? `<h2>Second draft</h2><p class="sm">You rewrote the ${esc(String(b.d2.k))} card: ${fmt(b.d2.b)} to ${fmt(b.d2.a)} on the scripted checks.</p>` : ''}
    ${x.take ? `<h2>Your takeaway</h2><div class="cr-card sm">${esc(x.take)}</div>` : ''}
    ${!x.dbf ? '<p class="mute sm">This round was played before debriefs were saved, so only the scores are kept.</p>' : ''}
    <div class="row" style="margin-top:10px"><button class="btn sm" data-replay="${esc(x.sid)}">Play ${esc(x.name)} again</button></div>`;
}
function bindHistory(C, pane) {
  $$('[data-h]', pane).forEach(b => b.onclick = () => { sfx('paper'); C.histSel = +b.dataset.h; openCareer(C, 'history'); });
  const bk = $('[data-back]', pane); if (bk) bk.onclick = () => { C.histSel = null; openCareer(C, 'history'); };
  const rp = $('[data-replay]', pane); if (rp) rp.onclick = () => { const id = rp.dataset.replay; C.histSel = null; C.closeSheet(true); C.enter(id); };
}

/* ---------- drills ---------- */
function drillsHTML(C) {
  const st = liveDrill(C);
  if (!st) {
    const map = skillMap(), sug = suggestDrill(map);
    return `<p class="mute sm">Four questions, about five minutes. Each one is graded with the working shown, and feeds your skill map.</p>
      ${DRILL_KINDS.map(k => { const s = map.find(m => m.id === k.skill); const n = DRILLS.hist.filter(d => d.kind === k.id); const best = n.length ? Math.max(...n.map(d => d.correct / d.total)) : null;
        return `<div class="cr-card cr-dk${k.id === sug.id ? ' sug' : ''}"><div class="cr-skt"><b>${esc(k.label)}</b>${lvBar(s ? s.level : 0)}</div><div class="sm" style="margin:4px 0 8px">${esc(k.blurb)}</div>
          <div class="row"><button class="btn sm" data-drill="${k.id}">Start</button><span class="mute sm">${k.id === sug.id ? 'Suggested for you · ' : ''}${n.length ? `${n.length} done · best ${Math.round(best * 100)}%` : 'Not tried yet'}</span></div></div>`; }).join('')}`;
  }
  const { d, i, res } = st;
  if (i >= d.questions.length) {
    const ok = res.filter(r => r.ok).length;
    return `<div class="cr-card"><div class="cr-tag">${esc(d.title)} · done</div><div class="cr-title">${ok} of ${d.questions.length}</div>
      <div class="mute sm">${ok === d.questions.length ? 'Clean sweep.' : ok >= 3 ? 'Solid. Reread the one you missed.' : ok >= 2 ? 'Halfway there. The explanations below are the lesson.' : 'Worth another go tomorrow.'} This counts toward ${esc((kindOf(d.kind) || {}).label || '')} on your skill map.</div></div>
      ${d.questions.map((q, k) => `<div class="note2"><div class="q2">${res[k] && res[k].ok ? '✓' : '✗'} Question ${k + 1}</div>${esc(q.explain)}</div>`).join('')}
      <div class="row" style="margin-top:10px"><button class="btn sm" data-again="${d.kind}">Another ${esc(d.title)} drill</button><button class="btn ghost sm" data-list="1">All drills</button></div>`;
  }
  const q = d.questions[i], done = res[i];
  const tbl = q.table ? `<table class="cr-tbl"><thead><tr><th></th>${q.table.cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${q.table.rows.map(r => `<tr><th>${esc(r[0])}</th>${r.slice(1).map(v => `<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table>` : '';
  let input;
  if (q.kind === 'mc') input = `<div class="opts2 cr-opts">${q.options.map((o, k) => `<button data-opt="${k}" class="${done ? (k === q.answer ? 'right' : k === done.given ? 'pick' : '') : ''}"${done ? ' disabled' : ''}>${esc(o)}</button>`).join('')}</div>`;
  else input = `<div class="row cr-num"><label class="sr" for="crAns">Your answer</label><input id="crAns" inputmode="decimal" autocomplete="off" placeholder="Your answer${q.unit ? ' (' + esc(q.unit) + ')' : ''}" value="${esc(done ? (done.given ?? '') : st.raw || '')}"${done ? ' disabled' : ''}>${q.unit ? `<span class="mute">${esc(q.unit)}</span>` : ''}${done ? '' : '<button class="btn sm" id="crCheck">Check</button>'}</div>`;
  return `<div class="cr-prog">${d.questions.map((_, k) => `<i class="${k < i ? (res[k] && res[k].ok ? 'ok' : 'no') : k === i ? 'now' : ''}"></i>`).join('')}</div>
    <div class="cr-card"><div class="cr-tag">${esc(d.title)} · question ${i + 1} of ${d.questions.length}</div>${i === 0 && !done ? `<p class="mute sm" style="margin:4px 0">${esc(d.intro)}</p>` : ''}
      <p class="cr-q">${esc(q.prompt)}</p>${tbl}${input}
      ${done ? `<div class="reveal cr-rev ${done.ok ? 'ok' : 'no'}"><b>${done.ok ? 'Right.' : `Not quite${q.kind === 'num' ? `: the answer is ${q.answer}${q.unit === '%' ? '%' : q.unit ? ' ' + esc(q.unit) : ''}` : ''}.`}</b> ${esc(q.explain)}</div>` : ''}</div>
    <div class="row" style="margin-top:10px">${done ? `<button class="btn" id="crNext">${i + 1 < d.questions.length ? 'Next question' : 'See results'}</button>` : ''}<button class="btn ghost sm" id="crQuit">Stop drill</button></div>`;
}
function answer(C, raw) {
  const st = C.drill; if (!st) return;
  const q = st.d.questions[st.i]; if (st.res[st.i]) return;
  const g = gradeAnswer(q, raw); st.res[st.i] = { ok: g.ok, given: g.given };
  sfx(g.ok ? 'success' : 'fail'); saveDrill(C);
  if (st.res.length === st.d.questions.length && st.res.every(Boolean)) finishDrill(C);
  openCareer(C, 'drills');
}
function finishDrill(C) {
  const st = C.drill; const ok = st.res.filter(r => r.ok).length;
  if (!st.recorded) {
    const before = skillMap().find(s => s.id === (kindOf(st.d.kind) || {}).skill);
    recordDrill(st.d, ok, st.d.questions.length, { misses: st.d.questions.filter((q, k) => !st.res[k].ok).map(q => q.id) });
    const after = skillMap().find(s => s.id === (kindOf(st.d.kind) || {}).skill);
    st.recorded = true; syncSoon();
    if (ok === st.d.questions.length) fx('confetti');
    if (before && after && after.level > before.level) { sfx('levelup'); C.toast(`${after.label}: level ${after.level}, ${LEVELS[after.level]}`); }
  }
}
function bindDrills(C, pane) {
  $$('[data-drill]', pane).forEach(b => b.onclick = () => startDrill(C, b.dataset.drill));
  const st = C.drill;
  $$('[data-opt]', pane).forEach(b => b.onclick = () => answer(C, +b.dataset.opt));
  const inp = $('#crAns', pane), chk = $('#crCheck', pane);
  if (inp && !inp.disabled) {
    inp.oninput = () => { if (st) st.raw = inp.value; };
    inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); if (inp.value.trim()) answer(C, inp.value); } };
    try { inp.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
  }
  if (chk) chk.onclick = () => { if (inp && inp.value.trim()) answer(C, inp.value); else if (inp) inp.focus(); };
  const nx = $('#crNext', pane); if (nx) nx.onclick = () => { st.i++; st.raw = ''; if (st.i >= st.d.questions.length) finishDrill(C); saveDrill(C); sfx('paper'); openCareer(C, 'drills'); };
  const qt = $('#crQuit', pane); if (qt) { let armed = false; qt.onclick = () => { if (!armed && st && st.res.length) { armed = true; qt.textContent = 'Tap again: this drill won\'t count'; return; } C.drill = null; saveDrill(C); openCareer(C, 'drills'); }; }
  const ag = $('[data-again]', pane); if (ag) ag.onclick = () => startDrill(C, ag.dataset.again);
  const ls = $('[data-list]', pane); if (ls) ls.onclick = () => { C.drill = null; saveDrill(C); openCareer(C, 'drills'); };
}

/* ---------- save file ---------- */
function saveHTML(C) {
  return `<p class="sm">Your progress lives in this browser and survives reloads. Browsers can still clear it, so keep a copy of the save file somewhere safe, or move it to another device.</p>
    <h2>Export</h2><div class="row"><button class="btn sm" id="svDl">Download save file</button><button class="btn ghost sm" id="svCopy">Copy to clipboard</button></div>
    <label class="sr" for="svOut">Save file</label><textarea id="svOut" class="cr-ta" rows="5" readonly>${esc(exportText(C.R || undefined))}</textarea>
    <h2>Import</h2><p class="mute sm">Paste a save file or pick one. This replaces your rounds, drills and settings on this device, plus the side games, lessons and outfit the file has. A round in progress is kept.</p>
    <div class="row"><label class="btn ghost sm cr-file">Choose file<input type="file" id="svFile" accept=".json,application/json,text/plain"></label></div>
    <label class="sr" for="svIn">Paste save file</label><textarea id="svIn" class="cr-ta" rows="4" placeholder="Paste the save file here"></textarea>
    <div id="svMsg" class="sm" role="status"></div><div class="row"><button class="btn sm" id="svLoad" disabled>Check save file</button></div>`;
}
function bindSave(C, pane) {
  const out = $('#svOut', pane), msg = $('#svMsg', pane), inp = $('#svIn', pane), load = $('#svLoad', pane);
  const name = () => `fde-world-save-${new Date().toISOString().slice(0, 10)}.json`;
  // On claude.ai the page can't start a download itself: it asks the downloads capability, and the button shows only
  // once that answers. Opened as a plain file, a blob link does the job.
  const dl = $('#svDl', pane), hasClaude = typeof window !== 'undefined' && window.claude && typeof window.claude.use === 'function';
  if (!C.dlP) C.dlP = hasClaude ? Promise.resolve().then(() => window.claude.use('downloads')).catch(() => null) : Promise.resolve('blob');
  dl.hidden = true;
  C.dlP.then(d => { if (d && dl.isConnected) dl.hidden = false; });
  dl.onclick = async () => {
    const d = await C.dlP;
    if (d && d !== 'blob') {
      try { await d.save({ filename: name(), data: out.value }); C.toast('Save file downloaded'); }
      catch (e) { C.toast('No file saved. Copy the text instead.'); }
      return;
    }
    try {
      const url = URL.createObjectURL(new Blob([out.value], { type: 'application/json' }));
      const a = document.createElement('a'); a.href = url; a.download = name(); document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000); C.toast('Save file downloaded');
    } catch (e) { out.select(); C.toast('Download blocked here. Copy the text instead.'); }
  };
  $('#svCopy', pane).onclick = async () => {
    try { await navigator.clipboard.writeText(out.value); C.toast('Save file copied'); }
    catch (e) { try { out.focus(); out.select(); C.toast('Selected: copy it with your keyboard or long-press'); } catch (e2) { /* ignore */ } }
  };
  let parsed = null, armed = false;
  const check = () => {
    armed = false; load.textContent = 'Check save file';
    const t = inp.value.trim(); if (!t) { msg.textContent = ''; load.disabled = true; parsed = null; return; }
    parsed = parseSave(t);
    if (!parsed.ok) { msg.innerHTML = `<span class="cr-bad">${esc(parsed.error)}</span>`; load.disabled = true; return; }
    const s = parsed.summary;
    msg.innerHTML = `Found: tier ${s.tier}, ${s.rounds} round${s.rounds === 1 ? '' : 's'}, ${s.drills} drill${s.drills === 1 ? '' : 's'}${s.exported ? `, saved ${esc(s.exported.slice(0, 10))}` : ''}.${s.side.length ? ` Also ${s.side.map(k => SIDE_LABELS[k]).join(', ')}.` : ''}`;
    load.disabled = false; load.textContent = 'Load this save';
  };
  inp.oninput = check;
  $('#svFile', pane).onchange = e => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    if (f.size > 4e6) { msg.innerHTML = '<span class="cr-bad">That file is too big to be a save file.</span>'; return; }
    const rd = new FileReader(); rd.onload = () => { inp.value = String(rd.result || ''); check(); }; rd.readAsText(f);
  };
  load.onclick = () => {
    if (!parsed || !parsed.ok) return;
    if (!armed) { armed = true; load.textContent = `Tap again: replace your ${PRO.hist.length} round${PRO.hist.length === 1 ? '' : 's'}`; load.classList.add('danger'); return; }
    const r = importSave(inp.value.trim());
    if (!r.ok) { msg.innerHTML = `<span class="cr-bad">${esc(r.error)}</span>`; return; }
    loadTower(); loadYard(); loadWorks(); loadDocks(); reloadLearn(); reloadWardrobe();
    C.drill = null; store.del('drill'); C.histSel = null; C.mapSel = null; C.draft = null; C.pcache = {}; syncSoon();
    sfx('success'); C.toast(`Loaded: tier ${r.summary.tier}, ${r.summary.rounds} rounds, ${r.summary.drills} drills`);
    if (!C.R && !C.locked) C.render();
    openCareer(C, 'overview');
  };
}

/* ---------- after a round ---------- */
// Toast text for tier moves and new badges, and a floating offer of the suggested drill.
export function afterRound(C, { badgesBefore }) {
  const now = badges().filter(b => b.got).map(b => b.id), fresh = now.filter(id => !badgesBefore.includes(id));
  const msgs = [];
  if (fresh.length) { const b = badges().filter(x => fresh.includes(x.id)).map(x => x.label); msgs.push(`Badge${b.length > 1 ? 's' : ''}: ${b.join(', ')}`); }
  if (!hasProfile()) msgs.push('Make your FDE in Career › Profile to join the team board');
  // One at a time: the verdict toast, then these, then the drill offer once they're done.
  msgs.forEach(m => C.toast(m));
  syncSoon();
  whenToastsDone(() => { if (!C.R) offerDrill(C); });
}
export function offerDrill(C) {
  if (typeof document === 'undefined') return;
  const k = suggestDrill();
  const old = $('.cr-offer', C.root); if (old) old.closest('.rd-float')?.remove();
  const pill = document.createElement('div'); pill.className = 'rd rd-float';
  pill.innerHTML = `<div class="rd-pill frame cr-offer" role="status"><span>Five-minute drill while it's fresh: <b>${esc(k.label)}</b></span><span class="row"><button class="btn sm" data-a="go">Start</button><button class="btn ghost sm" data-a="x">Later</button></span></div>`;
  C.root.appendChild(pill);
  $('[data-a="go"]', pill).onclick = () => { pill.remove(); startDrill(C, k.id); };
  $('[data-a="x"]', pill).onclick = () => pill.remove();
  setTimeout(() => { if (pill.isConnected) pill.remove(); }, 15000);
}
export { isUnlocked };
