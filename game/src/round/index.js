// Round UI controller (round owner). DOM only, no Phaser. initRound({root}) is called once by main.js.
// Listens: world:enter, hud:notes, hud:menu, hud:career, hud:reset, hud:sound. Emits: round:open, round:phase, round:speaker, round:closed,
// fx, sfx, settings. Saves the round in progress to fdeg2.round and resumes it.
import { uiK, rectOf } from '../ui/scale.js';
import './round.css';
import { scrGoLive } from './golive.js';
import { goLiveOn } from '../core/golive.js';
import { bus } from '../bus.js';
import { esc, firstName } from '../core/text.js';
import { store, readDraft, clearDraft, saveDraft, parked, parkDraft, takeUp, takeMended, unpark, endRound, openRounds, PARK_MAX } from '../core/storage.js';
import { SET, saveSettings, setSetting, onSettings, calmMotion } from '../core/settings.js';
import { AI, connectAI, onAI, useAI } from '../core/ai.js';
import { getScenario } from '../core/scenarios.js';
import { PRO, TIERS, isUnlocked, recordRound, resetProgress, _notify } from '../core/progress.js';
import { PH, PHMIN, newRound, upgradeRound, curveOn, curve2On, person } from '../core/round-state.js';
import { winBar, holdFocus, twoTap, glyph, icon as uiIcon } from '../ui/ui.js';
import { $, $$, sfx, fx, loadUIArt, loadPeople, specFor, portraitURL, toast, dropToasts, fmtClock, icon, offerCard } from './dom.js';
import { noteRound } from '../core/medals.js';
import { startFaces } from './faces.js';
import { onWardrobe } from '../core/cosmetics.js';
import * as S from './screens.js';
import { pageList, progressHTML, notebookHTML, menuHTML, menuTitle, bindMenu } from './pages.js';
import { offerDrill, openCareer, afterRound } from './career.js';
import { openLearn, startGuided, offerGuide, offerNext } from './learn.js';
import { mountGuide } from './coach.js';
import { stepsFor, stepName, stepAt, workSoFar } from '../core/joins.js';
import { openTower } from './tower.js';
import { openWorldMap } from './worldmap.js';
import { openYard } from './yard.js';
import { openDocks } from './docks.js';
import { openWorks } from './works.js';
import { openVisit } from './visit.js';
import { stage, spotOf, useFloor, onNear, stepAway, stepOut, roam, canRoam, walking, docName } from './floor.js';
import { endDiscovery } from './discovery.js';
import { setGuide } from '../core/lessons.js';
import { earnedIds, titleOf, loadDrills } from '../core/career.js';
import { onProfile, PROFILE, DEFAULT_LOOK } from '../core/profile.js';
import { endCard } from './endcard.js';
import { keepDebrief, saveDebrief, debriefOf } from '../core/debriefs.js';
import { connectTeam } from '../core/team.js';
import { boardOn, boardName, hosted, srvStart, openScenario, uploadPractice } from '../core/board.js';
import { takeSyncNote } from '../core/sync.js';
import index from '../data/index.json';
import { whenIdle } from '../world/parts.js';

// Card screens: on phones the office band shrinks to a strip so the form gets the space.
const CARDS = ['framing', 'plan', 'design', 'evals', 'review', 'exec'];
// How each screen is staged (body.rd-talk / rd-doc / rd-full). Talking happens in the room: the office is the stage and
// the conversation sits in a dialogue tray under it. Writing is a document in the middle of the screen over the dimmed
// room. Results are a wide, full-screen moment. Letters stay centered pop-ups; the notebook is a side panel (reference).
// Screens with a drawing board on them take the whole width.
const WIDE = ['framing', 'plan', 'design', 'evals', 'review'];
const MODES = { discovery: 'talk', brief: 'doc', framing: 'doc', plan: 'doc', design: 'doc', evals: 'doc', review: 'doc', exec: 'doc',
  golive: 'full', selfgrade: 'full', judging: 'full', debrief: 'full' };
// On wide screens the notebook docks beside a document instead of covering it, so you can read findings while you write.
const dockedNotebook = () => C && C.sheet === 'notebook' && typeof document !== 'undefined' && document.body.classList.contains('rd-doc') && (() => { try { return matchMedia('(min-aspect-ratio: 5/4) and (min-width: 1180px)').matches; } catch (e) { return false; } })();
const touchUI = () => { try { return matchMedia('(pointer: coarse)').matches; } catch (e) { return false; } };
const SCREENS = { brief: S.scrBrief, discovery: S.scrDiscovery, framing: S.scrFraming, plan: S.scrPlan, design: S.scrDesign, evals: S.scrEvals,
  review: S.scrReview, exec: S.scrExec, golive: scrGoLive, selfgrade: S.scrSelf, judging: S.scrJudging, debrief: S.scrDebrief };

// The icon each window carries in its bar.
const SHEET_ICON = { menu: 'gear', career: 'brief', notebook: 'notes', learn: 'cap', worldmap: 'world', works: 'scroll', yard: 'plug', docks: 'cards', tower: 'trophy', visit: 'chat' };

let C = null;

export async function initRound({ root } = {}) {
  if (!root) root = document.getElementById('round');
  if (C) return C;
  C = makeController(root);
  await Promise.all([loadPeople(), loadUIArt(root)]).catch(() => {});
  startFaces();
  // UI art is set on root as CSS vars; also mark the shell when it exists.
  bus.on('world:enter', p => C.onEnter(p && p.scenarioId));
  // Track whether an office is open, so the round UI can never leave you inside one with nothing to press.
  bus.on('round:open', p => { C.closeSent = false; C.lastSid = p && p.scenarioId; });
  bus.on('round:closed', () => { C.closeSent = true; });
  bus.on('round:rescue', () => C.rescue());
  bus.on('floor:use', u => useFloor(C, u));
  bus.on('floor:near', n => onNear(C, n));
  bus.on('hud:notes', () => C.notebook());
  bus.on('hud:menu', p => { C.fromMenu(p && p.back); C.menu(); });
  bus.on('hud:career', p => { C.fromMenu(p && p.back); if (p && p.medal) { C.wdTab = 'medals'; C.wdMedal = p.medal; } if (p && p.show) C.wdTab = p.show; C.career((p && p.tab) || 'overview'); });
  bus.on('hud:resumeround', () => C.resume());
  bus.on('hud:reset', () => C.resetAll());
  bus.on('hud:learn', p => { C.fromMenu(p && p.back); C.learn(p && p.lesson); });
  bus.on('hud:tower', (p) => C.tower(p));
  bus.on('hud:worldmap', p => { C.fromMenu(p && p.back); C.worldMap(); });
  bus.on('hud:yard', p => C.yardSheet(p));
  bus.on('hud:docks', p => C.docksSheet(p));
  bus.on('hud:works', p => openWorks(C, p || {}));
  bus.on('hud:visit', p => openVisit(C, p || {}));
  bus.on('hud:setting', p => { if (p && p.k === 'hints' && ['easy', 'hard'].includes(p.v)) C.setSetting('hints', p.v); });
  bus.on('hud:sound', p => { if (p && typeof p.on === 'boolean' && p.on !== SET.sound) { SET.sound = p.on; saveSettings(); } });
  onSettings(() => { bus.emit('settings', { ...SET }); C.applyLook(); });
  onAI(() => { C.updateTop(); if (C.R && C.R.scr === 'brief') C.render(); if (C.sheet === 'menu') C.menu(); });
  C.applyLook();
  document.addEventListener('keydown', e => C.onKey(e));
  // Typing tracker: letters that interrupt wait for a pause, and on touch screens the dock steps aside while you type.
  root.addEventListener('input', () => { C.lastInput = Date.now(); }, true);
  root.addEventListener('keydown', () => { C.lastInput = Date.now(); }, true);
  root.addEventListener('focusin', e => C.onFieldFocus(e.target));
  root.addEventListener('focusout', () => setTimeout(() => C.onFieldFocus(document.activeElement), 350));
  if (window.visualViewport) window.visualViewport.addEventListener('resize', () => { const f = C.typingField(); if (f) C.keepVisible(f); });
  document.addEventListener('visibilitychange', () => { C.lastTick = Date.now(); if (document.hidden && C.R) C.save(true); }, true);
  window.addEventListener('pagehide', () => { if (C.R) C.save(true); }, true);
  setInterval(() => C.tick(), 1000);
  bus.emit('settings', { ...SET });
  C.applyLook();
  C.render();
  { const m = takeMended(), bad = m.filter(x => !x.ok); if (m.length) setTimeout(() => C.toast(bad.length ? 'Part of your save was damaged. What could be read is loaded, and the rest is set aside.' : 'Part of your save was damaged, so the last good copy was loaded.'), 1600); }
  C.offerResume();
  offerGuide(C);
  connectAI(window).catch(() => {});
  { const t = takeSyncNote(); if (t) setTimeout(() => C.toast(t), 1200); } // a save loaded or merged from the team server
  // Team board: connect now if this player has made their FDE (else when they open the Team tab or save a profile).
  if (PROFILE.p) connectTeam(window).catch(() => {});
  onWardrobe(() => { C.pcache = {}; });
  onProfile(p => { C.pcache = {}; bus.emit('profile', { look: p ? p.look : null }); if (p) connectTeam(window).catch(() => {}); });
  if (typeof window !== 'undefined') { window.__round = C; window.__shots = { offerDrill, endCard }; } // for tests and pictures
  return C;
}

// Where an open round stands, for the card that offers it back.
const whereAt = x => { const at = stepAt(x.scr, goLiveOn(getScenario(x.sid) || {})); return `${at.name}, step ${at.n} of ${at.of}.${at.last ? ` Last done: ${at.last}.` : ''}`; };

function makeController(root) {
  const C = {
    root, sc: null, R: null, locked: null, shell: null, main: null, dockEl: null, sheet: null, busy: false,
    typeNext: null, typeProbes: false, typeExec: false, newNotes: 0, judging: false, revealPending: false,
    lastTick: Date.now(), lastScr: null, saveT: 0, pcache: {}, ints: [], intT: 0, lastInput: 0,

    /* ---------- state ---------- */
    savedRound() {
      if (C.recovery) return C.recovery;
      const R = readDraft(); if (!R || !R.sid) return null;
      // A round from the team server keeps its own copy of what it was given (the page itself holds only the listing).
      const kept = store.get('roundsc', null), base = getScenario(R.sid);
      const sc = kept && kept.id === R.sid && (R.srv || (base && base.pack === 'listing')) ? kept : base; if (!sc || sc.pack === 'listing') return null;
      return { R: upgradeRound(R, sc), sc };
    },
    // The round in hand is over (finished or given up). The latest one put aside, if any, comes back into its place.
    dropSaved() { clearTimeout(C.saveT); const was = openRounds()[0]; clearDraft(); if (was && was.now) { unpark(was.id); endRound(was.id); } C.recovery = null; C.saveError = null; const next = parked()[0]; if (next) takeUp(next.id); _notify(); },
    // Every engagement under way: { id, sid, company, scr, step, at, now }, the one in hand first.
    engagements() { return openRounds().map(x => { const sc = getScenario(x.round.sid) || x.sc; return sc && { id: x.id, sid: x.round.sid, company: sc.company, scr: x.round.scr, step: stepName(x.round.scr), at: x.round.savedAt || x.round.started, guided: !!x.round.guided, now: !!x.now }; }).filter(Boolean); },
    // Go back into one of them.
    pickUp(id) {
      if (C.R) { if (!C.save(true)) { C.saveProblem(() => C.pickUp(id)); return; } C.sc = null; C.R = null; }
      const cur = openRounds()[0];
      if (!(cur && cur.now && cur.id === id) && !takeUp(id)) { C.toast('That round could not be opened. Storage may be full.'); return; }
      _notify(); C.resume();
    },
    // Give one up for good.
    dropRound(id) { const cur = openRounds()[0]; if (cur && cur.now && cur.id === id) C.dropSaved(); else { unpark(id); endRound(id); _notify(); } },
    save(now, replace = false) {
      const R = C.R; if (!R) return false;
      if (R.shut) return saveDebrief(C.sc, R); // a closed round, open again to read: it has its own place
      clearTimeout(C.saveT); const at = spotOf(C); if (at) R.at = at;
      const write = () => {
        if (C.R !== R) return false;
        const result = saveDraft(R, C.sc, replace);
        const error = result === 'ok' ? null : result;
        if (C.saveError !== error) { C.saveError = error; C.updateTop(); }
        if (!error) { C.recovery = null; C.savedAt = Date.now(); C.markSaved(); }
        return !error;
      };
      if (now) return write();
      C.markSaved(true); C.saveT = setTimeout(write, 250);
    },
    // The tick by the clock: faint while something is being written, solid once it is on this device.
    markSaved(busy) { const e = C.shell && $('#svd', C.shell); if (!e) return; e.classList.toggle('busy', !!busy); if (!busy && C.R && C.savedScr !== C.R.scr) { C.savedScr = C.R.scr; e.classList.remove('say'); void e.offsetWidth; e.classList.add('say'); } },
    saveProblem(then, reason = C.saveError) {
      const conflict = reason === 'conflict';
      C.ask({ title: conflict ? 'Two versions of this round' : 'Not saved yet', ic: 'save',
        body: `<p>${conflict ? 'Another tab changed or removed the saved round. Choose which version to keep. Export this one first if you need both.' : 'Browser storage is unavailable or full. Keep this page open until you can save or export your draft.'}</p>`,
        foot: `<button type="button" class="ui-btn go" id="draftRetry">${conflict ? 'Keep this version' : 'Try saving again'}</button>
        ${conflict && readDraft() ? '<button type="button" class="ui-btn" id="draftLoad">Load saved version</button>' : ''}
        <button type="button" class="ui-btn" id="draftExport">Export</button><button type="button" class="ui-btn flat" id="draftStay">Stay</button>` }, ov => {
        $('#draftStay', ov).onclick = () => C.closeOverlay();
        $('#draftExport', ov).onclick = () => C.career('save');
        const load = $('#draftLoad', ov);
        if (load) load.onclick = () => {
          C.closeOverlay(); clearTimeout(C.saveT);
          C.recovery = null; C.saveError = null; C.resume();
        };
        $('#draftRetry', ov).onclick = () => {
          if (!C.save(true, conflict)) { C.saveProblem(then); return; }
          C.closeOverlay(); then?.();
        };
        $('#draftRetry', ov).focus();
      }, true);
    },
    saveSettings() { saveSettings(); },
    setSetting(k, v) {
      setSetting(k, v);
      if (k === 'practiceAll') _notify();
      if (k === 'mode' && C.R) C.R.mode = v === 'claude' && useAI(SET) ? 'claude' : 'scripted';
      C.updateTop(); if (C.R && ['testing', 'mode', 'hints'].includes(k)) C.render();
      if (k === 'look') C.render();
    },
    applyLook() {
      document.body.classList.toggle('look-calm', SET.look === 'calm');
      document.body.classList.toggle('ui-still', calmMotion());
      if (C.shell) { C.shell.classList.toggle('calm-motion', calmMotion() || SET.look === 'calm'); C.shell.classList.toggle('calm', SET.look === 'calm'); }
    },

    /* ---------- rounds ---------- */
    onEnter(sid) {
      if (C.closeEndCard) C.closeEndCard();
      const sc = getScenario(sid); if (!sc) return;
      if (C.R && C.R.sid === sid) { C.open(); return; }
      const saved = C.savedRound();
      if (saved && saved.R.sid === sid) { C.resume(); return; }
      const aside = parked().find(x => x.round.sid === sid && !x.round.guided) || parked().find(x => x.round.sid === sid);
      if (aside) { C.pickUp(aside.id); return; }
      if (!isUnlocked(sc)) { C.openLocked(sc); return; }
      if (openRounds().length >= PARK_MAX) { C.askSwitch(saved, sc); return; }
      C.startRound(sid);
    },
    startRound(sid, practice, guided) {
      const sc0 = getScenario(sid); if (!sc0) return;
      // Server round: on the hosted page always (Practice = self-reported); with local play and a team server, when Ranked.
      const server = boardOn() && !guided && (hosted() || SET.ranked !== false);
      if (server || sc0.pack === 'listing') { C.openRemote(sc0, !!practice, !!guided, server); return; }
      C.beginRound(sc0, practice, guided, null);
    },
    beginRound(sc, practice, guided, srv) {
      const had = readDraft(), was = had && getScenario(had.sid);
      if (!parkDraft()) { C.toast("Storage is full, so a new round can't be saved. Finish or drop one first."); if (!C.R) { C.sc = null; C.render(); } return; }
      if (was && was.id !== sc.id) setTimeout(() => { if (C.R && C.sc && C.sc.id === sc.id) C.toast(`${was.company} is on hold, just as you left it.`); }, 900);
      C.sc = sc; C.locked = null; C.switching = null;
      C.R = newRound(sc, { mode: useAI(SET) ? 'claude' : 'scripted', practice: !!practice || !!guided || sc.tier > PRO.tier });
      if (guided) C.R.guided = true;
      if (srv) { C.R.srv = srv; if (typeof srv.budget === 'number') C.R.budget = C.R.max = srv.budget; }
      C.newNotes = 0; C.typeNext = null; C.judging = false; C.backAt = null; C.part = null;
      PRO.seen = true;
      C.save(true); _notify(); sfx('door');
      C.open();
    },
    // A round that needs the team server: a server round (it keeps the fact sheet), or, on a page built without
    // answers, the whole scenario for playing it here.
    openRemote(sc0, practice, guided, server) {
      if (C.opening) return; C.opening = sc0.id;
      C.toast(`Opening ${sc0.company}...`);
      const done = () => { C.opening = null; };
      if (server) {
        const asPractice = hosted() ? SET.ranked === false : false;
        srvStart(sc0, asPractice).then(v => {
          done(); if (!v || !v.round_id) throw { code: 'failed' };
          const sc = sc0.pack === 'listing' ? v.pack : sc0;
          C.beginRound(sc, practice, guided, { id: v.round_id, practice: !!v.practice, counts: !!v.counts, budget: v.budget, hintLeft: v.hint_left, models: v.models || [] });
          if (!v.practice && !v.counts) setTimeout(() => C.toast(`You've seen this company's answers before, so this round goes on the self-reported board.`), 1800);
        }).catch(() => {
          done();
          if (sc0.pack !== 'listing') { C.toast(`The ${boardName()} didn't answer, so this round is practice and uploads as self-reported.`); C.beginRound(sc0, practice, guided, null); }
          else C.toast(`The ${boardName()} didn't answer. Try again in a moment.`);
        });
        return;
      }
      openScenario(sc0.id).then(v => { done(); if (!v || !v.scenario) throw { code: 'failed' }; C.beginRound(v.scenario, practice, guided, null); })
        .catch(() => { done(); C.toast(`The ${boardName()} didn't answer. Try again in a moment.`); });
    },
    resume() {
      const s = C.savedRound(); if (!s) return;
      C.sc = s.sc; C.R = s.R; C.locked = null; C.switching = null; C.newNotes = 0; C.judging = false;
      // the clock of a timed redraft stops while you're away, like every other clock
      if (C.R.d2 && C.R.d2.open && C.R.d2.at && C.R.savedAt) C.R.d2.at += Math.max(0, Date.now() - Math.max(C.R.savedAt, C.R.d2.at));
      C.savedScr = null; C.back = new Set(C.R.log.filter(l => l.q).map(l => l.to)); if (!(C.R.draft || '').trim()) C.R.with = null; // you walk back in on your feet, unless you had a question half written
      C.backAt = C.R.scr; C.part = null;
      C.open();
      if (!C.R) return; // it couldn't be drawn, and unreadable() has said so
      if (C.R.scr === 'review' && !C.R.probes.length) S.loadProbes(C);
      if (C.R.scr === 'discovery') { const at = stepAt(C.R.scr, goLiveOn(C.sc)); C.toast(`Back at ${C.sc.company}: ${at.name.toLowerCase()}, step ${at.n} of ${at.of}`); } // the other steps say it in their first line
    },
    open() {
      const sc = C.sc;
      const spec = (id, role, ex) => specFor(sc, id, role, ex);
      const ex = sc.executive;
      bus.emit('round:open', {
        scenarioId: sc.id, phase: C.R.scr,
        cast: sc.cast.map(c => ({ id: c.id, name: c.name, role: c.role, spec: spec(c.id, c.role) })),
        executive: { id: ex.id || 'exec', name: ex.name, role: ex.role, spec: spec(ex.id || 'exec', ex.role, true) },
        teammate: { id: 'teammate', name: 'Sam Reyes', role: 'Senior FDE' }, at: C.R && C.R.at ? { ...C.R.at } : null,
      });
      C.busy = C.execBusy = C.samBusy = C.execBeat = false;
      C.lastScr = null; C.lastTick = Date.now(); C.savedScr = null;
      whenIdle(2500).then(() => { if (C.sc === sc && C.R) for (const m of ['neutral', 'talk']) C.portrait('exec', m); }); // the faces the later steps open with
      try { C.render(); C.emitPhase(); } catch (e) { console.warn('round', e); C.unreadable(); }
    },
    // A saved round that can't be drawn: say so, keep it out of the way, never lose it silently.
    unreadable() {
      const r = C.R, co = C.sc ? C.sc.company : 'This company', id = r && openRounds()[0]?.id; C.R = null;
      const ov = `<div class="frame" role="dialog" aria-modal="true" aria-label="This round can't be opened" style="max-width:440px"><h2>This round can't be opened</h2>
        <p>What was saved for ${esc(co)} is damaged. Your career, drills and other rounds are fine. You can take a copy of the text, then start ${esc(co)} again.</p>
        <div class="row"><button class="btn" id="urGo">Leave it and carry on</button><button class="btn ghost" id="urCopy">Copy the text</button></div></div>`;
      try { store.set('broken.round', r); } catch (e) { /* ignore */ }
      if (id) C.dropRound(id); C.exitOffice(C.sc && C.sc.id);
      C.overlay(ov, o => { $('#urGo', o).onclick = () => C.closeOverlay(); $('#urCopy', o).onclick = async () => { try { await navigator.clipboard.writeText(JSON.stringify(r)); C.toast('Copied'); } catch (e) { C.toast('Copying is blocked here.'); } }; $('#urGo', o).focus(); }, true);
    },
    openLocked(sc) {
      C.sc = sc; C.R = null; C.locked = sc; C.switching = null;
      bus.emit('round:open', { scenarioId: sc.id, cast: sc.cast.map(c => ({ id: c.id, name: c.name, role: c.role, spec: specFor(sc, c.id, c.role) })), executive: { id: sc.executive.id || 'exec', name: sc.executive.name, role: sc.executive.role, spec: specFor(sc, sc.executive.id || 'exec', sc.executive.role, true) } });
      C.render();
    },
    askSwitch(saved, sc) {
      C.sc = sc; C.R = null; C.locked = null;
      bus.emit('round:open', { scenarioId: sc.id, cast: sc.cast.map(c => ({ id: c.id, name: c.name, role: c.role, spec: specFor(sc, c.id, c.role) })), executive: { id: sc.executive.id || 'exec', name: sc.executive.name, role: sc.executive.role, spec: specFor(sc, sc.executive.id || 'exec', sc.executive.role, true) } });
      C.switching = saved; C.drawSwitch();
    },
    // Only when as many engagements are open as fit: go back to one, or let one go to make room.
    drawSwitch() {
      const sc = C.sc, l = C.engagements();
      C.ensureShell(); C.updateTop();
      C.main.innerHTML = `<div class="wrap"><div class="frame"><div class="tag">Reception</div><h1>${esc(sc.company)}</h1>
        <p>You have ${l.length} engagements open, and that's as many as you can carry. Finish one, or let one go to start here.</p>
        <div class="open-list">${l.map(x => `<div class="open-row"><span><b>${esc(x.company)}</b><small>${esc(x.step)}</small></span><button class="btn sm" data-go="${esc(x.id)}">Go back in</button><button class="btn ghost sm" data-drop="${esc(x.id)}">Let it go</button></div>`).join('')}</div></div></div>`;
      $$('[data-go]', C.main).forEach(b => b.onclick = () => C.pickUp(b.dataset.go));
      $$('[data-drop]', C.main).forEach(b => { let armed = false; b.onclick = () => { if (!armed) { armed = true; b.textContent = 'Click again to drop it'; b.classList.add('danger'); return; } C.dropRound(b.dataset.drop); if (openRounds().length >= PARK_MAX) C.drawSwitch(); else C.startRound(sc.id); }; });
      C.dock([{ label: 'Leave', ghost: true, fn: () => C.exitOffice(sc.id) }]);
    },
    exitOffice(sid) {
      C.closeSheet(); C.closeOverlay(); C.switching = null;
      const id = sid || (C.R && C.R.guided ? 'learn' : C.sc && C.sc.id);
      C.sc = null; C.R = null; C.locked = null; C.roaming = false; C.looking = null;
      bus.emit('round:closed', { scenarioId: id, verdict: null });
      C.render();
    },
    stage() { stage(C); }, endDiscovery() { endDiscovery(C); }, stepAway() { stepAway(C); }, roam(on) { roam(C, on); },
    // The game menu's Back to HQ, from a half-way state: keep the round saved and clear the office screen.
    rescue() {
      if (C.R && !C.save(true)) C.recovery = { R: C.R, sc: C.sc };
      C.closeSheet(); C.closeOverlay();
      C.sc = null; C.R = null; C.locked = null; C.switching = null; C.closeSent = true; C.roaming = false; C.looking = null;
      C.render();
    },
    leaveAsk() {
      if (!C.R || C.R.shut) { if (C.R) C.save(true); C.exitOffice(); return; }
      const scored = !!C.R.res && !C.R.guided; // a round with a verdict is closed, never dropped
      C.ask({ title: 'Step out for now?', ic: 'exit', body: `<p>${esc(C.sc.company)} stays as you leave it and the clocks stop. Visit another company if you like, and walk back in when you're ready.</p>`,
        foot: `<button type="button" class="ui-btn go" id="lvSave">Step out</button><button type="button" class="ui-btn" id="lvStay">Stay</button>${scored ? '<button type="button" class="ui-btn flat sm" id="lvClose">Close the round</button>' : '<button type="button" class="ui-btn flat sm" id="lvDrop">Drop this engagement</button>'}` }, ov => {
        $('#lvStay', ov).onclick = () => C.closeOverlay();
        const co = C.sc.company, leave = () => { C.exitOffice(); C.toast(`Saved. ${co} will be as you left it.`); };
        $('#lvSave', ov).onclick = () => { if (C.save(true)) leave(); else C.saveProblem(leave); };
        if (scored) $('#lvClose', ov).onclick = () => { C.closeOverlay(); C.closeRound(); }; else twoTap($('#lvDrop', ov), 'Click again: this work is lost', () => { C.dropSaved(); C.R = null; C.exitOffice(); });
        $('#lvSave', ov).focus();
      }, true);
    },
    closeRound() {
      const sc = C.sc, R = C.R; if (!sc || !R || !R.res) return;
      if (R.shut) { const ok = C.save(true); C.exitOffice(); C.toast(ok ? 'Saved with this round, in Career under History.' : "That couldn't be saved. Storage is full."); return; }
      if (R.guided) {
        // Practice with Sam: not in the record, no tier move, back to the Learning Center.
        C.dropSaved(); C.R = null; C.sc = null; setGuide('done');
        bus.emit('round:closed', { scenarioId: 'learn', verdict: null });
        C.render(); sfx('success');
        offerNext(C, sc);
        return;
      }
      const badgesBefore = earnedIds();
      if (!C.save(true)) { C.saveProblem(C.closeRound); return; }
      const moved = recordRound(sc, R);
      if (moved === 'failed') { C.saveProblem(C.closeRound, 'failed'); return; }
      noteRound(sc, R); // medals: what the record itself does not keep
      const kept = keepDebrief(sc, R);
      C.dropSaved();
      C.R = null; C.sc = null;
      bus.emit('round:closed', { scenarioId: sc.id, verdict: R.res.verdict });
      C.render();
      if (moved === 'duplicate') { C.toast('This result is already in your history.'); return; }
      const open = index.scenarios.filter(s => s.tier === PRO.tier && !s.sample).map(s => s.company);
      if (moved === 'up') fx('levelup');
      endCard(C, { sc, res: R.res, R, kept, moved, badgesBefore, open, onClose: () => afterRound(C) });
      if (boardOn()) {
        if (R.srv && R.srv.done) setTimeout(() => C.toast(R.srv.board === 'ranked' ? `Ranked on the ${boardName()}: ${R.res.verdict}.` : `Saved to the ${boardName()} as self-reported${R.srv.why === 'seen_before' ? ", since you'd seen this company's answers before" : ''}.`), 2400);
        else uploadPractice(sc, R, AI.backend === 'server' ? { backend: 'server' } : {})
          .then(v => C.toast(`Uploaded to the ${boardName()} as self-reported${v && v.server ? ` (server re-score: ${v.server.verdict})` : ''}.`))
          .catch(() => C.toast(`Couldn't upload this round to the ${boardName()}. It's saved here.`));
      }
    },
    // A finished round's whole debrief again, from where the reading stopped.
    reopen(id) {
      const k = debriefOf(id), sc = k && (k.sc || getScenario(k.sid)); if (!k || !sc || sc.pack === 'listing') { C.toast('That debrief is no longer kept. Career, History has the summary.'); return; }
      if (C.R) { if (!C.save(true)) { C.saveProblem(() => C.reopen(id)); return; } C.exitOffice(); }
      C.closeSheet(true); C.sc = sc; C.R = Object.assign(upgradeRound(k.R, sc), { shut: true, scr: 'debrief' }); C.locked = null; C.switching = null; C.judging = false; C.back = new Set();
      C.open();
    },
    resetAll() {
      C.dropSaved(); resetProgress(); store.del('debriefs'); store.del('drills'); store.del('drill'); loadDrills(); C.drill = null; C.closeSheet();
      if (C.R) { const id = C.sc.id; C.R = null; C.sc = null; bus.emit('round:closed', { scenarioId: id, verdict: null }); }
      C.render(); C.toast('Progress reset');
    },
    offerResume() {
      if (C.R || SET.look === 'calm') return;
      const l = C.engagements(); if (!l.length) return;
      const pill = document.createElement('div'); pill.className = 'rd rd-float';
      pill.innerHTML = l.length === 1
        ? offerCard({ ic: 'brief', title: `Round in progress at ${esc(l[0].company)}`, text: esc(whereAt(l[0])), yes: 'Resume' })
        : offerCard({ ic: 'brief', title: `${l.length} rounds in progress`, text: 'Pick one up where you left off.', yes: 'x', cls: 'many' }).replace(/<button[^>]*data-a="go">x<\/button>/, l.slice(0, 3).map((x, i) => `<button type="button" class="btn sm${i ? ' ghost' : ''}" data-id="${esc(x.id)}">${esc(x.company.split(' ')[0])}</button>`).join(''));
      C.root.appendChild(pill);
      $$('[data-id]', pill).forEach(b => b.onclick = () => { pill.remove(); C.pickUp(b.dataset.id); });
      { const g = $('[data-a="go"]', pill); if (g) g.onclick = () => { pill.remove(); C.resume(); }; }
      $('[data-a="x"]', pill).onclick = () => { pill.remove(); C.render(); };
      // it goes by itself after twelve seconds in view: on a slow computer the start screen can cover most of that
      let left = 24; const wait = setInterval(() => {
        if (!pill.isConnected) { clearInterval(wait); return; } if (document.hidden || document.getElementById('boot-msg') || --left > 0) return;
        clearInterval(wait); pill.remove(); if (!C.R && SET.look !== 'calm' && !C.sheet) C.render();
      }, 500);
    },

    /* ---------- routing ---------- */
    go(scr) {
      const R = C.R; if (!R) return;
      if (PH[scr] !== PH[R.scr]) R.phase0 = R.act;
      if (scr !== R.scr) { C.backAt = null; C.part = null; dropToasts(); }
      R.scr = scr; C.roaming = false;
      if (scr === 'exec') C.typeExec = true;
      C.save(true); C.render();
      try { C.root.scrollTop = 0; window.scrollTo(0, 0); } catch (e) { /* jsdom */ }
    },
    emitPhase() {
      if (!C.R) return;
      if (C.R.scr !== C.lastScr) { C.lastScr = C.R.scr; bus.emit('round:phase', { phase: C.R.scr }); }
    },
    ensureShell() {
      if (C.shell && C.shell.isConnected) return;
      C.root.innerHTML = ''; C.sheet = null; document.body.classList.remove('rd-sheet-open'); delete document.body.dataset.rdSheet;
      const sh = document.createElement('div'); sh.className = 'rd' + (C.root.classList.contains('has-ui-art') ? ' has-ui-art' : '');
      sh.innerHTML = `<header class="rd-top"><div class="bar"></div><div class="rd-steps"></div><div class="rd-replan" hidden></div></header>
        <main class="rd-main" id="rd-main"></main><footer class="rd-dock"><div class="row"></div></footer>`;
      C.root.appendChild(sh);
      C.shell = sh; C.main = $('.rd-main', sh); C.dockEl = $('.rd-dock .row', sh);
      C.applyLook();
    },
    render() {
      document.body.classList.toggle('rd-cards', !!(C.R && CARDS.includes(C.R.scr) && !walking(C)));
      const walk = walking(C);
      const mode = walk ? 'walk' : C.R ? (MODES[C.R.scr] || 'doc') : C.locked || (C.switching && C.sc) ? 'doc' : '';
      ['talk', 'doc', 'full'].forEach(m => document.body.classList.toggle('rd-' + m, mode === m));
      document.body.classList.toggle('rd-wide', !!(C.R && !walk && WIDE.includes(C.R.scr)));
      bus.emit('world:hush', { on: !!(C.R && !walk && WIDE.includes(C.R.scr)) });
      stage(C);
      if (C.R) {
        C.ensureShell(); C.updateTop();
        if (C.R.scr !== C.shownScr) { C.shownScr = C.R.scr; C.main.classList.remove('enter'); void C.main.offsetWidth; C.main.classList.add('enter'); C.root.scrollTop = 0; }
        const f = walk ? S.scrDiscovery : SCREENS[C.R.scr] || S.scrBrief; f(C);
        mountGuide(C);
        C.emitPhase();
        return;
      }
      if (C.locked) { C.ensureShell(); C.updateTop(); S.scrLocked(C, C.locked); return; }
      if (C.switching && C.sc) { C.drawSwitch(); return; }
      if (SET.look === 'calm') { C.ensureShell(); C.updateTop(); pageList(C); return; }
      // Inside an office with nothing to show (no round, no locked or switch screen): walk back out rather than
      // leave an empty office with no buttons.
      if (inOffice() && !C.closeSent) { C.closeSent = true; bus.emit('round:closed', { scenarioId: C.lastSid, verdict: null }); }
      // Pixel city: #round stays empty so the canvas gets the screen (a floating sheet or resume note may stay).
      if (C.shell) { if ($('.rd-sheet', C.shell)) { C.sheet = null; document.body.classList.remove('rd-sheet-open'); delete document.body.dataset.rdSheet; } C.shell.remove(); }
      C.shownScr = null;
      C.shell = null; C.main = null; C.dockEl = null; C.overlayEl = null;
      [...C.root.children].forEach(el => { if (!el.classList.contains('rd-float')) el.remove(); });
    },
    dock(btns) {
      if (!C.dockEl) return;
      C.dockEl.innerHTML = '';
      C.dockBtns = btns.map(b => {
        const el = document.createElement('button'); el.className = 'btn' + (b.ghost ? ' ghost' : ''); el.textContent = b.label; el.disabled = !!b.off;
        el.onclick = () => { if (!el.disabled) b.fn(el); };
        C.dockEl.appendChild(el); return el;
      });
      C.dockEl.parentElement.hidden = !btns.length;
    },
    dockEnable(i, on) { const b = C.dockBtns && C.dockBtns[i]; if (b) b.disabled = !on; },
    updateTop() {
      if (!C.shell) return;
      const bar = $('.rd-top .bar', C.shell), steps = $('.rd-steps', C.shell);
      const sc = C.R || C.locked ? C.sc : null;
      const modeCls = useAI(SET) ? 'claude' : 'scripted';
      const modeTxt = useAI(SET) ? 'Claude' : SET.mode === 'claude' && AI.state === 'connecting' ? 'Connecting' : 'Scripted';
      const n = C.newNotes;
      bar.innerHTML = `<span class="co">${sc ? esc(sc.company) : 'Forward Deployed'}</span>
        <span class="mode ${modeCls}" title="Stakeholders: ${modeCls === 'claude' ? 'played by Claude' : 'scripted answers'}">${modeTxt}</span>
        ${C.R ? `<span class="clk" id="clk" aria-label="Time played">${fmtClock(C.R.act / 1000)}</span>` : ''}
        ${C.R && C.saveError ? '<button class="ib txt" id="draftIssue" aria-label="Unsaved changes">Unsaved</button>' : C.R ? `<span class="svd" id="svd" role="img" aria-label="Saved on this device" data-tip="Saved on this device after every step">${glyph('check')}<b>Saved</b></span>` : ''}
        ${canRoam(C) && !C.roaming ? `<button class="ib txt" id="tRoam" aria-label="Walk around" title="Walk around">${glyph('walk')}<span>Walk around</span></button>` : ''}${C.R && C.R.scr !== 'judging' ? `<button class="ib txt" id="tOut" aria-label="Step out to the city" title="Step out">${uiIcon('exit')}<span>Step out</span></button>` : ''}
        <button class="ib snd" id="tSound" aria-pressed="${!!SET.sound}" aria-label="Sound" data-tip="Sound is ${SET.sound ? 'on' : 'off'}">${icon(SET.sound ? 'sound' : 'mute')}</button>
        <button class="ib" id="tNotes" data-tip="Notebook (N)" aria-label="Notebook${n ? ', ' + n + ' new' : ''}">${icon('icon_notes') || 'N'}${n ? `<span class="badge">${n}</span>` : ''}</button>
        <button class="ib" id="tMenu" data-tip="Menu (Esc)" aria-label="Menu">${glyph('menu', { size: 24 })}</button>`;
      { const w = $('#tRoam', bar), o = $('#tOut', bar); if (w) w.onclick = () => roam(C, true); if (o) o.onclick = () => stepOut(C); }
      const issue = $('#draftIssue', bar); if (issue) issue.onclick = () => C.saveProblem();
      $('#tNotes', bar).onclick = () => C.notebook();
      $('#tMenu', bar).onclick = () => C.menu();
      $('#tSound', bar).onclick = () => { bus.emit('hud:togglesound', {}); C.updateTop(); };
      if (C.R) {
        const live = goLiveOn(C.sc), at = stepAt(C.R.scr, live), cur = at.n - 1;
        const done = new Set(workSoFar(C.R, live).map(x => x.step));
        steps.setAttribute('role', 'group'); steps.setAttribute('aria-label', `Step ${at.n} of ${at.of}: ${at.name}`);
        if (C.topAt !== at.n) { steps.classList.toggle('moved', C.topAt > 0 && C.topAt < at.n); C.topAt = at.n; } // the bar fills once, as you move on
        steps.innerHTML = stepsFor(live).map(([p, , what], k) => { const read = k < cur && done.has(p), tag = read ? 'button' : 'span';
          return `<${tag}${read ? ` type="button" data-step="${p}"` : ''} class="st${k < cur ? ' done' : k === cur ? ' now' : ''}" data-tip="${read ? 'Done. Click to read what you wrote.' : `${k < cur ? 'Done. ' : k === cur ? 'You are here. ' : ''}${esc(what)}`}"><i></i><span>${p}</span></${tag}>`; }).join('');
        $$('[data-step]', steps).forEach(b => b.onclick = () => C.notebook('work', b.dataset.step));
        steps.hidden = false;
      } else steps.hidden = true;
      C.tickTop();
    },
    tickTop() {
      if (!C.shell || !C.R) return;
      const R = C.R, clk = $('#clk', C.shell), rp = $('.rd-replan', C.shell);
      if (clk) {
        clk.textContent = fmtClock(R.act / 1000);
        const lim = PHMIN[['evals', 'review', 'exec'].includes(R.scr) ? 'design' : R.scr];
        clk.classList.toggle('warn', !!lim && (R.act - R.phase0) / 60000 > lim);
      }
      if (rp) {
        if (R.scr === 'plan' && R.replanStart && R.replanSecs === null) { const left = 120 - (R.act - R.replanStart) / 1000; rp.hidden = false; rp.textContent = left >= 0 ? 'Re-plan clock ' + fmtClock(left) : 'Re-plan over by ' + fmtClock(-left); }
        else if (R.scr === 'design' && R.redesignStart && R.redesignSecs == null) { const left = 180 - (R.act - R.redesignStart) / 1000; rp.hidden = false; rp.textContent = left >= 0 ? 'Re-design clock ' + fmtClock(left) : 'Re-design over by ' + fmtClock(-left); }
        else rp.hidden = true;
      }
    },
    tick() {
      const now = Date.now(), d = now - C.lastTick; C.lastTick = now;
      const R = C.R; if (!R) return;
      const visible = typeof document === 'undefined' || !document.hidden;
      if (visible && PH[R.scr] !== undefined && PH[R.scr] < 5 && R.scr !== 'brief') R.act += Math.min(d, 5000);
      C.tickTop();
      if (R.scr === 'plan' && !R.curve && curveOn(C.sc, SET) && (R.act - R.phase0) > 5 * 60000) S.fireCurve(C);
      if (R.scr === 'design' && !R.curve2 && curve2On(C.sc, SET) && (R.act - R.phase0) > 4 * 60000) S.fireCurve2(C);
      const sec = (R.act / 1000) | 0; if (visible && sec % 5 === 0 && sec !== C.autoSec) { C.autoSec = sec; C.save(); } // once each five seconds of play, nothing while the clock stands; a tab in the background never writes over the one you're using
    },

    /* ---------- people ---------- */
    speakerId(id) { if (id === 'exec') return (C.sc && C.sc.executive && C.sc.executive.id) || 'exec'; return id; },
    speaker(id, state, mood) { if (!C.sc) return; bus.emit('round:speaker', mood ? { personId: C.speakerId(id), state, mood } : { personId: C.speakerId(id), state }); },
    portrait(id, mood = 'neutral') {
      const sc = C.sc, k = (sc ? sc.id : '') + '|' + id + '|' + mood;
      if (C.pcache[k]) return C.pcache[k];
      const p = person(sc, id), ex = id === 'exec' || (sc && sc.executive && id === sc.executive.id);
      const pid = id === 'exec' ? (sc.executive.id || 'exec') : id === 'teammate' ? 'sam_fde' : id;
      const spec = specFor(sc, pid, p.role, ex);
      return (C.pcache[k] = portraitURL(spec, mood, p.name, (sc ? sc.id : '') + pid));
    },
    portraitImg(id, mood) { const p = person(C.sc, id); return `<img class="por" src="${C.portrait(id, mood)}" alt="${esc(p.name)}">`; },

    /* ---------- overlays, sheets, toasts ---------- */
    toast(msg) { toast(C.shell || C.root, msg); },
    // A question about the game itself, not the work: the shared window with a title, a sentence and its answers.
    ask({ title, ic, body, foot }, bind) {
      C.overlay(`<div class="ui-win rd-ask" role="dialog" aria-modal="true" aria-label="${esc(title)}">${winBar(title, { ic })}<div class="ui-body">${body}</div><div class="ui-foot">${foot}</div></div>`, ov => {
        $('[data-ui-close]', ov).onclick = () => { sfx('click'); C.closeOverlay(); };
        bind && bind(ov);
      }, true);
    },
    overlay(html, bind, dismissable) {
      C.closeOverlay();
      const host = C.shell || C.root;
      const ov = document.createElement('div'); ov.className = 'rd-over'; ov.innerHTML = html;
      if (dismissable) { ov.dataset.dismiss = '1'; ov.addEventListener('click', e => { if (e.target === ov) C.closeOverlay(); }); }
      host.appendChild(ov); C.overlayEl = ov; C.overFree = holdFocus(ov, { while: () => C.overlayEl === ov && !C.sheet }); bind && bind(ov);
    },
    closeOverlay() { if (C.overlayEl) { const gone = C.overlayEl.onGone; C.overlayEl.remove(); C.overlayEl = null; if (C.overFree) { const f = C.overFree; C.overFree = null; f(); } if (gone) gone(); setTimeout(() => C.pumpInts(), 0); } },
    // Letters that interrupt (a curveball, a new requirement, news) never land mid-typing: they wait until no field
    // has focus, or the player has paused 1.5 s, and never over a sheet or another overlay. One at a time, in order.
    interrupt(key, fn) {
      if (!C.R || C.ints.some(x => x.key === key && x.R === C.R)) return;
      C.ints.push({ key, fn, R: C.R }); C.pumpInts();
    },
    pumpInts() {
      clearTimeout(C.intT);
      C.ints = C.ints.filter(x => C.R && x.R === C.R);
      if (!C.ints.length || C.overlayEl) return;
      if ((C.sheet && !dockedNotebook()) || (C.typingField() && Date.now() - C.lastInput < 1500)) { C.intT = setTimeout(() => C.pumpInts(), 250); return; }
      while (C.ints.length && !C.overlayEl) C.ints.shift().fn();
    },
    typingField() { const a = typeof document !== 'undefined' && document.activeElement; return a && C.root.contains(a) && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.isContentEditable) ? a : null; },
    // A focused field always sits between the top bar and the dock (or the soft keyboard). On touch screens the dock
    // hides while you type, so a tap meant for a field can never land on Lock or Finish.
    onFieldFocus(t) {
      const f = t && C.main && C.main.contains(t) && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA') ? t : null;
      if (C.shell) C.shell.classList.toggle('rd-typing', !!f && touchUI());
      if (f) setTimeout(() => { if (document.activeElement === f) C.keepVisible(f); }, 300);
    },
    keepVisible(f) {
      if (!f || !f.isConnected || !C.shell) return;
      const sc = C.root, r = rectOf(f), vv = window.visualViewport;
      const bar = $('.rd-top', C.shell), top = (bar ? rectOf(bar).bottom : 0) + 8;
      const dock = $('.rd-dock', C.shell), dockTop = dock && !dock.hidden && !C.shell.classList.contains('rd-typing') ? rectOf(dock).top : Infinity;
      const bottom = Math.min(dockTop, (vv ? vv.offsetTop + vv.height : window.innerHeight) / uiK()) - 8;
      if (r.bottom > bottom) sc.scrollTop += Math.min(r.bottom - bottom, r.top - top);
      else if (r.top < top) sc.scrollTop -= top - r.top;
    },
    openSheet(name, title, html, bind) {
      // Outside a round the sheet lives in its own floating host; keep reusing it while the sheet is open.
      const open = $('.rd-float > .rd-sheet', C.root);
      let host = C.shell || (open && open.parentElement);
      if (!host) { C.clearRoot(); host = document.createElement('div'); host.className = 'rd rd-float' + (C.root.classList.contains('has-ui-art') ? ' has-ui-art' : ''); C.root.appendChild(host); }
      let sh = $('.rd-sheet', host);
      if (!sh) { sh = document.createElement('div'); sh.className = 'rd-sheet'; host.appendChild(sh); sh.addEventListener('click', e => { if (e.target === sh) C.closeSheet(); }); }
      // A sheet that is already open is updated in place: same pane, same position, no entry animation, so clicking
      // through its options never makes it vanish and come back. Only a new sheet (or a switch to another) starts fresh.
      const old = $('.pane', sh), same = old && sh.dataset.name === name;
      sh.dataset.name = name; document.body.dataset.rdSheet = name;
      if (old) {
        old.className = 'pane'; old.onkeydown = null; old.setAttribute('aria-label', title);
        if (!same) { $('.top', old).outerHTML = C.sheetBar(name, title); C.bindBar(old); } else $('.top b', old).textContent = title;
        $('#shB', old).innerHTML = html;
        if (!same) old.scrollTop = 0;
      } else {
        sh.innerHTML = `<div class="pane" role="dialog" aria-modal="true" aria-label="${esc(title)}">${C.sheetBar(name, title)}<div id="shB">${html}</div></div>`;
        C.bindBar($('.pane', sh)); C.freeFocus = holdFocus(sh, { while: () => !dockedNotebook() && !C.overlayEl });
      }
      C.sheet = name; document.body.classList.add('rd-sheet-open');
      bind && bind($('.pane', sh));
      if (!sh.dataset.f) { sh.dataset.f = 1; try { const p = $('.pane', sh); p.tabIndex = -1; (touchUI() ? p : $('#shX', sh)).focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
    },
    // The window bar: the sheet's icon and name, Back when it was opened from the game menu, and Close, always top right.
    sheetBar(name, title) { return winBar(title, { ic: SHEET_ICON[name] || '', back: C.sheetFrom ? C.sheetFrom.label : C.sheetBack ? 'Menu' : '', closeId: 'shX' }); },
    bindBar(pane) {
      $('#shX', pane).onclick = () => { sfx('click'); C.closeSheet(); };
      const b = $('[data-ui-back]', pane); if (b) b.onclick = () => { sfx('click'); if (C.sheetFrom) { C.sheetFrom.go(); return; } C.closeSheet(); bus.emit('hud:gamemenu', {}); };
    },
    // sheetFrom {label, go}: this sheet was opened from another one (a lesson from the Career pages), and Back goes there.
    // from: opened by the game menu, so the bar offers one step back to it.
    fromMenu(on) { C.sheetBack = !!on; },
    closeSheet(silent) {
      if (C.freeFocus) { const f = C.freeFocus; C.freeFocus = null; setTimeout(f, 0); }
      C.sheetBack = false; C.sheetFrom = null;
      const sh = $('.rd-sheet', C.root); if (sh) sh.remove();
      const fl = $('.rd-float', C.root); if (fl && !$('.rd-pill', fl)) fl.remove();
      const was = C.sheet; C.sheet = null; document.body.classList.remove('rd-sheet-open'); delete document.body.dataset.rdSheet;
      if (!silent && was && !C.R && !C.locked && SET.look !== 'calm') C.clearRoot();
    },
    // Outside a round #round holds only floating notes. Clearing it keeps an open offer (resume a saved round, the
    // guided first round, a drill): opening and closing the map or a sheet must not make an offer vanish for good.
    clearRoot() { [...C.root.children].forEach(el => { if (!(el.classList.contains('rd-float') && $('.rd-pill', el) && !$('.rd-sheet', el))) el.remove(); }); },
    notebook(tab, step) {
      if (!C.R) { C.progress(); return; }
      tab = tab || C.nbTab || (C.sc.tier <= 2 || C.R.pins.length ? 'findings' : 'log'); C.nbTab = tab;
      C.newNotes = 0; C.updateTop(); sfx('paper');
      C.openSheet('notebook', 'Notebook', notebookHTML(C, tab), pane => $$('[data-tab]', pane).forEach(b => b.onclick = () => C.notebook(b.dataset.tab)));
      { const at = step && $(`.rd-sheet .nb-w[data-step="${step}"]`, C.root); if (at) try { at.scrollIntoView({ block: 'start' }); } catch (err) { /* jsdom */ } }
    },
    menu() { C.openSheet('menu', menuTitle(C), menuHTML(C), pane => bindMenu(C, pane)); },
    progress() { C.career('overview'); },
    career(tab) { openCareer(C, tab); },
    tower(p) { openTower(C, p || {}); },
    worldMap() { openWorldMap(C); },
    yardSheet(p) { openYard(C, p || {}); },
    docksSheet(p) { openDocks(C, p || {}); },
    enter(sid) { C.onEnter(sid); },
    learn(id) { openLearn(C, id); },
    startGuided() { startGuided(C); },
    pickPerson(id) { S.pick(C, id); },

    /* ---------- keyboard ---------- */
    onKey(e) {
      const t = e.target, typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
      if (e.key === 'Escape') {
        if (C.sheet) { C.closeSheet(); e.preventDefault(); return; }
        if (C.overlayEl && C.overlayEl.dataset.dismiss) { C.closeOverlay(); e.preventDefault(); return; }
        if (C.R && C.R.scr === 'discovery' && C.R.with && !C.busy) { e.preventDefault(); stepAway(C); return; }
        if (C.R && C.roaming) { e.preventDefault(); roam(C, false); return; }
        if (typing) { t.blur(); return; }
        if (C.R || C.locked || SET.look === 'calm' || inOffice()) { C.menu(); e.preventDefault(); }
        return;
      }
      if (C.overlayEl && C.overlayEl.lookKey && !typing && !C.sheet && !(e.metaKey || e.ctrlKey || e.altKey) && C.overlayEl.lookKey(e)) { e.preventDefault(); e.stopImmediatePropagation(); return; }
      if (typing || e.metaKey || e.ctrlKey || e.altKey || !C.R || C.sheet || C.overlayEl) return;
      if (e.key === 'Enter' && t?.closest?.('button')) return;
      if (C.R.scr === 'discovery') {
        if (/^[1-9]$/.test(e.key)) { const c = C.sc.cast[+e.key - 1]; if (c) { e.preventDefault(); S.pick(C, c.id); } return; }
        if (e.key === 'Enter' && C.R.with) { const q = $('#q', C.main); if (q) { e.preventDefault(); q.focus(); } return; }
      }
      // the evidence piles say 1, 2 and 3 from the moment the step opens, with no click on the card first
      if (C.R.scr === 'framing' && !C.roaming && /^[1-3]$/.test(e.key)) { const b = $$('#wall [data-put]', C.main)[+e.key - 1]; if (b && !b.disabled) { e.preventDefault(); b.click(); } return; }
      if (e.key === 'n' || e.key === 'N') { e.preventDefault(); C.notebook(); }
    },
  };
  return C;
}

// Test hook: lets the play-through tests reach the controller without the world.
const inOffice = () => typeof document !== 'undefined' && document.body.classList.contains('in-round');
export function _controller() { return C; }
export { firstName };
