// A visit sits over the current round. Only the existing discovery form can
// submit a question, and returning to the board never locks or advances a card.
import './office-visit.css';
import { bus } from '../bus.js';
import { firstName, esc } from '../core/text.js';
import { SET } from '../core/settings.js';
import { world } from '../world/state.js';
import { held } from '../world/held.js';
import { speech } from '../hud/speech.js';
import { $, $$ } from './dom.js';

const RECORDS = {
  'fs-onboard-01': 'Online application', 'fs-dispute-01': 'Card dispute', 'fs-ap-01': 'Supplier invoice',
  'fs-wealth-01': 'Client follow-up', 'gov-records-01': 'Records request', 'hc-refill-01': 'Portal message',
  'hc-priorauth-01': 'Authorization request', 'hc-revcycle-01': 'Denied claim', 'hc-trials-01': 'Trial referral',
  'ins-claims-00': 'Claim notice', 'ins-service-01': 'Policy inquiry', 'ins-subro-01': 'Recovery file',
  'ins-uw-01': 'Broker submission', 'legal-nda-01': 'NDA redline', 'legal-priv-01': 'Review document',
  'ed-advising-01': 'Transfer plan', 'ed-grading-01': 'Student essay', 'en-field-01': 'Inspection report',
  'en-outage-01': 'Outage call', 'tc-billing-01': 'Billing chat', 'tc-netops-01': 'Network alarm',
  'rt-returns-01': 'Return request', 'rt-catalog-01': 'Product listing', 'lg-dispatch-01': 'Shipment exception',
  'lg-customs-01': 'Customs entry',
};

export const canExplore = C => SET.look !== 'calm' && C.R && ['brief', 'discovery', 'framing', 'plan', 'design', 'review', 'exec'].includes(C.R.scr);

function record(C) {
  const { R, sc } = C;
  // Only public brief fields and answers the player already heard belong
  // here. Higher tiers must still decide which answers count as evidence.
  const answers = R.log.filter(l => l.q && (sc.tier >= 3 || l.hits?.length));
  const rows = answers.map(l => {
    const pinned = R.pins.includes(l.i), name = sc.cast.find(c => c.id === l.to)?.name;
    return `<div class="visit-note"><b>${esc(name)}</b><p>${esc(l.a)}</p>
      <button class="btn ghost sm" data-visit-pin="${l.i}" aria-pressed="${pinned}">${pinned ? 'Unpin' : 'Pin answer'}</button></div>`;
  });
  return `<div class="tag">Redacted example · Work queue</div><h2>${esc(RECORDS[sc.id] || 'Case file')}</h2>
    <div class="visit-example">${sc.id === 'fs-onboard-01' ? 'Applicant ▰▰▰▰ · ID ▰▰▰▰<br>Application started online · No decision recorded' : 'Reference ▰▰▰▰ · Personal details withheld'}</div>
    <h3>From the brief</h3><p>${esc(sc.brief.public_numbers[0] || sc.brief.situation)}</p>
    <h3>Interview notes</h3>${rows.join('') || `<p>Ask ${esc(sc.cast[0].name)} to walk you through a recent case. What happened next?</p>`}`;
}

function showVisitDialog(C, id) {
  const { R, sc } = C;
  const c = sc.cast.find(p => p.id === id);
  const canAsk = c && ['brief', 'discovery'].includes(R.scr);
  const lines = c ? [`I’m ${c.name}, ${c.role}. You'll usually find me ${c.place}.`, c.greet] : [];
  const n = c && R.visit.speaker === c.id && R.visit.line === 1 ? 1 : 0;
  if (c) {
    R.visit.speaker = c.id; R.visit.line = n;
    C.speaker(c.id, 'talk');
  }
  C.save(true);
  const body = c ? `<div class="dlg">${C.portraitImg(c.id, 'talk')}<div>
    <div class="np">${esc(c.name)}<small>${esc(c.role)}</small></div>
    <div class="tag" id="visitCount">${n + 1} of ${lines.length}</div>
    <p class="say" aria-live="polite" id="visitLine">${esc(lines[n])}</p></div></div>
    ${canAsk ? `<p class="mute">${R.budget} of ${R.max} questions left. Introductions are free.</p>` : ''}` : record(C);
  C.overlay(`<section id="officeDialog" role="dialog" aria-modal="true" aria-label="${esc(c?.name || 'Inspect record')}" class="frame">
    <div class="visit-body">${body}</div><div class="row">
    ${c && !n ? '<button class="btn" id="visitNext">Next</button>' : ''}
    ${canAsk && R.budget ? '<button class="btn" id="visitAsk">Ask a question</button>' : ''}
    <button class="btn ghost" id="visitClose">Close</button></div></section>`, ov => {
    const close = $('#visitClose', ov), next = $('#visitNext', ov), ask = $('#visitAsk', ov);
    close.onclick = () => C.closeOverlay();
    if (next) next.onclick = () => {
      R.visit.line = 1; C.save(true);
      $('#visitCount', ov).textContent = '2 of 2';
      $('#visitLine', ov).textContent = lines[1]; next.remove();
      C.speaker(c.id, 'talk'); close.focus();
    };
    if (ask) ask.onclick = () => {
      C.closeOverlay(); C.visit.stop();
      if (R.scr === 'brief') C.go('discovery');
      C.pickPerson(c.id);
      $('#q', C.main)?.focus();
    };
    for (const b of $$('[data-visit-pin]', ov)) b.onclick = () => {
      const i = +b.dataset.visitPin, pinned = R.pins.includes(i);
      R.pins = pinned ? R.pins.filter(n => n !== i) : [...R.pins, i];
      b.textContent = pinned ? 'Pin answer' : 'Unpin';
      b.setAttribute('aria-pressed', String(!pinned)); C.save(true);
    };
    ov.onkeydown = e => {
      if (e.key !== 'Tab') return;
      const buttons = $$('button', ov);
      if (e.shiftKey && e.target === buttons[0]) { e.preventDefault(); buttons.at(-1).focus(); }
      else if (!e.shiftKey && e.target === buttons.at(-1)) { e.preventDefault(); buttons[0].focus(); }
    };
    (next || close).focus({ preventScroll: true });
  }, true);
}

export function toggleVisit(C) {
  if (C.visit) { C.visit.stop(); return; }
  if (!canExplore(C) || C.sheet || C.busy || C.overlayEl) return;
  const { sc, R } = C;
  if (!R.visit || typeof R.visit !== 'object') R.visit = {};
  const choices = [
    ...sc.cast.map((c, i) => ({ id: c.id, label: firstName(c.name), verb: 'Talk to ' + c.name, mark: i + 1 })),
    { id: 'desk', label: 'Desk', verb: 'Inspect ' + (RECORDS[sc.id] || 'case file').toLowerCase(), mark: '▤' },
    { id: 'board', label: 'Board', verb: 'Open whiteboard', mark: '▦' },
    { id: 'exit', label: 'Exit', verb: 'Leave office', mark: '↓' },
  ];
  const room = document.createElement('section');
  room.id = 'officeVisit'; room.tabIndex = -1; room.setAttribute('aria-label', 'Explore office');
  room.innerHTML = `<div class="visit-markers" aria-hidden="true">${choices.map(t => `<span data-marker="${esc(t.id)}">${t.mark}</span>`).join('')}</div>
    <div class="visit-tray"><div class="visit-tools">
    <span>Tap the floor or use arrow keys to walk.</span>
    <button id="visitAction" disabled></button>
    <button id="visitLeave">Save &amp; leave</button></div>
    <div class="visit-targets" aria-label="Walk to">${choices.filter(t => t.id !== 'exit').map(t => `<button data-visit="${esc(t.id)}" aria-label="${esc(t.verb)}" title="${esc(t.verb)}"><b>${t.mark}</b> ${esc(t.label)}</button>`).join('')}</div></div>`;
  held.releaseAll('office visit');
  speech().close('round-react', true);
  $('.rd-react', C.shell)?.remove();
  document.body.classList.add('rd-explore');
  C.shell.append(room);
  const markers = $$('[data-marker]', room), action = $('#visitAction', room);
  const focus = () => room.focus({ preventScroll: true });
  let scene, near, hint, lastView;
  const visit = C.visit = {
    round: R, phase: R.scr, position: R.visit, save: C.save,
    paused: () => !!(C.sheet || C.overlayEl || C.busy || document.hidden),
    markers(targets, cam) {
      const { x, y, width, height } = cam.worldView;
      if (lastView && x === lastView.x && y === lastView.y && width === lastView.width && height === lastView.height) return;
      lastView = { x, y, width, height };
      targets.forEach((t, i) => {
        markers[i].style.left = ((t.x - x) / width * 100) + '%';
        markers[i].style.top = ((t.marker - y) / height * 100) + '%';
      });
    },
    hint(id, going) {
      const next = id || going;
      if (hint === next && near === id) return;
      hint = next; near = id;
      const choice = choices.find(t => t.id === next);
      action.disabled = !id;
      action.textContent = id ? 'E · ' + choice.verb : going ? 'Walking to ' + choice.label : 'Choose a destination';
      for (const b of $$('[data-visit]', room)) b.classList.toggle('near', b.dataset.visit === next);
      for (const m of markers) m.classList.toggle('near', m.dataset.marker === next);
    },
    activate(id) {
      if (visit.paused() || C.visit !== visit) return;
      held.releaseAll('office action');
      if (id === 'exit') { C.leaveAsk(); return; }
      if (id === 'board') {
        visit.stop();
        if (R.scr === 'design') $('[data-route="board"]', C.main)?.click();
        else C.main.querySelector('textarea, input, button')?.focus({ preventScroll: true });
        return;
      }
      showVisitDialog(C, id);
    },
    dismiss() {
      if (R.visit.speaker) C.speaker(R.visit.speaker, 'idle');
      delete R.visit.speaker; delete R.visit.line; C.save(true);
      held.releaseAll('office close'); focus();
    },
    key(e) {
      if (e.metaKey || e.ctrlKey || e.altKey || visit.paused()) return;
      const k = e.key.toLowerCase();
      if (['enter', ' '].includes(k) && e.target.closest?.('button')) return;
      if (e.repeat) { e.preventDefault(); return; }
      if (k === 'escape') visit.stop();
      else if (k === 'n') C.notebook();
      else if (k === 'e' || k === 'enter' || k === ' ') { if (near) visit.activate(near); }
      else if (/^[1-9]$/.test(k) && sc.cast[k - 1]) scene?.walkToVisit(sc.cast[k - 1].id);
      else if (!k.startsWith('arrow')) return;
      e.preventDefault();
    },
    stop() {
      off(); scene?.endVisit(); room.remove(); C.visit = null;
      held.releaseAll('office return'); document.body.classList.remove('rd-explore');
      C.updateTop(); $('#officeExplore', C.shell)?.focus({ preventScroll: true });
      if (C.R === R) C.save(true);
    },
  };
  const attach = office => {
    if (office?.payload?.scenarioId !== sc.id || !office.sys.isActive()) return;
    scene = office; scene.beginVisit(visit);
  };
  const off = bus.on('office:ready', attach);
  attach(world.office);
  for (const m of markers) m.onclick = () => { focus(); scene?.walkToVisit(m.dataset.marker); };
  action.onclick = () => { if (near) visit.activate(near); };
  $('#visitLeave', room).onclick = () => C.leaveAsk();
  for (const b of $$('[data-visit]', room)) b.onclick = () => { focus(); scene?.walkToVisit(b.dataset.visit); };
  C.save(true); C.updateTop(); focus();
}
