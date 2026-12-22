// Interactive parts of a client visit. Only the explicit design submission and the player's written
// answers enter the grader. Notes, rehearsals, and simulated records stay on this round.
import { $, $$, esc, sfx } from './dom.js';
import { calmMotion } from '../core/settings.js';
import { firstName } from '../core/text.js';
import { person } from '../core/round-state.js';
import { BLOCKS, casesFor, change, inspect, links, run, setRoute, split, submission } from '../core/blueprint.js';
import './engagement.css';

const list = (items, selected) => Object.entries(items).map(([id, text]) =>
  `<option value="${esc(id)}"${String(selected) === id ? ' selected' : ''}>${esc(text)}</option>`).join('');
const menu = (id, label, choices, value) =>
  `<label>${label}<select id="${id}">${list(choices, value)}</select></label>`;
const focus = el => el?.focus({ preventScroll: true });
const marks = { input: '↳', rule: '◇', model: '✦', human: '♙', tool: '⚙', output: '▣' };
export const designSwitch = R => `<div class="eng-switch" role="group" aria-label="Design to submit">
  <button data-route="written" aria-pressed="${R.designRoute !== 'board'}">Written design</button>
  <button data-route="board" aria-pressed="${R.designRoute === 'board'}">Blueprint board</button></div>
  <div class="eng-help">Both drafts stay here. Only the selected design goes to Sam.</div>`;

function circuit(b) {
  if (!b.nodes.length) return '<div class="bp-empty"><b>Start with an input</b><br>Add steps above, then choose what each one does. Drop a block over a step to insert it.</div>';
  const steps = b.nodes, trace = b.last?.trace || [];
  const rows = [], wires = [];
  const index = id => steps.findIndex(x => x.id === id);
  for (const [i, n] of steps.entries()) {
    const traversed = trace.findIndex(t => t.id === n.id), traced = traversed >= 0;
    const title = BLOCKS[n.type].ops[n.op] || 'Choose an action';
    const exits = [];
    for (const [key, id] of Object.entries(links(steps, n))) {
      const target = index(id), branch = key === 'no';
      exits.push((split(n) ? key + ' ' : '→ ') + (target < 0 ? '?' : target + 1));
      if (target < 0) continue;
      const y = i * 60 + (branch ? 36 : 22), end = target * 60 + 29;
      const lane = (branch ? 278 : 240) + i % 4 * 5;
      const lit = traced && trace[traversed + 1]?.id === id && (!split(n) || trace[traversed].edge === key);
      wires.push(`<path class="${branch ? 'fork' : ''}${lit ? ' live' : ''}" d="M223 ${y} H${lane} V${end} H224 m6 -4 -6 4 6 4"/>`);
    }
    rows.push(`<button data-step="${n.id}" draggable="true" aria-pressed="${b.selected === n.id}" class="bp-node${traced ? ' traced' : ''}" style="--delay:${calmMotion() ? 0 : Math.max(0, traversed) * 120}ms">
      <span class="bp-index">${i + 1}</span><span><small>${BLOCKS[n.type].name} ${n.access ? '· ' + n.access : ''}${exits.length ? ' · ' + exits.join(' / ') : ''}</small><b>${title}</b></span></button>`);
  }
  return `<svg aria-hidden="true" viewBox="0 0 300 ${steps.length * 60}" preserveAspectRatio="none">${wires.join('')}</svg>${rows.join('')}`;
}

function inspector(b) {
  const nodes = b.nodes, n = nodes.find(x => x.id === b.selected);
  if (!n) return '';
  const i = nodes.indexOf(n);
  const targets = nodes.map((x, k) => `<option value="${x.id}">${k + 1} · ${BLOCKS[x.type].name}</option>`).join('');
  const route = (key, title) => `<label>${title}<select id="bp-${key}">
    <option value="">${key === 'yes' ? 'Next in order' : 'Connect…'}</option>${targets}</select></label>`;
  return `<aside class="bp-edit"><div class="bp-heading">Step ${i + 1} · ${BLOCKS[n.type].name}</div>
    ${menu('bp-op', 'Action', { '': 'Choose…', ...BLOCKS[n.type].ops }, n.op)}
    ${n.type === 'tool' ? menu('bp-access', 'Access', { '': 'Choose…', read: 'Read only', write: 'Read and write' }, n.access) : ''}
    ${n.type === 'output' ? '' : route('yes', split(n) ? 'If yes' : 'Continue to') + (split(n) ? route('no', 'If no') : '')}
    <div class="bp-controls"><button id="bp-up" aria-label="Move earlier"${i ? '' : ' disabled'}>↑</button><button id="bp-down" aria-label="Move later"${i === nodes.length - 1 ? ' disabled' : ''}>↓</button>
      <button id="bp-delete">Delete</button></div></aside>`;
}

function resultHTML(b) {
  const r = b.last;
  if (!r) return '';
  const good = r.status === (b.sample === 'normal' ? 'done' : 'held');
  return `<div class="bp-report ${good ? 'pass' : 'issue'}" role="status">
    <b>${good ? 'Passed' : 'Check the route'}</b> · ${esc(r.message)}
    <div class="bp-trace">${r.trace.map(t => '<span>' + (b.nodes.findIndex(n => n.id === t.id) + 1) + (t.edge ? ' ' + esc(t.edge) : '') + '</span>').join(' → ')}</div></div>`;
}

export function bindDesign(C, update) {
  const R = C.R, b = R.blueprint, root = $('#bp', C.main);
  $$('[data-route]', C.main).forEach(el => el.onclick = () => {
    setRoute(R, el.dataset.route); C.save(true); C.render();
    focus($('[data-route][aria-pressed=true]', C.main));
  });
  if (!root || !b) return;
  const draw = (active, scroll = false) => {
    const nodes = b.nodes;
    if (!nodes.some(n => n.id === b.selected)) b.selected = nodes.at(-1)?.id;
    const step = nodes.find(n => n.id === b.selected);
    const choices = casesFor(C.sc);
    b.sample ||= 'normal';
    root.innerHTML = `<div class="bp-bar"><strong>Route builder</strong>
      <small>${nodes.length} / 16</small><button id="bp-undo"${b.undo?.length ? '' : ' disabled'}>↶ Undo</button></div>
      <div class="bp-palette">${Object.entries(BLOCKS).map(([id, item]) => `<button draggable="true" data-add="${id}"${nodes.length >= 16 ? ' disabled' : ''}><span aria-hidden="true">${marks[id]}</span> ${item.name}</button>`).join('')}</div>
      <div class="bp-space"><div class="bp-path">${circuit(b)}</div>${inspector(b)}</div>
      <div id="bp-check" role="status"></div>
      <div class="bp-trial">${menu('bp-sample', 'Test record · practice only', choices, b.sample)}
      <button id="bp-run"${nodes.length ? '' : ' disabled'}>▶ Run sample</button></div>${resultHTML(b)}`;
    const q = sel => $(sel, root);
    const edit = (action, nextFocus) => {
      change(b, action); b.last = null;
      if (action.add) b.selected = b.serial;
      sfx('click'); draw(nextFocus, !!action.add); update();
    };
    const on = (sel, fn) => { const el = q(sel); if (el) el.onclick = fn; };
    $$('[data-add]', root).forEach(el => el.onclick = () => edit({ add: el.dataset.add }, '#bp-op'));
    $$('[data-step]', root).forEach(el => el.onclick = () => {
      b.selected = +el.dataset.step; draw('#bp-op', true); C.save();
    });
    // Drag is optional. The same edits are possible with buttons and native selects.
    let drag;
    $$('[draggable]', root).forEach(el => el.ondragstart = e => {
      drag = el.dataset.add ? { add: el.dataset.add } : { move: +el.dataset.step };
      e.dataTransfer.setData('text/plain', el.textContent);
    });
    const path = q('.bp-path');
    path.ondragover = e => { if (drag) e.preventDefault(); };
    path.ondrop = e => {
      if (!drag) return;
      e.preventDefault();
      const row = e.target.closest('[data-step]');
      const to = row ? nodes.findIndex(n => n.id === +row.dataset.step) : nodes.length;
      if (drag.move) b.selected = drag.move;
      edit({ ...drag, to }, '#bp-op');
    };
    for (const key of ['op', 'access', 'yes', 'no']) {
      const field = q('#bp-' + key);
      if (!field) continue;
      const edge = key === 'yes' || key === 'no';
      if (edge && step[key] && nodes.some(n => n.id === step[key])) field.value = String(step[key]);
      field.onchange = () => edit({ id: step.id, patch: { [key]: edge ? +field.value || undefined : field.value } }, field.id ? '#' + field.id : null);
    }
    on('#bp-up', () => edit({ move: step.id, to: nodes.indexOf(step) - 1 }, '#bp-up'));
    on('#bp-down', () => edit({ move: step.id, to: nodes.indexOf(step) + 1 }, '#bp-down'));
    on('#bp-delete', () => edit({ remove: step.id }, '#bp-undo'));
    on('#bp-undo', () => edit({ undo: true }, '#bp-undo'));
    q('#bp-sample').onchange = e => { b.sample = e.target.value; b.last = null; draw('#bp-sample'); C.save(); };
    on('#bp-run', () => {
      b.last = run(nodes, b.sample); draw('#bp-run'); C.save(true);
      q('.bp-report').scrollIntoView({ block: 'nearest' }); sfx(q('.pass') ? 'blip' : 'alert');
    });
    q('#bp-check').textContent = inspect(nodes, b.notes) || 'All paths connected. Try a test record.';
    if (active) {
      focus(q(active));
      if (scroll) q('.bp-edit')?.scrollIntoView({ block: 'nearest' });
    }
  };
  root.onkeydown = e => { if (e.target.tagName === 'SELECT') e.stopPropagation(); };
  draw();
}

export function updateDesign(C) {
  const b = C.R.blueprint;
  C.R.design = submission(b);
  $('#bp-check', C.main).textContent = inspect(b.nodes, b.notes) || 'All paths connected. Try a test record.';
}

export function previewDesign(C, confirm) {
  const R = C.R, d = submission(R.blueprint);
  if (!d.flow || !d.shape) return;
  const fields = { shape: 'Shape', flow: 'Route', tools: 'Tools', safety: 'Safety', evals: 'Evals', cost: 'Cost and speed' };
  C.overlay(`<section class="frame bp-preview" role="dialog" aria-modal="true" aria-label="Blueprint submission">
    <div class="tag">Blueprint · submission preview</div><h1>Show this design to Sam?</h1>
    <p>Only these choices and notes will be graded. Your written draft stays saved.</p>
    ${Object.entries(fields).filter(([key]) => d[key]).map(([key, title]) => `<h2>${title}</h2><div>${esc(d[key])}</div>`).join('')}
    <div class="row"><button class="btn" id="bp-confirm">Lock blueprint</button><button class="btn ghost" id="bp-back">Keep editing</button></div>
    </section>`, ov => {
    const back = $('#bp-back', ov); focus(back);
    back.onclick = () => { C.closeOverlay(); focus(C.dockBtns[0]); };
    $('#bp-confirm', ov).onclick = () => {
      if (C.R !== R || R.scr !== 'design' || R.designRoute !== 'board') return;
      R.design = d; C.closeOverlay(); confirm();
    };
  }, true);
}

const leads = {
  process: ['Walk through a case', 'Can you walk me through the last case you handled?'],
  delay: ['Find a bottleneck', 'Where does a case spend the most time waiting?'],
  error: ['Trace a mistake', 'What happened the last time something went wrong?'],
  measure: ['Check the baseline', 'How do you measure that today?'],
};
export function bindBrief(C) {
  const R = C.R, ask = $('blockquote', C.main);
  ask.insertAdjacentHTML('afterend', '<button class="eng-pin" data-mark-ask></button>');
  const mark = $('[data-mark-ask]', C.main);
  const draw = () => {
    mark.textContent = R.markedAsk ? '✓ Saved as a request · still to verify' : '+ Mark as the sponsor’s request';
    mark.setAttribute('aria-pressed', !!R.markedAsk);
  };
  mark.onclick = () => { R.markedAsk = !R.markedAsk; draw(); C.save(); };
  draw();
}

export function bindLeads(C) {
  const q = $('#q', C.main);
  if (!q) return;
  q.closest('.compose').insertAdjacentHTML('beforebegin', `<div class="eng-leads"><small>Try a question · edit before asking</small>
    ${Object.entries(leads).map(([id, [label]]) => `<button data-lead="${id}">${label}</button>`).join('')}</div>`);
  $$('[data-lead]', C.main).forEach(el => el.onclick = () => {
    if (q.disabled || C.busy) return;
    const text = leads[el.dataset.lead][1];
    if (q.value.trim() && !Object.values(leads).some(([, v]) => v === q.value)) {
      C.toast('Your question is still here. Clear it to try a suggestion.'); q.focus(); return;
    }
    q.value = text; q.dispatchEvent(new Event('input', { bubbles: true })); q.focus();
  });
}

// Evidence options only reference the public brief and actual conversations. Never inspect unseen facts.
function evidence(C) {
  const R = C.R, rows = {};
  for (const i of R.pins) {
    const line = R.log[i];
    if (line) rows['log-' + i] = firstName(person(C.sc, line.to).name) + ' · ' + line.a;
  }
  C.sc.brief.public_numbers.forEach((n, i) => { rows['brief-' + i] = 'Brief · ' + n; });
  if (R.markedAsk) rows.ask = 'Unverified request · ' + C.sc.brief.stated_ask;
  return rows;
}
function unit(t = '') {
  return /(\%|percent|days?|minutes?|hours?|seconds?|weeks?|months?|\$|dollars?)/i.exec(t)?.[0].toLowerCase().replace(/s$/, '').replace('percent', '%').replace('dollar', '$');
}
export function bindFrame(C) {
  const R = C.R, sources = evidence(C), p = R.problem;
  $('#f_problem', C.main).previousElementSibling.insertAdjacentHTML('beforebegin', `<section class="eng-box">
    ${menu('frame-source', 'Connect a source to your baseline', { '': 'Pinned answers and public numbers…', ...sources }, R.frameSource)}
    <div id="frame-check" role="status"></div></section>`);
  const check = () => {
    const source = sources[R.frameSource], baseline = p.base?.match(/[\d,.]+/)?.[0];
    const feedback = [];
    if (source) feedback.push(source);
    if (!source || R.frameSource === 'ask') feedback.push('The request is a claim. Which observation supports your baseline?');
    else if (baseline && !source.replaceAll(',', '').includes(baseline.replaceAll(',', ''))) feedback.push('That number is missing from your source. Mark it as an assumption or check the figure.');
    if (unit(p.base) && unit(p.target) && unit(p.base) !== unit(p.target)) feedback.push('Units differ. Compare the same measure over the same period.');
    $('#frame-check', C.main).textContent = feedback.join(' ');
  };
  $('#frame-source', C.main).onchange = e => { R.frameSource = e.target.value; C.save(); check(); };
  $('#card', C.main).addEventListener('input', check);
  check();
}

export function bindPlan(C, redraw) {
  const R = C.R, pl = R.plan;
  R.needs ||= {};
  const board = $('#board', C.main);
  board.insertAdjacentHTML('afterend', '<div class="eng-box" id="plan-test" role="status"></div>');
  const check = () => {
    const now = pl.parts.map((v, i) => v.trim() && pl.st[i] === 'Now' ? i : -1).filter(i => i >= 0);
    const blocked = now.find(i => R.needs[i] != null && !now.includes(R.needs[i]));
    const order = now.find(i => R.needs[i] >= i);
    const result = !now.length ? 'No work reaches the first release. Move a part to Now.' :
      blocked != null ? `Part ${blocked + 1} depends on part ${R.needs[blocked] + 1}, which is outside this release.` :
      order != null ? `Part ${order + 1} needs a later step first. Reorder the work or check for a loop.` :
      !pl.slice?.trim() ? 'What will the customer be able to do after these steps?' :
      'First release · ' + now.map(i => pl.parts[i]).join(' → ') + (pl.exit?.trim() ? ' → Check ' + pl.exit : ' · Add a measurable exit check.');
    $('#plan-test', C.main).textContent = result;
  };
  $$('.part', C.main).forEach((row, i) => {
    row.insertAdjacentHTML('beforeend', `<div class="eng-order"><label>Needs <select data-needs="${i}">
      <option value="">No dependency</option>${pl.parts.map((_, j) => i === j ? '' : `<option value="${j}"${R.needs[i] === j ? ' selected' : ''}>Part ${j + 1}</option>`).join('')}</select></label>
      <button data-up="${i}" aria-label="Move part ${i + 1} earlier"${i ? '' : ' disabled'}>↑</button>
      <button data-down="${i}" aria-label="Move part ${i + 1} later"${i < pl.parts.length - 1 ? '' : ' disabled'}>↓</button></div>`);
    const move = j => {
      const swap = k => k === i ? j : k === j ? i : k;
      for (const a of [pl.parts, pl.st]) [a[i], a[j]] = [a[j], a[i]];
      R.needs = Object.fromEntries(Object.entries(R.needs).map(([k, v]) => [swap(+k), swap(v)]));
      C.save(); C.render(); focus($('#pp' + j, C.main));
    };
    $('[data-up]', row).onclick = () => move(i - 1);
    $('[data-down]', row).onclick = () => move(i + 1);
    $('[data-needs]', row).onchange = e => {
      if (e.target.value) R.needs[i] = +e.target.value; else delete R.needs[i];
      C.save(); check();
    };
  });
  const card = $('#card', C.main);
  card.addEventListener('input', check); card.addEventListener('click', check);
  board.ondragstart = e => { if (e.target.dataset.note) e.dataTransfer.setData('text/plain', e.target.dataset.note); };
  board.ondragover = e => e.preventDefault();
  board.ondrop = e => {
    e.preventDefault();
    const i = e.dataTransfer.getData('text/plain'), column = e.target.closest('[data-column]');
    if (!column || !/^[0-4]$/.test(i)) return;
    pl.st[i] = column.dataset.column; C.save(); redraw(); C.render();
  };
  check();
}

export function bindReview(C) {
  const R = C.R, b = R.designRoute === 'board' && R.blueprint;
  const examples = casesFor(C.sc);
  R.checks ||= {};
  const panel = document.createElement('section'); panel.className = 'frame eng-practice';
  $('#dlgbox', C.main).after(panel);
  const draw = () => {
    const selected = R.checkSample || 'normal', call = R.checks[selected];
    const correct = selected === 'normal' ? 'release' : 'hold';
    const decision = call === 'hold' ? 'hold' : 'release';
    const mark = decision === correct ? 'Correct call.' : correct === 'hold' ? 'False negative. A risky case would slip through.' : 'False positive. A valid case would wait.';
    const score = Object.keys(R.checks).length;
    const observed = call && b ? run(b.nodes, selected) : null;
    panel.innerHTML = `<div class="tag">Test set · ${score} / 5 labeled · practice</div>
      <p>Release complete cases only. Hold anything missing, disputed, untrusted or refused.</p>
      <div class="eng-leads">${Object.entries(examples).map(([id, text]) => `<button data-check-case="${id}" aria-pressed="${selected === id}">${R.checks[id] ? '✓ ' : ''}${esc(text)}</button>`).join('')}</div>
      <div class="eng-switch"><button data-call="release" aria-pressed="${call === 'release'}">Release</button><button data-call="hold" aria-pressed="${call === 'hold'}">Hold</button></div>
      <div id="case-feedback" role="status">${call ? mark : 'Choose the expected outcome.'} ${observed ? 'On your board · ' + esc(observed.message) : ''}</div>`;
    $$('[data-check-case]', panel).forEach(el => el.onclick = () => { R.checkSample = el.dataset.checkCase; C.save(); draw(); focus($('[data-check-case][aria-pressed=true]', panel)); });
    $$('[data-call]', panel).forEach(el => el.onclick = () => { R.checks[selected] = el.dataset.call; C.save(); draw(); focus($('[data-call][aria-pressed=true]', panel)); });
  };
  draw();
}

export function bindExec(C) {
  const R = C.R, rows = evidence(C);
  const options = { pilot: ['Pilot', 'What would make you stop the pilot?'], hold: ['Hold', 'What evidence would change your mind?'], ship: ['Roll out', 'Who takes responsibility if a case goes wrong?'] };
  const field = $('#xa', C.main);
  field.previousElementSibling.insertAdjacentHTML('beforebegin', `<div class="eng-box">
    ${menu('exec-source', 'Choose evidence to bring into the room', { '': 'Select a source…', ...rows }, R.execSource || R.frameSource)}
    <div class="eng-leads">${Object.entries(options).map(([id, [label]]) => `<button data-recommend="${id}">${label}</button>`).join('')}</div>
    <div id="exec-coach" role="status"></div></div>`);
  const draw = () => {
    const source = rows[$('#exec-source', C.main).value];
    $$('[data-recommend]', C.main).forEach(el => el.setAttribute('aria-pressed', R.recommend === el.dataset.recommend));
    $('#exec-coach', C.main).textContent = [source, R.recommend && 'Rehearse the objection · ' + options[R.recommend][1], 'Only your spoken answer below counts.'].filter(Boolean).join(' ');
  };
  $('#exec-source', C.main).onchange = e => { R.execSource = e.target.value; C.save(); draw(); };
  $$('[data-recommend]', C.main).forEach(el => el.onclick = () => { R.recommend = el.dataset.recommend; C.save(); draw(); });
  draw();
}
