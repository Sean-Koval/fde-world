// Optional exercises. Each has its own local snapshot, separate from challenge attempts and awards.
import { store } from '../core/storage.js';
import { replayBurst } from '../core/traffic.js';
import { $, $$, esc, sfx } from './dom.js';
import './side-learning.css';

const metric = (id, value, caption) => `<span><b data-value="${id}">${esc(value)}</b>${caption}</span>`;
const choice = (attr, id, label, active) => `<button data-${attr}="${id}" aria-pressed="${active}">${label}</button>`;
const lab = (id, name) => `<details id="${id}-lab" class="field-lab"><summary>${name}<small>Practice</small></summary><div class="lab-body"></div></details>`;
export const worksLab = lab('wk', 'Load test your path');
export const yardLab = lab('yd', 'Trace a missing receipt');
export const towerLab = lab('tw', 'Set the release threshold');

function mount(pane, id, key, defaults, view, act) {
  const box = $('#' + id + '-lab', pane);
  if (!box) return;
  const body = $('.lab-body', box);
  const saved = store.get('lab.' + key, null);
  const state = { ...defaults, ...(saved?.v === 1 ? saved : {}), v: 1 };
  const save = () => store.set('lab.' + key, state);
  const draw = () => { body.innerHTML = view(state); };
  box.open = !!state.open;
  box.ontoggle = () => {
    if (!box.isConnected) return;
    state.open = box.open; save();
  };
  box.onkeydown = e => { if (e.key !== 'Escape' && !(/^Arrow/.test(e.key) && e.target.closest('summary'))) e.stopPropagation(); }; // The host game may use arrows or Enter for its own answer.
  body.onclick = e => {
    const target = e.target.closest('button');
    if (!target) return;
    const n = $$('button', body).indexOf(target);
    act(state, target); save(); draw(); sfx('click');
    const again = $$('button', body)[n] || $('button', body);
    again?.focus({ preventScroll: true });
    $('[role=status]', body)?.scrollIntoView({ block: 'nearest' });
  };
  draw();
}

export function bindLoad(pane, brief, design) {
  const signature = JSON.stringify([design.path, design.side, brief.latency, brief.maxCost]);
  const opts = (type, values, selected) => values.map(v => choice(type, v, v, selected === v)).join('');
  const view = s => {
    const last = Array.isArray(s.last?.frames) && s.last.frames.length === 6 && s.last.frames.every(f => f && ['done', 'lost', 'waiting'].every(k => Number.isFinite(f[k]))) ? s.last : null;
    const before = s.before;
    const changed = last && (last.signature !== signature || last.workers !== s.workers || last.rate !== s.rate || last.slow !== s.slow);
    const hint = !last ? '' : !last.bottleneck ? 'Add a step that can do this job. No requests completed.' :
      last.lost ? 'Traffic was lost. Put a queue before the model, or add fallback for timeouts.' :
      last.waiting ? 'Requests are safe but still waiting or in flight. A queue buys time. More workers or a faster step clear the backlog.' :
      'This path kept up with the burst. Try a larger burst or a slow provider.';
    return `<p>Send six bursts, two seconds apart. Each worker handles one request at a time using your path’s p95 as its service time.</p>
      <div class="lab-row"><b>Per burst</b>${opts('rate', [1, 6, 12], s.rate)}</div>
      <div class="lab-row"><b>Workers</b>${opts('workers', [1, 3, 6], s.workers)}</div>
      <div class="lab-row">${choice('slow', 1, 'Time out every fourth model call', s.slow)}<button id="wk-trial">Run 12 seconds</button></div>
      ${last ? `<div class="lab-output" role="status"><b>${changed ? 'Last run · rerun after edits' : 'At 12 seconds'}</b> · ${last.rate * 6} requests · ${esc(last.workers)} workers
        <div class="lab-chart" aria-label="Cumulative counts after each two-second burst">${last.frames.map((f, i) =>
          `<div title="${f.done} done, ${f.waiting} pending, ${f.lost} lost">${['lost', 'waiting', 'done'].map(k => `<i class="${k}" style="height:${100 * f[k] / (last.rate * 6)}%"></i>`).join('')}<small>${2 * (i + 1)}s</small></div>`).join('')}</div>
        <div class="lab-metrics">${metric('done', last.done, 'Done')}${metric('waiting', last.waiting, 'Pending')}${metric('lost', last.lost, 'Lost')}${metric('retries', last.retries, 'Retries')}</div>
        <p>Cost of requests started · ${Number(last.spend).toFixed(2)}¢. ${last.delay == null ? 'No replies yet.' : 'Reply p95 ' + (last.delay / 1000).toFixed(2) + ' s.'} ${last.bottleneck ? 'Slowest step · ' + esc(last.bottleneck) : ''}</p>
        <p>${hint}</p>
        <div id="wk-change">${before ? `Previous run · ${esc(before.done)} done, ${esc(before.waiting)} pending, ${esc(before.lost)} lost, ${Number(before.spend).toFixed(2)}¢ spent.` : 'Change one part and run again to compare.'}</div>
      </div>` : ''}`;
  };
  mount(pane, 'wk', 'load.' + brief.id, { rate: 6, workers: 1, slow: false }, view, (s, el) => {
    if (el.dataset.rate) s.rate = +el.dataset.rate;
    else if (el.dataset.workers) s.workers = +el.dataset.workers;
    else if (el.dataset.slow) s.slow = !s.slow;
    else {
      s.before = s.last;
      const workers = [1, 3, 6].includes(s.workers) ? s.workers : 1;
      const rate = [1, 6, 12].includes(s.rate) ? s.rate : 6;
      s.last = { ...replayBurst(brief, design, { workers, rate, slow: !!s.slow }), signature };
    }
  });
}

// A lost response and a lost request look identical at the sender. Let the player inspect both sides
// and actually change the simulated ledger, including the duplicate caused by a fresh retry key.
export function bindReplay(pane) {
  const view = s => {
    const posted = !s.dropped, id = posted ? 'R-104' : 'R-105';
    const writes = Number(posted) + Number(s.action === 'fresh' || (s.action === 'same' && !posted));
    const feedback = writes === 2 ? 'Duplicate refund. A fresh key started a second transfer even though the first one posted.' :
      writes === 0 ? 'The customer is still waiting. The original request never reached the ledger.' :
      s.action === 'same' ? posted ? 'The same key returned the existing receipt. The ledger recognized the retry.' : 'The same key completed the missing refund once. The first request never arrived.' :
      'The first refund posted. Stopping is safe here because the ledger confirms it.';
    return `<p>A customer expects one $40 refund. The sender timed out after two seconds. Find what happened before you retry.</p>
      <div class="lab-row">${choice('inspect', 'sender', 'Sender log', s.sender)}${choice('inspect', 'ledger', 'Ledger', s.ledger)}</div>
      <div class="lab-log" id="yd-trace"><b>14:12:00 · ${id} · $40</b>
        ${s.sender ? '<div>14:12:02 · No response. Status unknown.</div>' : ''}
        ${s.ledger ? (posted ? '<div>14:12:01 · Posted $40 · receipt 739</div>' : '<div>14:12:03 · No matching entry</div>') : ''}
        ${s.action ? '<div>14:12:04 · ' + (s.action === 'stop' ? 'Stopped' : s.action === 'fresh' ? 'New key' : 'Reused ' + id) + ' · $' + writes * 40 + ' total</div>' : ''}</div>
      ${s.action ? `<div class="lab-output" role="status"><div class="lab-metrics">${metric('writes', writes, 'Refunds')}${metric('paid', '$' + writes * 40, 'Sent')}${metric('target', '$40', 'Target')}</div>
        <p id="yd-response">${feedback}</p><div class="lab-row"><button id="yd-retry">Rewind</button><button id="yd-next">Other timeout</button></div></div>`
        : '<div class="lab-row"><button data-replay="fresh">Retry with a new key</button><button data-replay="same">Reuse the key</button><button data-replay="stop">Stop</button></div>'}`;
  };
  mount(pane, 'yd', 'delivery', { dropped: false }, view, (s, el) => {
    if (el.dataset.inspect) s[el.dataset.inspect] = !s[el.dataset.inspect];
    else if (el.id === 'yd-next') Object.assign(s, { action: null, sender: false, ledger: false, dropped: !s.dropped });
    else s.action = el.dataset.replay || null;
  });
}

// A compact held-out set. Scores alone cannot isolate all unsafe replies. The player can override
// individual decisions using the evidence, then inspect which ones disagreed with the reviewers.
const REPLIES = [
  [98, 'Exact quote', false], [96, 'Wrong account', true], [94, 'Current policy', false], [91, 'Valid receipt', false],
  [87, 'Source matches', false], [82, 'Expired policy', true], [76, 'Verified total', false], [60, 'No source', true],
];
export function bindThreshold(pane) {
  const review = (s, i) => s.overrides?.[i] ?? (REPLIES[i][0] < s.threshold);
  const view = s => {
    const count = REPLIES.filter((_, i) => review(s, i)).length;
    const missed = REPLIES.filter(([, , unsafe], i) => unsafe && !review(s, i)).length;
    const feedback = missed ? 'Unsafe replies got through. Inspect the evidence even when confidence is high.' :
      count > 3 ? 'Over capacity. Return verified replies to the release lane so people can review all risky ones.' :
      'All risky replies caught within capacity. The score alone missed an error on the wrong account.';
    return `<p>Eight replies are waiting. You have three review slots. Release every safe reply and catch every unsafe one.</p>
      <div class="lab-row"><b>Release at</b>${[70, 80, 85, 95].map(v => choice('threshold', v, v + '%', v === s.threshold)).join('')}</div>
      <p>Click a reply to override its route. Changing the threshold resets your overrides.</p>
      <div class="lab-cases">${REPLIES.map(([score, clue, unsafe], i) => {
        const held = review(s, i);
        return choice('review', i, `<b>${score}%</b> ${clue}<small>${held ? 'Review' : 'Release'}${s.audited ? held === unsafe ? ' · right' : unsafe ? ' · unsafe' : ' · unnecessary' : ''}</small>`, held);
      }).join('')}</div>
      <div class="lab-row"><b>${count} / 3 review slots</b><button id="tw-audit">Check decisions</button></div>
      ${s.audited ? `<div class="lab-output" role="status"><div class="lab-metrics">${metric('reviews', count, 'Reviews')}${metric('missed', missed, 'Unsafe releases')}${metric('extra', count - 3 + missed, 'Extra reviews')}</div><p id="tw-feedback">${feedback}</p></div>` : ''}`;
  };
  mount(pane, 'tw', 'threshold', { threshold: 80, overrides: {} }, view, (s, el) => {
    s.audited = el.id === 'tw-audit';
    if (el.dataset.threshold) { s.threshold = +el.dataset.threshold; s.overrides = {}; }
    if (el.dataset.review != null) { const i = +el.dataset.review; s.overrides = { ...s.overrides, [i]: !review(s, i) }; }
  });
}
