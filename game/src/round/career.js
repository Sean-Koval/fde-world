// Career sheet (round owner, DOM only): overview with the city map and next unlock, skill map, round history with
// past debriefs, five-minute drills, and the save file. Opened with C.career(tab) from the menu, the calm list and
// the post-round drill offer.
import './career.css';
import index from '../data/index.json';
import { esc, shortDate } from '../core/text.js';
import { store } from '../core/storage.js';
import { PRO, TIERS, listCompanies, isUnlocked, openTier } from '../core/progress.js';
import { DIMS, BANDS } from '../core/scoring.js';
import { DRILL_KINDS, kindOf, makeDrill, freshSeed, gradeAnswer } from '../core/drills.js';
import { DRILLS, recordDrill, skillMap, suggestDrill, LEVELS, SKILL_WHAT, titleOf, nextUnlock, practiceDays, thisWeek, badges, exportText,
  parseSave, importSave, loadDrills, evidence } from '../core/career.js';
import { $, $$, sfx, fx, icon, glyph, offerCard, whenToastsDone } from './dom.js';
import { profileHTML, bindProfile, teamHTML, bindTeam, lookPortrait } from './team.js';
import { onTeam, syncSoon } from '../core/team.js';
import { hasProfile, PROFILE, DEFAULT_LOOK } from '../core/profile.js';
import { serviceLogHTML } from './yard.js';
import { wardrobeHTML, bindWardrobe } from './wardrobe.js';
import { rewardsForBadge, reloadWardrobe } from '../core/cosmetics.js';
import { crafts } from '../core/medals.js';
import { awardImg, awardMeter, nearLine } from './award.js';
import { badgeImg } from '../art/people/badge-art.js';
import { SIDE_LABELS } from '../core/sidesave.js';
import { loadTower } from '../core/tower.js';
import { loadYard } from '../core/yard.js';
import { loadWorks } from '../core/works.js';
import { loadDocks } from '../core/docks.js';
import { reloadLearn } from '../core/lessons.js';
import { PARK_DISTRICTS } from '../world/parkmap.js';
import { debriefOf } from '../core/debriefs.js';
import { pathHTML, bindPath, canGo, goZone } from './path.js';
import { glanceHTML, bindGlance, bar, move, tone } from './glance.js';
import { scoreline, notesOn, byMonth, monthOf, monthName, FIVE, wayOf } from '../core/scoreline.js';
import { LESSON_FOR_DIM, LESSON_FOR_WEAK } from '../core/lessons.js';
import { placeOf } from '../world/places.js';
import { standing } from '../core/standing.js';

export const TABS = [['overview', 'Career'], ['team', 'Team'], ['profile', 'Profile'], ['wardrobe', 'Wardrobe'], ['skills', 'Skills'], ['systems', 'Systems'], ['history', 'Rounds'], ['drills', 'Drills'], ['save', 'Save']];
const TAB_ICON = { overview: 'brief', team: 'team_board', profile: 'person', wardrobe: 'shirt', skills: 'target', systems: 'plug', history: 'scroll', drills: 'cards', save: 'save' };
const DRILL_ICON = { judge: 'chart', stats: 'target', injection: 'warn', framing: 'chat' };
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
  C.drillNow = kind => startDrill(C, kind); C.sheetFrom = null;
  tab = tab || C.crTab || 'overview'; const other = C.crTab !== tab; C.crTab = tab;
  loadDrills();
  const body = `<div class="cr-tabs" role="tablist" aria-label="Career pages">${TABS.map(([t, l]) => `<button type="button" role="tab" aria-selected="${t === tab}" tabindex="${t === tab ? 0 : -1}" class="ui-tab${t === tab ? ' on' : ''}" data-crtab="${t}">${icon(TAB_ICON[t])}<span>${l}</span></button>`).join('')}</div><div class="cr" id="crBody" role="tabpanel">${tabHTML(C, tab)}</div>`;
  C.openSheet('career', 'Career', body, pane => {
    $$('[data-crtab]', pane).forEach(b => b.onclick = () => { sfx('click'); C.histSel = null; C.histSkill = ''; C.histAll = false; pane.scrollTop = 0; openCareer(C, b.dataset.crtab); });
    bindTab(C, tab, pane);
    if (other) pane.scrollTop = 0; // another page starts at its top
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
  else if (tab === 'skills') {
    $$('[data-gozone]', pane).forEach(b => b.onclick = () => goZone(C, b.dataset.gozone));
    $$('[data-drill]', pane).forEach(b => b.onclick = () => startDrill(C, b.dataset.drill));
    $$('[data-lesson]', pane).forEach(b => b.onclick = () => openLesson(C, pane, b.dataset.lesson));
  }
}

/* ---------- overview: title, unlock, week, map, badges ---------- */
function overviewHTML(C) {
  const nu = nextUnlock(), wk = thisWeek(), pd = practiceDays(), bd = badges(), got = bd.filter(b => b.got).length;
  const p = PROFILE.p, n = PRO.hist.length, d = DRILLS.hist.length;
  const steps = [1, 2, 3, 4, 5].map(t => `<li class="${t === PRO.tier ? 'cur' : t < PRO.tier ? 'past' : ''}"${t === PRO.tier ? ' aria-current="step"' : ''}><i>${t < PRO.tier ? glyph('check') : t}</i><b>${esc(titleOf(t))}</b><span>${esc(TIERS[t - 1])}</span></li>`).join('');
  const say = nu ? `Tier ${PRO.tier} of 5. ${nu.have} of ${nu.need} Hires toward ${nu.title}.` : 'Tier 5 of 5. Every company is open.';
  return `<div class="cr-hero ui-doc"><img alt="" src="${lookPortrait(p ? p.look : DEFAULT_LOOK, 'happy', p ? p.name : 'FDE')}">
      <div><div class="cr-title">${esc(titleOf(PRO.tier))}</div><p>${p ? `${esc(p.name)}. ` : ''}${esc(say)} ${n} round${n === 1 ? '' : 's'}, ${d} drill${d === 1 ? '' : 's'}.</p></div>
      <button type="button" class="btn ghost sm" data-crgo="profile">${p ? 'Edit' : 'Add your name'}</button></div>
    ${pathHTML(glanceHTML(undefined, C.sclBy))}
    <h2>Your title</h2><ol class="cr-steps">${steps}</ol>
    ${nu ? `<div class="cr-next cr-card"><div class="cr-skt"><b>Next: ${esc(nu.title)}</b><span class="cr-of">${nu.have} of ${nu.need}</span></div>
      <div class="cr-meter seg" role="progressbar" aria-label="Rounds toward tier ${nu.tier}" aria-valuemin="0" aria-valuemax="${nu.need}" aria-valuenow="${nu.have}">${Array.from({ length: nu.need }, (_, i) => `<i class="${i < nu.have ? 'on' : ''}"></i>`).join('')}</div>
      <p class="sm">Close ${nu.need} rounds at Hire or better, on different days, at tier ${PRO.tier} or above. A round counts at 3.25 or more with no auto-fail, on your first visit to the company.</p>
      ${openTier() > PRO.tier ? `<p class="sm">You've been to every tier ${PRO.tier} company, so tier ${openTier()} doors are open to you already: a Hire there counts.</p>` : ''}
      ${nu.companies.length ? `<details class="cr-more"><summary>Opens ${nu.companies.length} compan${nu.companies.length === 1 ? 'y' : 'ies'}</summary><p class="mute sm">${nu.companies.map(esc).join(', ')}.</p></details>` : ''}</div>`
    : '<div class="cr-next cr-card"><b>Top tier</b><p class="sm">Every company is open.</p></div>'}
    <div class="cr-stats">
      <div>${icon(wk.rounds ? 'good' : 'calendar')}<b>${wk.rounds ? 'Done' : 'Not yet'}</b><span>This week's round</span></div>
      <div>${icon('cards')}<b>${wk.drills}</b><span>Drills this week</span></div>
      <div>${icon('run')}<b>${pd.recent}</b><span>Practice days of the last 14</span></div>
    </div>
    <h2>Companies</h2>${cityMapHTML(C)}
    <h2>Craft</h2><div class="cr-crafts">${crafts().map(m => `<button type="button" class="cr-craft${m.got ? ' got' : ''}" data-craft="${m.id}">${awardImg(m)}<b>${esc(m.label)}</b>${awardMeter(m)}<small>${esc(m.lv === 3 ? 'Gold. The best there is.' : nearLine(m) || m.how)}</small></button>`).join('')}</div>
    <h2>Badges, ${got} of ${bd.length}</h2><div class="cr-badges">${bd.map(b => `<div class="cr-badge${b.got ? ' got' : ''}"><img class="aw-img aw-b" alt="" src="${badgeImg(b.id, { locked: !b.got })}"><div><b>${esc(b.label)}</b><small>${b.got ? 'Earned. ' : ''}${esc(b.how)}</small>${rewardLine(b.id)}</div></div>`).join('')}</div>`;
}
const rewardLine = id => { const r = rewardsForBadge(id); return r.length ? `<span class="cr-rw">Unlocks: ${r.map(i => esc(i.label)).join(', ')}</span>` : ''; };
function cityMapHTML(C) {
  const list = listCompanies();
  const lot = c => {
    const on = C.mapSel === c.id;
    const st = c.weekly ? icon('flag') : !c.unlocked ? icon('lock') : `<i class="cr-sq"></i>`;
    const say = c.verdict ? `<span class="cr-v ${vcls(c.verdict)}">${esc(c.verdict)}</span>` : c.weekly ? '<span class="cr-v wk">This week</span>' : '';
    return `<button type="button" class="cr-lot${c.unlocked ? '' : ' locked'}${c.weekly ? ' weekly' : ''} ${vcls(c.verdict)}${on ? ' sel' : ''}" data-co="${c.id}" aria-expanded="${on}" aria-label="${esc(c.company)}, tier ${c.tier}${c.unlocked ? '' : ', locked'}${c.verdict ? ', best ' + esc(c.verdict) : ''}${c.weekly ? ', this week' : ''}">${st}<span class="nm">${esc(c.company)}</span>${say}<span class="t">${c.tier}</span></button>${on ? lotDetail(C, c) : ''}`;
  };
  const block = ([v, name]) => {
    const cos = list.filter(c => c.vertical === v).sort((a, b) => a.tier - b.tier);
    return cos.length ? `<section class="cr-district v-${v.split(' ')[0]}"><h3 class="cr-dname">${esc(name)}<span>Tier</span></h3>${cos.map(lot).join('')}</section>` : '';
  };
  const others = list.filter(c => !VERT.some(([v]) => v === c.vertical) && !PARK_VERT.some(([v]) => v === c.vertical));
  const extra = others.length ? `<section class="cr-district"><h3 class="cr-dname">Elsewhere<span>Tier</span></h3>${others.map(lot).join('')}</section>` : '';
  const park = PARK_VERT.map(block).join('');
  return `<div class="cr-map">${VERT.map(block).join('')}${extra}</div>${park ? `<h2>Harbor Park, by tram</h2><div class="cr-map cr-park">${park}</div>` : ''}`;
}
function lotDetail(C, sel) {
  const s = index.scenarios.find(x => x.id === sel.id) || {};
  return `<div class="cr-sel"><p>${esc(sel.title.replace(sel.company + ', ', '').replace(/^./, c => c.toUpperCase()))}. ${s.flavor === 'openai' ? 'OpenAI-style round' : 'Anthropic-style round'}${sel.verdict ? `. Best so far: ${esc(sel.verdict)}${sel.last && sel.last !== sel.verdict ? `, last time: ${esc(sel.last)}` : ''}` : ''}.</p>
      ${sel.unlocked ? `<button type="button" class="btn sm" data-enter="${sel.id}">${C.R && C.R.sid === sel.id ? 'Back to the round' : 'Go in'}</button>` : `<p class="mute sm">Opens at tier ${sel.tier}. ${PRO.tier < sel.tier ? `You're at tier ${PRO.tier}.` : ''}</p><button type="button" class="btn ghost sm" data-practice="${sel.id}">Practice it anyway</button>`}</div>`;
}
function bindOverview(C, pane) {
  bindPath(C, pane, { drill: id => startDrill(C, id), lesson: id => openLesson(C, pane, id) });
  bindGlance(pane, { open: i => openRound(C, pane, i), skill: k => showSkill(C, pane, k), month: k => showMonth(C, pane, k), by: k => { sfx('click'); C.sclBy = k; openCareer(C, 'overview'); const on = $('[data-sclby][aria-checked="true"]', pane); if (on) on.focus({ preventScroll: true }); } });
  $$('[data-craft]', pane).forEach(b => b.onclick = () => { sfx('click'); C.wdTab = 'medals'; C.wdMedal = b.dataset.craft; pane.scrollTop = 0; openCareer(C, 'wardrobe'); });
  $$('[data-crgo]', pane).forEach(b => b.onclick = () => { sfx('click'); C.histSel = null; C.histSkill = ''; C.histAll = false; pane.scrollTop = 0; openCareer(C, b.dataset.crgo); });
  $$('[data-drill]', pane).forEach(b => b.onclick = () => startDrill(C, b.dataset.drill));
  $$('[data-co]', pane).forEach(b => b.onclick = () => { sfx('blip'); C.mapSel = C.mapSel === b.dataset.co ? null : b.dataset.co; openCareer(C, 'overview'); setTimeout(() => { const s = $('.cr-sel', pane.ownerDocument); if (s) try { s.scrollIntoView({ block: 'nearest' }); } catch (e) { /* jsdom */ } }, 20); });
  const en = $('[data-enter]', pane); if (en) en.onclick = () => { const id = en.dataset.enter; C.mapSel = null; C.closeSheet(true); C.enter(id); };
  const pr = $('[data-practice]', pane); if (pr) pr.onclick = () => { const id = pr.dataset.practice; C.mapSel = null; C.closeSheet(true); C.setSetting('practiceAll', true); C.enter(id); };
}

// One past round's lessons, from the chart or the Rounds page. It opens at its top.
function openRound(C, pane, i) { sfx('paper'); C.histSel = i; pane.scrollTop = 0; openCareer(C, 'history'); }
// The Rounds page for one skill, or for all of them when k is empty.
function showSkill(C, pane, k) { sfx('paper'); C.histSkill = k; C.histSel = null; C.histAll = false; pane.scrollTop = 0; openCareer(C, 'history'); }
// The Rounds page, opened at one month of it.
function showMonth(C, pane, key) {
  C.histSkill = ''; C.histSel = null; C.histAll = true; sfx('paper'); openCareer(C, 'history');
  const h = $$('[data-month]', pane).find(x => x.dataset.month === key); if (h && h.scrollIntoView) h.scrollIntoView({ block: 'start' });
}
// A lesson from the Learning Center, with a way back to the page and the place you left.
function openLesson(C, pane, id) {
  const { crTab: tab, histSel: sel, histSkill: skill, histAll: all } = C, y = pane.scrollTop;
  C.sheetFrom = { label: 'Career', go() { Object.assign(C, { histSel: sel, histSkill: skill, histAll: all }); openCareer(C, tab); pane.scrollTop = y; } };
  C.learn(id);
}

/* ---------- skills ---------- */
const WHERE = { yard: ['plug', "Practice at the Integration Yard, past the east end of the city's roads."], works: ['pad', "Practice at Blueprint Works, past the west end of the city's roads."], docks: ['cards', "Practice at the Decomposition Docks, past the south end of the city's roads."] };
function skillsHTML() {
  const map = skillMap(); const areas = [...new Set(map.map(s => s.area))];
  const seen = map.filter(s => s.level).length, sl = scoreline(), weak = sl.weak ? sl.weakest.skill : null, walk = canGo();
  const one = s => {
    const w = s.yard ? WHERE.yard : s.works ? WHERE.works : s.docks ? WHERE.docks : null;
    const note = s.level ? `${LEVELS[s.level]}, ${s.n === 1 ? `${fmt(s.mean)} in one score` : `${fmt(s.mean)} lately, ${s.n} scores in all`}${s.trend > 0.2 ? ', rising' : s.trend < -0.2 ? ', slipping' : ''}` : LEVELS[0];
    const ev = evidence(s).slice(-8), first = s.id === weak, les = LESSON_FOR_DIM[s.fin] || LESSON_FOR_WEAK[s.weak];
    const acts = `${w && walk ? `<button type="button" class="btn ghost sm" data-gozone="${s.yard ? 'yard' : s.works ? 'works' : 'docks'}">Go and practice</button>` : ''}${!w && s.drill && s.level < 5 ? `<button type="button" class="btn ghost sm" data-drill="${s.drill}">Drill it, 5 min</button>` : ''}${les && s.level < 4 ? `<button type="button" class="btn ghost sm" data-lesson="${les}">Read the lesson</button>` : ''}`;
    return `<div class="cr-skill${first ? ' weak' : ''}"><div class="cr-skt"><b>${esc(s.label)}</b>${lvBar(s.level)}</div>
      ${ev.length > 1 ? `<div class="scl-mini" role="img" aria-label="Last ${ev.length} scores, oldest first: ${ev.map(e => (+e.v).toFixed(1)).join(', ')}">${ev.map(e => bar(e.v, e.rep)).join('')}</div>` : ''}
      ${s.level ? `<p class="mute sm">${first ? '<b class="cr-wk">Your weakest in rounds.</b> ' : ''}${note}${s.rusty ? '. Last practiced over 30 days ago' : ''}.</p>` : `<p class="sm">${esc(SKILL_WHAT[s.id] || '')}</p>`}
      ${s.level && s.level < 4 ? `<p class="sm cr-hint">${esc(s.hint)}</p>` : ''}${w ? `<p class="mute sm cr-where">${icon(w[0])}${w[1]}</p>` : ''}${acts ? `<div class="row">${acts}</div>` : ''}</div>`;
  };
  return `<p class="mute sm">${seen ? `${seen} of ${map.length} skills have evidence so far.` : 'These are the eleven skills the game looks for. One round shows eight of them, and a drill shows one in five minutes.'} Levels come from your debrief scores, recent rounds most, and your drills.</p>
    ${areas.map(a => `<h2>${esc(a)}</h2><div class="cr-skills">${map.filter(s => s.area === a).map(one).join('')}</div>`).join('')}
    <details class="cr-more"><summary>How levels work</summary><p class="mute sm">A replay of a company whose answers you've seen counts less. Interview-ready needs strong work on at least two days.</p></details>`;
}

/* ---------- history ---------- */
function historyHTML(C) {
  const h = PRO.hist;
  if (C.histSel != null && h[C.histSel]) return histDetailHTML(h[C.histSel], C.histSel);
  if (!h.length) return `<div class="ui-empty">${icon('scroll', { size: 48 })}<b>No rounds yet</b><p>Every round you finish is kept here with its scores, what you missed and the note you wrote to yourself, so you can read it before the next one.</p><button type="button" class="btn" data-first="1">Go to your first company</button></div>`;
  const dr = DRILLS.hist.slice(-12).reverse(), all = h.map((x, i) => [x, i]).reverse(), list = C.histAll ? all : all.slice(0, HIST_SHOW);
  const on = FIVE.find(f => f.k === C.histSkill), chip = (k, label) => { const y = k === (on ? on.k : ''); return `<button type="button" role="radio" aria-checked="${y}" tabindex="${y ? 0 : -1}" class="btn ghost sm" data-hskill="${k}">${esc(label)}</button>`; };
  const pick = `<div class="cr-pick" role="radiogroup" aria-label="Show">${chip('', 'All rounds')}${FIVE.map(f => chip(f.k, f.label)).join('')}</div>`;
  if (on) return pick + skillNotesHTML(C, on);
  // a heading for each month, with its own average, once the rounds span more than one
  const months = byMonth(), monthHead = (x, [above] = []) => { const k = monthOf(x.date); if (months.length < 2 || (above && monthOf(above.date) === k)) return ''; const m = months.find(q => q.key === k); return `<h2 class="cr-month" data-month="${k}">${esc(monthName(k))}${m ? `<span>${m.n} round${m.n === 1 ? '' : 's'}, average ${fmt(m.avg)}${m.rep ? ', all replays' : ''}</span>` : ''}</h2>`; };
  return `${pick}<p class="mute sm">Pick a round to read its lessons again. The bars are ${FIVE.map(f => f.label.toLowerCase()).join(', ')}.</p>${list.map(([x, i], j) => `${monthHead(x, list[j - 1])}<button type="button" class="cr-hist" data-h="${i}"><span class="cr-v ${vcls(x.verdict)}">${esc(x.verdict)}</span><span class="cr-hn"><b>${esc(histName(x))}</b><small>${[esc(shortDate(x.date) || x.date || ''), x.tier ? 'tier ' + x.tier : '', x.mode === 'claude' ? 'with Claude' : '', x.af ? 'auto-fail' : '', x.rep ? 'replay' : ''].filter(Boolean).join(', ')}</small></span><span class="scl-mini five" aria-hidden="true">${FIVE.map(f => bar((x.fin || {})[f.k], x.rep)).join('')}</span><span class="cr-avg">${fmt(x.avg)}</span>${glyph('next')}</button>`).join('')}
    ${list.length < all.length ? `<div class="row" style="margin-top:10px"><button type="button" class="btn ghost sm" data-hall="1">Show the ${all.length - list.length} older ones</button></div>` : ''}
    ${dr.length ? `<h2>Recent drills</h2>${dr.map(d => `<div class="cr-line">${icon(DRILL_ICON[d.kind] || 'cards')}<span>${esc((kindOf(d.kind) || {}).label || d.kind)}<small>${esc(d.date)}</small></span><b>${d.correct} of ${d.total}</b></div>`).join('')}` : ''}`;
}
const HIST_SHOW = 20;
// One skill across every round: the score, and what the debrief said about it.
function skillNotesHTML(C, f) {
  const all = notesOn(f.k), list = C.histAll ? all : all.slice(0, HIST_SHOW), c = scoreline().skills.find(s => s.k === f.k);
  if (!all.length || c.now == null) return `<div class="ui-empty">${icon('scroll', { size: 48 })}<b>No ${esc(f.label.toLowerCase())} scores yet</b><p>${esc(f.what)}. The next round you finish puts its note here.</p></div>`;
  const row = x => `<button type="button" class="cr-hist cr-note" data-h="${x.i}"><b class="${tone(x.v)}">${x.v.toFixed(1)}</b><span class="cr-hn"><span class="cr-say${x.note ? '' : ' mute'}">${esc(x.note || 'No note was kept for this round.')}</span><small>${[esc(histName(x)), esc(shortDate(x.date)), x.rep ? 'replay' : ''].filter(Boolean).join(', ')}</small></span>${glyph('next')}</button>`;
  return `<div class="cr-row cr-card"><div><b>${esc(f.label)}, ${c.now.toFixed(1)} of 4 lately</b><p class="sm">What each debrief said about it, newest first. The note that keeps coming back is the one to fix.</p></div><button type="button" class="btn sm" data-lesson="${f.lesson}">Read the lesson</button></div>
    ${list.map(row).join('')}
    ${list.length < all.length ? `<div class="row" style="margin-top:10px"><button type="button" class="btn ghost sm" data-hall="1">Show the ${all.length - list.length} older ones</button></div>` : ''}`;
}
const histName = x => x.name || (index.scenarios.find(s => s.id === x.sid) || {}).company || 'Round';
// The lowest two phases of a round, with what its debrief said to do about each: the part worth reading before the next one.
function carryHTML(x, b) {
  const low = DIMS.filter(([k]) => x.fin && x.fin[k] != null && x.fin[k] < 4).sort((p, q) => x.fin[p[0]] - x.fin[q[0]]).slice(0, 2);
  if (!low.length && !x.take) return '';
  return `<section class="cr-carry"><h2>Carry this into your next round</h2>
    ${low.map(([k, l]) => `<div class="cr-cl"><b>${l}, ${fmt(x.fin[k])}</b>${b.gap && b.gap[k] ? `<p>${esc(b.gap[k])}</p>` : ''}${LESSON_FOR_DIM[k] ? `<button type="button" class="btn ghost sm" data-lesson="${LESSON_FOR_DIM[k]}">Read the lesson</button>` : ''}</div>`).join('')}
    ${x.take ? `<div class="cr-cl"><b>Your own takeaway</b><p>${esc(x.take)}</p></div>` : ''}</section>`;
}
function histDetailHTML(x, i) {
  const b = x.dbf || {}, H = PRO.hist, prev = H.slice(0, i).reverse().find(h => h && h.fin && !h.rep);
  const dims = DIMS.map(([k, l]) => { const v = x.fin && x.fin[k]; return `<div class="cr-ph"><div class="cr-skt"><b>${l}</b><span class="cr-pv">${v != null && prev && prev.fin[k] != null ? move(wayOf(v - prev.fin[k]), v - prev.fin[k]) : ''}${v != null ? fmt(v) : '-'}</span></div>${v != null ? `<div class="cr-meter"><i style="width:${v / 4 * 100}%" class="${v < 2.5 ? 'low' : v < 3.25 ? 'mid' : ''}"></i></div>` : ''}${b.gap && b.gap[k] ? `<div class="sm">${esc(b.gap[k])}</div>` : ''}${x.self && x.self[k] ? `<div class="mute sm">You gave yourself ${x.self[k]}.</div>` : ''}</div>`; }).join('');
  const go = (j, label) => `<button type="button" class="btn ghost sm" data-h="${j}"${H[j] ? '' : ' disabled'}>${label}</button>`;
  return `<div class="row cr-hnav"><button type="button" class="btn ghost sm" data-back="1">${glyph('back')} All rounds</button><span></span>${go(i - 1, 'Earlier')}${go(i + 1, 'Later')}</div>
    <div class="ui-doc cr-doc"><p class="mute sm">${esc(shortDate(x.date) || x.date || '')}, ${x.tier ? `tier ${x.tier}, ` : ''}${x.mode === 'claude' ? 'with Claude' : 'scripted'}${x.judged ? ', graded by Claude' : ''}</p><h1>${esc(histName(x))}</h1>
      <div class="cr-v big ${vcls(x.verdict)}">${esc(x.verdict)}</div><p class="mute sm">Average ${fmt(x.avg)} of 4. Bands: ${BANDS.map(esc).join(', ')}.</p>
      ${(b.afs || []).map(a => `<div class="cr-af">Auto-fail: ${esc(a)}</div>`).join('')}
    ${carryHTML(x, b)}
    <h2>Scores</h2>${prev ? `<p class="mute sm">Arrows compare with ${esc(histName(prev))}, the round before.</p>` : ''}${dims}
    ${(b.flags || []).length ? `<div class="cr-af">Red flags: ${esc(b.flags.join('; '))}</div>` : ''}
    ${b.facts ? `<h2>Discovery</h2><p class="sm">${b.found} of ${b.facts} facts in ${b.q} questions.${b.curve ? ' Curveball fired.' : ''}${b.ship === true ? ' Ship question right.' : b.ship === false ? ' Ship question wrong.' : ''}</p>${(b.missed || []).length ? `<div class="mute sm">Missed key facts:</div>${b.missed.map(m => `<div class="note2">${esc(m)}</div>`).join('')}` : ''}` : ''}
    ${b.problem ? `<h2>Your problem card</h2><div class="note2">${esc(b.problem)}${b.metric ? `<div class="q2">Metric: ${esc(b.metric)}</div>` : ''}</div>${b.pn ? `<p class="mute sm">${esc(b.pn)}</p>` : ''}` : ''}
    ${b.xn ? `<h2>Your explanation</h2><p class="mute sm">${esc(b.xn)}</p>` : ''}
    ${b.d2 ? `<h2>Second draft</h2><p class="sm">You rewrote the ${esc(String(b.d2.k))} card: ${fmt(b.d2.b)} to ${fmt(b.d2.a)} on the scripted checks.</p>` : ''}
    ${!x.dbf ? '<p class="mute sm">This round was played before debriefs were saved, so only the scores are kept.</p>' : ''}</div>
    <div class="row" style="margin-top:14px">${debriefOf(x.awardId) ? `<button class="btn sm" data-reopen="${esc(x.awardId)}">${x.take ? 'Read the whole debrief' : 'Finish the debrief'}</button>` : ''}<button class="btn sm${debriefOf(x.awardId) ? ' ghost' : ''}" data-replay="${esc(x.sid)}">Play ${esc(histName(x))} again</button><p class="mute sm">You've read these answers, so a replay counts for less and never moves your title.</p></div>`;
}
function bindHistory(C, pane) {
  $$('[data-h]', pane).forEach(b => b.onclick = () => openRound(C, pane, +b.dataset.h));
  $$('[data-lesson]', pane).forEach(b => b.onclick = () => openLesson(C, pane, b.dataset.lesson));
  $$('[data-hskill]', pane).forEach(b => b.onclick = () => { const k = b.dataset.hskill; showSkill(C, pane, k); const again = $$('[data-hskill]', pane).find(x => x.dataset.hskill === k); if (again) again.focus({ preventScroll: true }); });
  const al = $('[data-hall]', pane); if (al) al.onclick = () => { sfx('click'); C.histAll = true; openCareer(C, 'history'); };
  const fr = $('[data-first]', pane); if (fr) fr.onclick = () => { const { now } = standing(); C.closeSheet(true); if (!(now.kind === 'round' && C.R && C.R.sid === now.id)) C.enter(now.id); };
  const ro = $('[data-reopen]', pane); if (ro) ro.onclick = () => C.reopen(ro.dataset.reopen);
  const bk = $('[data-back]', pane); if (bk) bk.onclick = () => { C.histSel = null; openCareer(C, 'history'); };
  const rp = $('[data-replay]', pane); if (rp) rp.onclick = () => { const id = rp.dataset.replay; C.histSel = null; C.closeSheet(true); C.enter(id); };
}

/* ---------- drills ---------- */
function drillsHTML(C) {
  const st = liveDrill(C);
  if (!st) {
    const map = skillMap(), sug = suggestDrill(map);
    return `<p class="mute sm">Four questions, about five minutes. Each answer comes with the working shown, and counts on your skill map.</p>
      ${DRILL_KINDS.map(k => { const s = map.find(m => m.id === k.skill); const n = DRILLS.hist.filter(d => d.kind === k.id); const best = n.length ? Math.max(...n.map(d => d.correct / d.total)) : null;
        return `<div class="cr-card cr-dk cr-row${k.id === sug.id ? ' sug' : ''}">${icon(DRILL_ICON[k.id] || 'cards', { size: 48 })}<div><div class="cr-skt"><b>${esc(k.label)}</b>${lvBar(s ? s.level : 0)}</div><p class="sm">${esc(k.blurb)}</p><p class="mute sm">${k.id === sug.id ? (s && s.level ? 'Suggested: your lowest of the four. ' : 'Suggested: nothing has shown this one yet. ') : ''}${n.length ? `${n.length} done, best ${Math.round(best * 100)}%.` : 'Not tried yet.'}</p></div>
          <button type="button" class="btn${k.id === sug.id ? '' : ' ghost'} sm" data-drill="${k.id}" aria-label="Start ${esc(k.label)}">Start</button></div>`; }).join('')}`;
  }
  const { d, i, res } = st;
  if (i >= d.questions.length) {
    const ok = res.filter(r => r.ok).length;
    return `<div class="cr-card cr-row">${icon(ok === d.questions.length ? 'trophy' : ok >= 2 ? 'medal' : 'book', { size: 48 })}<div><div class="cr-tag">${esc(d.title)}, done</div><div class="cr-title">${ok} of ${d.questions.length}</div>
      <p class="mute sm">${ok === d.questions.length ? 'Clean sweep.' : ok >= 3 ? 'Solid. Reread the one you missed.' : ok >= 2 ? 'Halfway there. The explanations below are the lesson.' : 'Worth another go tomorrow.'} This counts toward ${esc((kindOf(d.kind) || {}).label || '')} on your skill map.</p></div></div>
      ${d.questions.map((q, k) => `<div class="cr-line top">${icon(res[k] && res[k].ok ? 'good' : 'bad', { label: res[k] && res[k].ok ? 'Right' : 'Wrong' })}<span><b>Question ${k + 1}</b>${esc(q.explain)}</span></div>`).join('')}
      <div class="row" style="margin-top:10px"><button class="btn sm" data-again="${d.kind}">Another ${esc(d.title)} drill</button><button class="btn ghost sm" data-list="1">All drills</button></div>`;
  }
  const q = d.questions[i], done = res[i];
  const tbl = q.table ? `<table class="cr-tbl"><thead><tr><th></th>${q.table.cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${q.table.rows.map(r => `<tr><th>${esc(r[0])}</th>${r.slice(1).map(v => `<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table>` : '';
  let input;
  if (q.kind === 'mc') input = `<div class="opts2 cr-opts">${q.options.map((o, k) => `<button data-opt="${k}" class="${done ? (k === q.answer ? 'right' : k === done.given ? 'pick' : '') : ''}"${done ? ' disabled' : ''}>${esc(o)}</button>`).join('')}</div>`;
  else input = `<div class="row cr-num"><label class="sr" for="crAns">Your answer</label><input id="crAns" inputmode="decimal" autocomplete="off" placeholder="Your answer${q.unit ? ' (' + esc(q.unit) + ')' : ''}" value="${esc(done ? (done.given ?? '') : st.raw || '')}"${done ? ' disabled' : ''}>${q.unit ? `<span class="mute">${esc(q.unit)}</span>` : ''}${done ? '' : '<button class="btn sm" id="crCheck">Check</button>'}</div>`;
  return `<div class="cr-prog">${d.questions.map((_, k) => `<i class="${k < i ? (res[k] && res[k].ok ? 'ok' : 'no') : k === i ? 'now' : ''}"></i>`).join('')}</div>
    <div class="ui-doc cr-doc"><div class="cr-tag">${esc(d.title)}, question ${i + 1} of ${d.questions.length}</div>${i === 0 && !done ? `<p class="mute sm" style="margin:4px 0">${esc(d.intro)}</p>` : ''}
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
  const qt = $('#crQuit', pane); if (qt) { let armed = false; qt.onclick = () => { if (!armed && st && st.res.length) { armed = true; qt.textContent = 'Click again: this drill won\'t count'; return; } C.drill = null; saveDrill(C); openCareer(C, 'drills'); }; }
  const ag = $('[data-again]', pane); if (ag) ag.onclick = () => startDrill(C, ag.dataset.again);
  const ls = $('[data-list]', pane); if (ls) ls.onclick = () => { C.drill = null; saveDrill(C); openCareer(C, 'drills'); };
}

/* ---------- save file ---------- */
function saveHTML(C) {
  return `<p class="sm">Your progress lives in this browser and survives reloads. Browsers can still clear it, so keep a copy somewhere safe.</p>
    <div class="cr-card"><div class="cr-row">${icon('save', { size: 48 })}<div><b>Take a copy</b><p class="sm">Rounds, drills, settings, side games, your outfit and every round you have open, in one file.</p></div></div>
      <div class="row"><button type="button" class="btn sm" id="svDl">${glyph('download')} Download save file</button><button type="button" class="btn ghost sm" id="svCopy">${glyph('copy')} Copy as text</button></div>
      <details class="cr-more"><summary>See the text</summary><label class="sr" for="svOut">Save file</label><textarea id="svOut" class="cr-ta" rows="5" readonly>${esc(exportText(C.R || undefined))}</textarea></details></div>
    <div class="cr-card"><div class="cr-row">${icon('folder', { size: 48 })}<div><b>Load a copy</b><p class="sm">This replaces your rounds, drills and settings on this device, plus the side games, lessons and outfit in the file. Rounds you have open here stay, and any in the file join them.</p></div></div>
      <div class="row"><label class="btn ghost sm cr-file">${glyph('upload')} Choose file<input type="file" id="svFile" accept=".json,application/json,text/plain"></label></div>
      <label class="sr" for="svIn">Paste save file</label><textarea id="svIn" class="cr-ta" rows="3" placeholder="Or paste a save file here"></textarea>
      <div id="svMsg" class="sm" role="status"></div><div class="row"><button type="button" class="btn sm" id="svLoad" disabled>Check save file</button></div></div>`;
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
    msg.innerHTML = `Found: tier ${s.tier}, ${s.rounds} round${s.rounds === 1 ? '' : 's'}, ${s.drills} drill${s.drills === 1 ? '' : 's'}${s.exported ? `, saved ${esc(s.exported.slice(0, 10))}` : ''}.${s.side.length ? ` Also ${s.side.map(k => SIDE_LABELS[k]).join(', ')}.` : ''}${s.open.length ? ` Open rounds: ${esc(s.open.join(', '))}.` : ''}`;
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
    if (!armed) { armed = true; load.textContent = `Click again: replace your ${PRO.hist.length} round${PRO.hist.length === 1 ? '' : 's'}`; load.classList.add('danger'); return; }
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
// Once the closing card (endcard.js) is put away: at most one note, then a drill for the skill that held you back.
export function afterRound(C) {
  if (!hasProfile()) C.toast('Add your name in Career, Profile to join the team board');
  syncSoon();
  whenToastsDone(() => { if (!C.R && !C.sheet) offerDrill(C); });
}
export function offerDrill(C) {
  if (typeof document === 'undefined') return;
  const k = suggestDrill();
  const old = $('.cr-offer', C.root); if (old) old.closest('.rd-float')?.remove();
  const pill = document.createElement('div'); pill.className = 'rd rd-float';
  pill.innerHTML = offerCard({ ic: DRILL_ICON[k.id] || 'cards', cls: 'cr-offer', title: `Five-minute drill: ${esc(k.label)}`, text: "Try it while it's fresh.", yes: 'Start' });
  C.root.appendChild(pill);
  $('[data-a="go"]', pill).onclick = () => { pill.remove(); startDrill(C, k.id); };
  $('[data-a="x"]', pill).onclick = () => pill.remove();
  setTimeout(() => { if (pill.isConnected) pill.remove(); }, 15000);
}
export { isUnlocked };
