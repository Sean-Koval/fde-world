// Profile and Team tabs of the career sheet (round owner, DOM only). Profile: a chosen name and an original pixel
// character built from paper-doll parts, kept in this browser. Team: the shared board, read from the artifact's own
// database when the page runs on claude.ai (core/team.js).
import { esc } from '../core/text.js';
import { PRO } from '../core/progress.js';
import { titleOf } from '../core/career.js';
import { PROFILE, PARTS, ACCS, PART_LABELS, ACC_LABELS, DEFAULT_LOOK, cleanLook, cleanName, saveProfile, specOf, randomLook } from '../core/profile.js';
import { TEAM, connectTeam, myBoard, syncSoon } from '../core/team.js';
import { rankRows, nextGains, TIER_W, DRILL_MAX } from '../core/points.js';
import { DRILL_KINDS } from '../core/drills.js';
import { $, $$, sfx, icon, glyph, People, portraitURL } from './dom.js';
import { mountStage, frameOf } from './stage.js';
const DLABEL = Object.fromEntries(DRILL_KINDS.map(k => [k.id, k.label]));

const COLOURS = { // swatch colours for the pickers (approximate, the sprite uses the real ramps)
  black: '#1a1820', darkbrown: '#4a2c24', brown: '#87553a', auburn: '#a3442c', blonde: '#e0b660', grey: '#a9abb8', white: '#ecebf2', plum: '#7d4a86',
  teal: '#2e8a8a', navy: '#2b3a67', charcoal: '#3d3f4c', camel: '#c19a62', burgundy: '#7a2a3a', red: '#c0504d', coral: '#e0786a', orange: '#e8963a',
  mustard: '#d4a52e', forest: '#2f5a3a', green: '#4f9a55', sage: '#8fae86', mint: '#8fd6c0', sky: '#8fb8e8', royal: '#3f63c0', pink: '#e8a4b8',
  cream: '#efe4c8', denim: '#3f63a0', khaki: '#b8a77a', dark: '#26232c', sand: '#c9a878', copper: '#cd6a2f', salt: '#7c7a88', rose: '#c8708c', lilac: '#b3a3d3', rust: '#b45f39', olive: '#7d8048', slateblue: '#6573a3', tan: '#b98a58',
  // glasses
  tortoise: '#6b3a24', gold: '#c08030', blue: '#2c4d86', silver: '#767c94', clear: '#9da2b6',
};
const SKIN_SW = ['#f6d7c3', '#e9b994', '#d39a72', '#b07650', '#8a5638', '#5e3a26', '#e8c49a', '#875237'];
const cap = s => String(s).replace(/^./, c => c.toUpperCase());
const NAMES = { sidepart: 'side part', darkbrown: 'dark brown', buttondown: 'button-down', curlylong: 'long curls', afropuff: 'afro puffs', braidbun: 'braided bun', lowbun: 'low bun', highpony: 'high ponytail', halfup: 'half up', shag: 'shaggy', tee: 'T-shirt', mid: 'average', soft: 'soft', heavy: 'big', half: 'half frame' };
const partName = (k, v) => k === 'skin' ? `Tone ${v + 1}` : cap(k === 'frames' && v === 'dark' ? 'black' : NAMES[v] || v);

function baseSpec() { return People.mod ? People.mod.PLAYER_SPEC : null; }
export function lookPortrait(look, mood = 'neutral', name = 'FDE') {
  const b = baseSpec(); return portraitURL(b ? specOf(b, look) : null, mood, name, 'me');
}
// The clothes or the build on you, close up: the standing figure from the shoulders down (or all of it for a build).
function drawFit(cv, look, whole) {
  const m = People.mod; if (!m || !cv || !cv.getContext) return;
  try { const ctx = cv.getContext('2d'); ctx.clearRect(0, 0, cv.width, cv.height); ctx.imageSmoothingEnabled = false; ctx.drawImage(frameOf(m, specOf(m.PLAYER_SPEC, look), 'down', 'idle', 0), (cv.width - m.FRAME_W) / 2, whole ? cv.height - m.FRAME_H + 2 : -31); } catch (e) { /* a preview is a nicety */ }
}
// The pictures on the choices show your own look with that one thing changed. There are about sixty, so they are drawn a few
// at a time after the page is up, and the last ones stay in view until the new ones are ready.
const lastPic = {};
function fillPics(pane, look) {
  const jobs = $$('[data-pic]', pane).sort((x, y) => (y.closest('.on') ? 1 : 0) - (x.closest('.on') ? 1 : 0));
  const go = () => {
    const t = performance.now();
    while (jobs.length && performance.now() - t < 10) {
      const el = jobs.shift(), [k, o] = el.dataset.pic.split('|'); if (!el.isConnected) return;
      const l = { ...look, [k]: o, acc: look.acc.filter(x => x !== 'headscarf' && x !== 'turban').concat(k === 'frames' && !look.acc.includes('glasses') ? ['glasses'] : []) };
      if (el.tagName === 'CANVAS') drawFit(el, l, k === 'build'); else el.src = lastPic[el.dataset.pic] = lookPortrait(l, 'neutral', 'FDE');
    }
    if (jobs.length) setTimeout(go, 12);
  };
  go();
}

/* ---------------- profile ---------------- */
export function profileHTML(C) {
  const p = PROFILE.p;
  if (!C.draft) C.draft = { name: p ? p.name : '', look: cleanLook(p ? p.look : DEFAULT_LOOK), board: p ? p.board : true };
  const d = C.draft;
  // Every choice is on the page: a swatch for a colour, a small portrait for a style. One tap, no cycling.
  const row = k => {
    const v = d.look[k], colour = k === 'skin' || PARTS[k].every(o => COLOURS[o]);
    const opt = o => { const on = o === v; const face = colour ? `<i style="background:${k === 'skin' ? SKIN_SW[o] : COLOURS[o]}"></i>` : k === 'outfit' || k === 'build' ? `<canvas width="44" height="${k === 'build' ? 72 : 44}" data-pic="${k}|${o}" aria-hidden="true"></canvas>` : `<img alt="" data-pic="${k}|${o}"${lastPic[k + '|' + o] ? ` src="${lastPic[k + '|' + o]}"` : ''}>`;
      return `<button type="button" role="radio" aria-checked="${on}" tabindex="${on ? 0 : -1}" class="tm-op${colour ? '' : k === 'build' ? ' pic tall' : ' pic'}${on ? ' on' : ''}" data-pick="${k}" data-v="${o}" aria-label="${esc(partName(k, o))}" data-tip="${esc(partName(k, o))}">${face}</button>`; };
    return `<div class="tm-part"><div class="tm-pl">${esc(PART_LABELS[k])}<span>${esc(partName(k, v))}</span></div><div class="tm-ops" role="radiogroup" aria-label="${esc(PART_LABELS[k])}">${PARTS[k].map(opt).join('')}</div></div>`;
  };
  return `<p class="sm">${p ? 'Your FDE as the team sees them.' : 'Your FDE walks the city, sits in your rounds, and goes on the team board.'}</p>
    <div class="tm-maker">
      <div class="tm-prev"><div id="tmStage" class="ch-stage-host"></div><img id="tmPor" class="tm-por" alt="Your character's portrait" src="${lookPortrait(d.look, 'happy', d.name || 'FDE')}"><button type="button" class="btn ghost sm" id="tmRand">${glyph('dice')} Random</button></div>
      <div class="tm-form">
        <label class="tm-pl" for="tmName">Name</label>
        <input id="tmName" class="tm-in" maxlength="24" autocomplete="nickname" placeholder="What should the team call you?" value="${esc(d.name)}">
        ${Object.keys(PARTS).filter(k => k !== 'frames' || d.look.acc.includes('glasses')).map(row).join('')}
        <div class="tm-pl">Extras</div>
        <div class="row tm-accs">${ACCS.map(a => `<button type="button" class="btn ghost sm tm-acc${d.look.acc.includes(a) ? ' on' : ''}" aria-pressed="${d.look.acc.includes(a)}" data-acc="${a}">${esc(ACC_LABELS[a])}</button>`).join('')}</div>
        <label class="tm-chk"><input type="checkbox" id="tmBoard"${d.board ? ' checked' : ''}><span>Show me on the team board<small>Your name, character, title and points. Switching this off takes your row down.</small></span></label>
      </div>
    </div>
    <div class="tm-foot"><div id="tmMsg" class="sm" role="status"></div><button type="button" class="btn" id="tmSave">${p ? 'Save changes' : 'Create my FDE'}</button>${p ? '<button type="button" class="btn ghost" id="tmUndo">Undo changes</button>' : ''}</div>`;
}
export function bindProfile(C, pane, rerender) {
  const d = C.draft, msg = $('#tmMsg', pane), name = $('#tmName', pane);
  const b0 = baseSpec(), state = C.stage || (C.stage = { move: 'walk' });
  mountStage($('#tmStage', pane), { spec: b0 ? specOf(b0, d.look) : null, state });
  fillPics(pane, d.look);
  name.oninput = () => { d.name = name.value; };
  $$('[data-pick]', pane).forEach(b => b.onclick = () => {
    const k = b.dataset.pick, v = b.dataset.v; d.look = cleanLook({ ...d.look, [k]: k === 'skin' ? +v : v }); sfx('click'); rerender();
    const again = document.querySelector(`[data-pick="${k}"][data-v="${v}"]`); if (again) again.focus({ preventScroll: true });
  });
  $$('[data-acc]', pane).forEach(b => b.onclick = () => {
    const a = b.dataset.acc, on = d.look.acc.includes(a);
    d.look.acc = on ? d.look.acc.filter(x => x !== a) : d.look.acc.concat(a);
    if (a === 'beard' && !on) d.look.acc = d.look.acc.filter(x => x !== 'headscarf');
    if (a === 'headscarf' && !on) d.look.acc = d.look.acc.filter(x => x !== 'beard' && x !== 'turban');
    if (a === 'turban' && !on) d.look.acc = d.look.acc.filter(x => x !== 'headscarf');
    d.look = cleanLook(d.look); sfx('click'); rerender();
  });
  $('#tmRand', pane).onclick = () => { d.look = randomLook(); sfx('click'); rerender(); };
  $('#tmBoard', pane).onchange = e => { d.board = e.target.checked; };
  const und = $('#tmUndo', pane); if (und) und.onclick = () => { C.draft = null; rerender(); };
  $('#tmSave', pane).onclick = () => {
    d.name = name.value;
    if (!cleanName(d.name)) { msg.innerHTML = '<span class="cr-bad">Give your FDE a name.</span>'; name.focus(); return; }
    const first = !PROFILE.p;
    const r = saveProfile(d);
    if (!r.ok) { msg.innerHTML = `<span class="cr-bad">${esc(r.error)}</span>`; return; }
    C.draft = null; C.pcache = {}; sfx('success');
    C.toast(first ? `Welcome, ${r.profile.name}` : 'Profile saved');
    syncSoon();
    if (first && r.profile.board) C.career('team'); else rerender();
  };
}

/* ---------------- team board ---------------- */
function stateNote() {
  const s = TEAM.state;
  if (s === 'unavailable') return 'The team board works when the game is opened on claude.ai. Here, your profile and points stay on this device.';
  if (s === 'connecting' || s === 'off') return TEAM.slow ? 'Still reaching the team board. Check your connection; it will fill in when it can.' : 'Reaching the team board...';
  if (s === 'readonly') return "You can see the board but can't join it yet. Ask the game's owner to add you to the page in Share as an Editor, then reload.";
  if (s === 'error') return TEAM.err === 'revoked' ? 'This page lost access to the team board. Reload to try again.' : "The team board isn't answering right now. Reload to try again.";
  if (TEAM.err === 'quota_exceeded') return 'The team board is full for now, so your latest points could not be saved.';
  if (!TEAM.loaded) return TEAM.slow ? 'Still loading the team board...' : 'Loading the team board...';
  return '';
}
// With nobody else to compare with, the page is about your own points: where they came from and what would add the most.
function ownHTML(b) {
  const gains = gainsHTML(b), dr = DRILL_KINDS.filter(k => k.id in b.dr);
  return `<h2>Your points, ${b.total}</h2>
    ${b.best.length ? b.best.slice(0, 5).map(x => `<div class="tm-dl"><span>${esc(x.name || x.sid)} <small class="mute">tier ${x.tier}</small></span><span>${x.avg.toFixed(2)}, ${esc(x.verdict)}${x.af ? ', auto-fail' : ''}</span><b>${x.pts}</b></div>`).join('') + (b.best.length > 5 ? `<div class="tm-dl"><span>${b.best.length - 5} more</span><span></span><b>${b.best.slice(5).reduce((s, x) => s + x.pts, 0)}</b></div>` : '')
    : '<p class="sm mute">Your best round at each company adds points here, up to 80 at tier 2 and more higher up.</p>'}
    <div class="tm-dl"><span>Drills</span><span class="mute sm">${dr.map(k => `${esc(k.label)} ${b.dr[k.id]}`).join(', ')}, of ${DRILL_MAX} each</span><b>${b.drills}</b></div>
    ${gains ? `<h2>What would add the most</h2>${gains}` : ''}`;
}
// What adds the most from here: companies to do well at, a drill to get right.
function gainsHTML(b) {
  return nextGains(b).map(g => `<div class="tm-gain">${icon(g.kind === 'drill' ? 'cards' : 'door')}<span><b>${esc(g.label)}</b><small>${esc(g.why)}</small></span><b class="tm-plus">+${g.add}</b><button type="button" class="btn ghost sm" data-tmgo="${g.kind}:${esc(g.id)}" aria-label="${g.kind === 'drill' ? 'Start the drill' : 'Go to'} ${esc(g.label)}">${g.kind === 'drill' ? 'Start' : 'Go there'}</button></div>`).join('');
}
export function teamHTML(C) {
  const mode = C.tmMode || 'all', p = PROFILE.p, b = myBoard();
  const rows = rankRows(TEAM.rows.filter(r => r.id !== TEAM.me || (p && p.board)), mode);
  const note = stateNote();
  const meLine = p ? `<div class="cr-card tm-me"><img class="tm-por sm" alt="" src="${lookPortrait(p.look, 'happy', p.name)}"><div class="tm-mi"><b>${esc(p.name)}</b><span class="mute sm">${esc(titleOf(PRO.tier))}. ${b.total} points, ${b.week} this week.</span>
      <span class="mute sm">${p.board ? (TEAM.state === 'on' ? 'On the team board' : 'Points kept on this device') : 'Hidden from the board'}</span></div><button class="btn ghost sm" data-crgo="profile">Edit</button></div>`
    : `<div class="cr-card sug cr-row">${icon('team_board', { size: 48 })}<div><b>Join the board</b><p class="sm">Make your FDE first: pick a name and build a character.</p></div><button type="button" class="btn sm" data-crgo="profile">Make my FDE</button></div>`;
  const list = rows.length ? rows.map(r => {
    const mine = r.id === TEAM.me, open = C.tmOpen === r.id;
    const acct = TEAM.names[r.id] && TEAM.names[r.id] !== r.name ? `<small class="tm-acct">${esc(TEAM.names[r.id])}</small>` : '';
    return `<button class="tm-row${mine ? ' me' : ''}" data-tmrow="${esc(r.id)}" aria-expanded="${open}">
        <span class="tm-rk${r.rank <= 3 ? ' r' + r.rank : ''}">${r.rank}</span><img class="tm-por sm" alt="" src="${lookPortrait(r.look, 'neutral', r.name)}">
        <span class="tm-nm"><b>${esc(r.name)}${mine ? ' (you)' : ''}</b>${acct}<small>${esc(r.title || titleOf(r.tier))}, ${r.n.companies} compan${r.n.companies === 1 ? 'y' : 'ies'}${r.q ? ', average ' + r.q.toFixed(2) : ''}</small></span>
        <span class="tm-pts"><b>${r.pts}</b><small>pts</small></span></button>
      ${open ? `<div class="tm-det">${r.best.length ? r.best.map(x => `<div class="tm-dl"><span>${esc(x.name || x.sid)} <small class="mute">tier ${x.tier}</small></span><span>${x.avg.toFixed(2)}, ${esc(x.verdict)}${x.af ? ', auto-fail' : ''}</span><b>${x.pts}</b></div>`).join('') : '<div class="mute sm">No rounds yet.</div>'}
        <div class="tm-dl"><span>Drills</span><span class="mute sm">${Object.entries(r.dr).map(([k, v]) => `${esc(DLABEL[k] || k)} ${v}`).join(', ')}</span><b>${r.drills}</b></div></div>` : ''}`;
  }).join('') : (TEAM.state === 'on' && TEAM.loaded ? `<div class="ui-empty">${icon('team_board', { size: 48 })}<b>${mode === 'week' ? 'No one has scored this week yet' : 'No one is on the board yet'}</b><p>Finish a round to put up the first score.</p></div>` : '');
  const alone = rows.filter(r => r.id !== TEAM.me).length === 0, me = rows.find(r => r.id === TEAM.me), up = me && rows.filter(r => r.rank < me.rank).pop();
  // where you stand among them, and the shortest way up; the points are the board's own
  const gap = up && up.pts - me.pts, climb = !alone && p && p.board && me && mode === 'all' ? `<h2>${up ? (gap ? `${gap} point${gap === 1 ? '' : 's'} behind ${esc(up.name)}` : `Level with ${esc(up.name)} on points`) : 'Top of the board'}</h2>${gainsHTML(b)}` : '';
  return `${meLine}
    ${note ? `<p class="sm tm-note" role="status">${esc(note)}</p>` : ''}
    ${rows.length || TEAM.state === 'on' ? `<div class="tabs tm-mode" role="tablist"><button role="tab" class="${mode === 'all' ? 'on' : ''}" aria-selected="${mode === 'all'}" data-tmmode="all">All time</button><button role="tab" class="${mode === 'week' ? 'on' : ''}" aria-selected="${mode === 'week'}" data-tmmode="week">This week</button></div>
    <div class="tm-list">${list}</div>` : ''}
    ${alone ? ownHTML(b) : climb}
    <details class="tm-how"><summary>How points work</summary>
      <ul class="sm">
        <li>Quality, not volume: each company counts once, at your best round there. A worse replay never lowers it.</li>
        <li>Round points = 100 × q² × tier weight, where q is your debrief average from 1 to 4 scaled to 0–1. A 4.0 at tier 3 is 100, a 3.5 is 69, a 3.25 (Hire) is 56, a 2.75 is 34.</li>
        <li>Tier weights: ${TIER_W.slice(1).map((w, i) => `T${i + 1} ×${w}`).join(', ')}. A round with an auto-fail scores half.</li>
        <li>Drills: each of the four kinds gives up to ${DRILL_MAX} points from the average of your last three tries, so more drills only help if you get them right.</li>
        <li>Rounds and drills loaded from a save file don't score. Ties go to the higher average, then whoever got there first.</li>
        <li>This week counts only rounds and drills from Monday on.</li>
      </ul></details>`;
}
export function bindTeam(C, pane, rerender) {
  $$('[data-tmmode]', pane).forEach(b => b.onclick = () => { C.tmMode = b.dataset.tmmode; sfx('click'); rerender(); });
  $$('[data-tmrow]', pane).forEach(b => b.onclick = () => { C.tmOpen = C.tmOpen === b.dataset.tmrow ? null : b.dataset.tmrow; sfx('click'); rerender(); });
  $$('[data-crgo]', pane).forEach(b => b.onclick = () => { sfx('click'); C.career(b.dataset.crgo); });
  $$('[data-tmgo]', pane).forEach(b => b.onclick = () => { const [kind, id] = b.dataset.tmgo.split(':'); if (kind === 'drill') { C.drillNow(id); return; } C.closeSheet(true); if (!(C.R && C.R.sid === id)) C.enter(id); });
  if (TEAM.state === 'off') setTimeout(() => connectTeam(), 0); // after the sheet starts listening for board changes
}
