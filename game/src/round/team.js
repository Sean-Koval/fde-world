// Profile and Team tabs of the career sheet (round owner, DOM only). Profile: a chosen name and an original pixel
// character built from paper-doll parts, kept in this browser. Team: the shared board, read from the artifact's own
// database when the page runs on claude.ai (core/team.js).
import { esc } from '../core/text.js';
import { PRO } from '../core/progress.js';
import { titleOf } from '../core/career.js';
import { PROFILE, PARTS, ACCS, PART_LABELS, ACC_LABELS, DEFAULT_LOOK, cleanLook, cleanName, saveProfile, specOf, randomLook } from '../core/profile.js';
import { TEAM, connectTeam, myBoard, syncSoon } from '../core/team.js';
import { rankRows, TIER_W, DRILL_MAX } from '../core/points.js';
import { DRILL_KINDS } from '../core/drills.js';
import { $, $$, sfx, People, portraitURL } from './dom.js';
const DLABEL = Object.fromEntries(DRILL_KINDS.map(k => [k.id, k.label]));

const COLOURS = { // swatch colours for the pickers (approximate, the sprite uses the real ramps)
  black: '#1a1820', darkbrown: '#4a2c24', brown: '#87553a', auburn: '#a3442c', blonde: '#e0b660', grey: '#a9abb8', white: '#ecebf2', plum: '#7d4a86',
  teal: '#2e8a8a', navy: '#2b3a67', charcoal: '#3d3f4c', camel: '#c19a62', burgundy: '#7a2a3a', red: '#c0504d', coral: '#e0786a', orange: '#e8963a',
  mustard: '#d4a52e', forest: '#2f5a3a', green: '#4f9a55', sage: '#8fae86', mint: '#8fd6c0', sky: '#8fb8e8', royal: '#3f63c0', pink: '#e8a4b8',
  cream: '#efe4c8', denim: '#3f63a0', khaki: '#b8a77a', dark: '#26232c',
};
const SKIN_SW = ['#f6d7c3', '#e9b994', '#d39a72', '#b07650', '#8a5638', '#5e3a26'];
const cap = s => String(s).replace(/^./, c => c.toUpperCase());
const partName = (k, v) => k === 'skin' ? `Tone ${v + 1}` : cap(v === 'sidepart' ? 'side part' : v === 'darkbrown' ? 'dark brown' : v === 'buttondown' ? 'button-down' : v);

function baseSpec() { return People.mod ? People.mod.PLAYER_SPEC : null; }
export function lookPortrait(look, mood = 'neutral', name = 'FDE') {
  const b = baseSpec(); return portraitURL(b ? specOf(b, look) : null, mood, name, 'me');
}
// Draws the standing sprite, scaled with crisp pixels, into a canvas.
function drawSprite(cv, look) {
  const m = People.mod; if (!m || !cv || !cv.getContext) return;
  try {
    const sheet = m.spritesheetFor(specOf(m.PLAYER_SPEC, look)), ctx = cv.getContext('2d');
    const i = m.frameIndex('down', 'idle0'), fw = m.FRAME_W, fh = m.FRAME_H, cols = m.COLS.length;
    ctx.clearRect(0, 0, cv.width, cv.height); ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sheet, (i % cols) * fw, Math.floor(i / cols) * fh, fw, fh, 0, 0, cv.width, cv.height);
  } catch (e) { /* preview is a nicety */ }
}

/* ---------------- profile ---------------- */
export function profileHTML(C) {
  const p = PROFILE.p;
  if (!C.draft) C.draft = { name: p ? p.name : '', look: cleanLook(p ? p.look : DEFAULT_LOOK), board: p ? p.board : true };
  const d = C.draft;
  const row = k => {
    const opts = PARTS[k], v = d.look[k];
    const sw = k === 'skin' ? SKIN_SW[v] : COLOURS[v];
    return `<div class="tm-part"><span class="tm-pl">${esc(PART_LABELS[k])}</span>
      <button class="btn ghost sm tm-arr" data-prev="${k}" aria-label="Previous ${esc(PART_LABELS[k])}">‹</button>
      <span class="tm-pv" aria-live="polite">${sw ? `<i class="tm-sw" style="background:${sw}"></i>` : ''}${esc(partName(k, v))}</span>
      <button class="btn ghost sm tm-arr" data-next="${k}" aria-label="Next ${esc(PART_LABELS[k])}">›</button></div>`;
  };
  return `<p class="sm">${p ? 'Your FDE as the team sees them.' : 'Make your FDE: a name and a look. It walks the city, shows in your rounds, and goes on the team board.'}</p>
    <div class="tm-maker">
      <div class="tm-prev"><canvas id="tmSprite" width="64" height="128" aria-hidden="true"></canvas><img id="tmPor" class="tm-por" alt="Your character's portrait" src="${lookPortrait(d.look, 'happy', d.name || 'FDE')}"></div>
      <div class="tm-form">
        <label class="tm-pl" for="tmName">Name</label>
        <input id="tmName" class="tm-in" maxlength="24" autocomplete="nickname" placeholder="What should the team call you?" value="${esc(d.name)}">
        ${Object.keys(PARTS).map(row).join('')}
        <div class="tm-pl" style="margin-top:6px">Extras</div>
        <div class="row tm-accs">${ACCS.map(a => `<button class="btn ghost sm tm-acc${d.look.acc.includes(a) ? ' on' : ''}" aria-pressed="${d.look.acc.includes(a)}" data-acc="${a}">${esc(ACC_LABELS[a])}</button>`).join('')}</div>
        <div class="row" style="margin-top:6px"><button class="btn ghost sm" id="tmRand">Random look</button></div>
      </div>
    </div>
    <label class="tm-chk"><input type="checkbox" id="tmBoard"${d.board ? ' checked' : ''}> Show me on the team board</label>
    <p class="mute sm" style="margin:2px 0 8px">The board shows your name, character, title and points. Switching this off takes your row down.</p>
    <div id="tmMsg" class="sm" role="status"></div>
    <div class="row"><button class="btn" id="tmSave">${p ? 'Save changes' : 'Create my FDE'}</button>${p ? '<button class="btn ghost sm" id="tmUndo">Undo changes</button>' : ''}</div>`;
}
export function bindProfile(C, pane, rerender) {
  const d = C.draft, msg = $('#tmMsg', pane), name = $('#tmName', pane);
  const refresh = () => { const por = $('#tmPor', pane); if (por) por.src = lookPortrait(d.look, 'happy', d.name || 'FDE'); drawSprite($('#tmSprite', pane), d.look); };
  drawSprite($('#tmSprite', pane), d.look);
  name.oninput = () => { d.name = name.value; };
  const step = (k, dir) => { const o = PARTS[k], i = o.indexOf(d.look[k]); d.look[k] = o[(i + dir + o.length) % o.length]; d.look = cleanLook(d.look); sfx('click'); rerender(); };
  $$('[data-prev]', pane).forEach(b => b.onclick = () => step(b.dataset.prev, -1));
  $$('[data-next]', pane).forEach(b => b.onclick = () => step(b.dataset.next, 1));
  $$('[data-acc]', pane).forEach(b => b.onclick = () => {
    const a = b.dataset.acc, on = d.look.acc.includes(a);
    d.look.acc = on ? d.look.acc.filter(x => x !== a) : d.look.acc.concat(a);
    if (a === 'beard' && !on) d.look.acc = d.look.acc.filter(x => x !== 'headscarf');
    if (a === 'headscarf' && !on) d.look.acc = d.look.acc.filter(x => x !== 'beard');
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
  refresh();
}

/* ---------------- team board ---------------- */
function stateNote() {
  const s = TEAM.state;
  if (s === 'unavailable') return 'The team board works when the game is opened on claude.ai. Here, your profile and points stay on this device.';
  if (s === 'connecting' || s === 'off') return TEAM.slow ? 'Still reaching the team board. Check your connection; it will fill in when it can.' : 'Reaching the team board…';
  if (s === 'readonly') return "You can see the board but can't join it yet. Ask the game's owner to add you to the page in Share as an Editor, then reload.";
  if (s === 'error') return TEAM.err === 'revoked' ? 'This page lost access to the team board. Reload to try again.' : "The team board isn't answering right now. Reload to try again.";
  if (TEAM.err === 'quota_exceeded') return 'The team board is full for now, so your latest points could not be saved.';
  if (!TEAM.loaded) return TEAM.slow ? 'Still loading the team board…' : 'Loading the team board…';
  return '';
}
export function teamHTML(C) {
  const mode = C.tmMode || 'all', p = PROFILE.p, b = myBoard();
  const rows = rankRows(TEAM.rows.filter(r => r.id !== TEAM.me || (p && p.board)), mode);
  const note = stateNote();
  const meLine = p ? `<div class="cr-card tm-me"><img class="tm-por sm" alt="" src="${lookPortrait(p.look, 'happy', p.name)}"><div class="tm-mi"><b>${esc(p.name)}</b><span class="mute sm">${esc(titleOf(PRO.tier))} · ${b.total} points · ${b.week} this week</span>
      <span class="mute sm">${p.board ? (TEAM.state === 'on' ? 'On the team board' : 'Points kept on this device') : 'Hidden from the board'}</span></div><button class="btn ghost sm" data-crgo="profile">Edit</button></div>`
    : `<div class="cr-card sug"><div class="cr-tag">Join the board</div><p class="sm" style="margin:4px 0 8px">Make your FDE first: pick a name and build a character.</p><button class="btn sm" data-crgo="profile">Make my FDE</button></div>`;
  const list = rows.length ? rows.map(r => {
    const mine = r.id === TEAM.me, open = C.tmOpen === r.id;
    const acct = TEAM.names[r.id] && TEAM.names[r.id] !== r.name ? `<small class="tm-acct">${esc(TEAM.names[r.id])}</small>` : '';
    return `<button class="tm-row${mine ? ' me' : ''}" data-tmrow="${esc(r.id)}" aria-expanded="${open}">
        <span class="tm-rk">${r.rank}</span><img class="tm-por sm" alt="" src="${lookPortrait(r.look, 'neutral', r.name)}">
        <span class="tm-nm"><b>${esc(r.name)}${mine ? ' (you)' : ''}</b>${acct}<small>${esc(r.title || titleOf(r.tier))} · ${r.n.companies} compan${r.n.companies === 1 ? 'y' : 'ies'} · avg ${r.q ? r.q.toFixed(2) : '—'}</small></span>
        <span class="tm-pts"><b>${r.pts}</b><small>pts</small></span></button>
      ${open ? `<div class="tm-det">${r.best.length ? r.best.map(x => `<div class="tm-dl"><span>${esc(x.name || x.sid)} <small class="mute">T${x.tier}</small></span><span>${x.avg.toFixed(2)} · ${esc(x.verdict)}${x.af ? ' · auto-fail' : ''}</span><b>${x.pts}</b></div>`).join('') : '<div class="mute sm">No rounds yet.</div>'}
        <div class="tm-dl"><span>Drills</span><span class="mute sm">${Object.entries(r.dr).map(([k, v]) => `${esc(DLABEL[k] || k)} ${v}`).join(' · ')}</span><b>${r.drills}</b></div></div>` : ''}`;
  }).join('') : `<p class="mute sm">${TEAM.state === 'on' && TEAM.loaded ? (mode === 'week' ? 'No one has scored this week yet.' : 'No one is on the board yet. Finish a round to put up the first score.') : ''}</p>`;
  return `${meLine}
    ${note ? `<p class="sm tm-note" role="status">${esc(note)}</p>` : ''}
    <div class="tabs tm-mode" role="tablist"><button role="tab" class="${mode === 'all' ? 'on' : ''}" aria-selected="${mode === 'all'}" data-tmmode="all">All time</button><button role="tab" class="${mode === 'week' ? 'on' : ''}" aria-selected="${mode === 'week'}" data-tmmode="week">This week</button></div>
    <div class="tm-list">${list}</div>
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
  if (TEAM.state === 'off') setTimeout(() => connectTeam(), 0); // after the sheet starts listening for board changes
}
