// The sheet a shop's keeper opens in Harbor Park (bus 'hud:visit' { id }): one small problem, a few taps, what came of it and
// one rule to keep. Practice only. The problems and what counts as right: core/visits.js. The shops: scenes/room-shops.js.
import './visit.css';
import { bus } from '../bus.js';
import { esc } from '../core/text.js';
import { shuffled, newSeed } from '../core/side.js';
import { VISITS, BUCKETS, ASKS, judge, solved, nextCase, loadVisits, keepsakes } from '../core/visits.js';
import { rng } from '../core/side.js';
import { faceOf } from './side.js';
import { $, $$, sfx, icon, toast } from './dom.js';

const fresh = (id, after) => { const c = nextCase(id, after), r = rng(newSeed()), n = { ask: c.qs, count: c.rows, cut: c.parts, trade: c.say }[VISITS[id].kind].length; return { id, c, order: shuffled(r, [...Array(n).keys()]), asked: [], put: [], out: null, step: 0 }; };
export function openVisit(C, { id } = {}) {
  if (!VISITS[id]) return;
  if (!C.visit || C.visit.id !== id || C.visit.out) C.visit = fresh(id, C.visit?.id === id ? C.visit.c.id : null);
  draw(C);
}
const face = (v, mood) => faceOf(v.who.id, v.who.role, v.who.seed, mood, v.who.name);
const says = (v, text, mood = 'talk') => `<div class="hv-says">${face(v, mood)}<p><b>${esc(v.who.name)}</b>${esc(text)}</p></div>`;
const pick = (i, k, html, o = {}) => `<button type="button" class="hv-opt${o.cls ? ' ' + o.cls : ''}" data-pick="${i}"${o.off ? ' disabled' : ''}${o.on == null ? '' : ` aria-pressed="${!!o.on}"`}><kbd>${k}</kbd><span>${html}</span></button>`;

/* ---------- the four kinds: each gives its page while you play, and says when it is ready ---------- */
const KINDS = {
  ask(s, v) {
    const c = s.c, left = ASKS - s.asked.length;
    const talk = s.asked.map(i => `<div class="hv-you">${esc(c.qs[i].q)}</div>${says(v, c.qs[i].a, 'neutral')}`).join('');
    if (left) return `${talk}<h3>Ask ${left === ASKS ? 'two questions' : 'one more'}</h3><div class="hv-opts">${s.order.filter(i => !s.asked.includes(i)).map((i, k) => pick(i, k + 1, esc(c.qs[i].q))).join('')}</div>`;
    return `${talk}<h3>So what is really going on?</h3><div class="hv-opts">${c.names.map((t, i) => pick(i, i + 1, esc(t))).join('')}</div>`;
  },
  count(s, v) {
    const c = s.c; void v;
    if (s.row == null) return `<h3>Which number tells you?</h3><div class="hv-board" role="group" aria-label="The board"><div class="hv-hd"><span></span><b>Before</b><b>Now</b></div>${s.order.map((i, k) => `<button type="button" class="hv-row" data-pick="${i}"><kbd>${k + 1}</kbd><span>${esc(c.rows[i].n)}</span><b>${esc(c.rows[i].b)}</b><b>${esc(c.rows[i].a)}</b></button>`).join('')}</div>`;
    const r = c.rows[s.row]; return `<div class="hv-board"><div class="hv-hd"><span></span><b>Before</b><b>Now</b></div><div class="hv-row on"><kbd>${icon('chart')}</kbd><span>${esc(r.n)}</span><b>${esc(r.b)}</b><b>${esc(r.a)}</b></div></div><h3>What do you tell ${esc(v.who.name.split(' ')[0])}?</h3><div class="hv-opts">${c.next.map((t, i) => pick(i, i + 1, esc(t))).join('')}</div>`;
  },
  cut(s) {
    const c = s.c, n = s.put.filter(b => b === 'week').length, all = c.parts.every((_, i) => s.put[i]);
    return `<p class="hv-goal">${icon('target')}<span>${esc(c.goal)}</span></p><div class="hv-parts">${s.order.map(i => `<div class="hv-part${s.put[i] ? ' put' : ''}" data-part="${i}"><span id="vsP${i}">${esc(c.parts[i].t)}</span><div class="ui-seg" role="radiogroup" aria-labelledby="vsP${i}">${BUCKETS.map(([b, l]) => `<button type="button" role="radio" aria-checked="${s.put[i] === b}" data-put="${b}"${b === 'week' && n >= c.room && s.put[i] !== 'week' ? ' disabled' : ''}>${l}</button>`).join('')}</div></div>`).join('')}</div>
      <div class="hv-foot"><span class="mute sm">${n} of ${c.room} places taken this week</span><button type="button" class="btn" data-go${all ? '' : ' disabled'}>That\'s the plan</button></div>`;
  },
  trade(s) { return `<h3>What should the answer be?</h3><div class="hv-opts">${s.order.map((i, k) => pick(i, k + 1, `"${esc(s.c.say[i].t)}"`)).join('')}</div>`; },
};
/* ---------- what came of it ---------- */
function outcome(s, v) {
  const c = s.c, o = s.out; let head, body = '';
  if (v.kind === 'ask') { head = o.ok ? (o.seen === ASKS ? 'That\'s it, and both questions helped' : 'That\'s it') : o.right ? 'Right, but you guessed' : 'Not quite';
    body = `<p>${o.right ? '' : `<b>${esc(c.names[c.real])}.</b> `}${esc(c.why)}</p>${o.right && !o.seen ? '<p>Neither answer pointed that way, so you couldn\'t have shown it to anyone.</p>' : ''}${o.seen < ASKS ? `<p class="mute">Worth asking: ${c.qs.filter((q, i) => q.key && !s.asked.includes(i)).map(q => `"${esc(q.q)}"`).join(' and ')}</p>` : ''}`; }
  if (v.kind === 'count') { const y = c.rows.find(r => r.yes); head = o.ok ? 'That\'s the number, and that\'s what it says' : o.right ? 'Right number, wrong turn' : 'That number can\'t tell you';
    body = `${o.right ? '' : `<p>${esc(c.rows[s.row].no)}</p>`}<div class="hv-board"><div class="hv-hd"><span></span><b>Before</b><b>Now</b></div><div class="hv-row on"><kbd>${icon('good')}</kbd><span>${esc(y.n)}</span><b>${esc(y.b)}</b><b>${esc(y.a)}</b></div></div><p>${esc(c.why)}</p><p><b>${esc(c.next[c.act])}.</b> ${esc(c.actWhy)}</p>`; }
  if (v.kind === 'cut') { head = o.ok ? 'A plan that fits the week' : `${c.parts.length - o.wrong.length} of ${c.parts.length} where they belong`; const L = Object.fromEntries(BUCKETS);
    body = `<ul class="hv-list">${s.order.map(i => { const bad = o.wrong.includes(i), q = c.parts[i]; return `<li class="${bad ? 'no' : 'ok'}">${icon(bad ? 'bad' : 'good')}<span><b>${esc(q.t)}</b> <em>${L[s.put[i]]}${bad ? `, better: ${q.to.map(b => L[b].toLowerCase()).join(' or ')}` : ''}</em><br>${esc(q.y)}</span></li>`; }).join('')}</ul>`; }
  if (v.kind === 'trade') { head = o.ok ? 'That works' : 'It could go better'; const y = c.say.find(q => q.yes); body = `<p>${esc(c.say[s.say].r)}</p>${o.ok ? '' : `<p><b>Try:</b> "${esc(y.t)}" ${esc(y.r)}</p>`}<p>${esc(c.why)}</p>`; }
  const n = loadVisits()[s.id].length, all = v.cases.length;
  return `<div class="hv-out ${o.ok ? 'ok' : 'no'}"><h3>${esc(head)}</h3>${body}<p class="hv-rule">${icon('bulb')}<span>${esc(c.rule)}</span></p></div>
    ${s.gift ? `<div class="hv-gift">${face(v, 'happy')}<p>${esc(v.thanks)}<small>You get ${esc(s.gift)}. It\'s on the shelf at your place, Number 4 on the Hill.</small></p></div>` : ''}
    <div class="hv-foot"><span class="mute sm">${n} of ${all} solved here. For practice, not for your record.</span><span class="hv-btns">${o.ok ? '' : '<button type="button" class="btn ghost" data-again>Try it again</button>'}<button type="button" class="btn${o.ok || n < all ? '' : ' ghost'}" data-next>Another one</button><button type="button" class="btn ghost" data-bye>Back to the shop</button></span></div>`;
}
function draw(C, focus) {
  const s = C.visit, v = VISITS[s.id];
  C.openSheet('visit', v.place, `<div class="hv"><div class="hv-kick">${esc(v.skill)}</div>${says(v, s.c.says)}${s.out ? outcome(s, v) : KINDS[v.kind](s, v)}</div>`, pane => {
    pane.classList.add('hv-pane'); const key = `${s.c.id}${s.asked.length}${s.row}${!!s.out}`; if (s.was !== key) { const at = s.was != null && $(s.out ? '.hv-out' : 'h3:last-of-type', pane); s.was = key; if (at) at.scrollIntoView({ block: s.out ? 'start' : 'nearest' }); }
    $$('[data-pick]', pane).forEach(b => b.onclick = () => choose(C, +b.dataset.pick));
    $$('[data-part] [data-put]', pane).forEach(b => b.onclick = () => { const i = +b.closest('[data-part]').dataset.part, q = b.dataset.put; s.put[i] = s.put[i] === q ? null : q; sfx('click'); draw(C, `[data-part="${i}"] [data-put="${q}"]`); });
    $$('.ui-seg', pane).forEach(g => g.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const l = $$('button:not(:disabled)', g), n = l[(l.indexOf(document.activeElement) + d + l.length) % l.length]; e.preventDefault(); n?.focus(); });
    const go = $('[data-go]', pane); if (go) go.onclick = () => finish(C, { put: s.put });
    const on = (q, f) => { const b = $(q, pane); if (b) b.onclick = () => { sfx('click'); f(); }; };
    on('[data-again]', () => { C.visit = { ...fresh(s.id), c: s.c }; C.visit.order = shuffled(rng(newSeed()), s.order); draw(C, '[data-pick], [data-put]'); }); on('[data-next]', () => { C.visit = fresh(s.id, s.c.id); draw(C, '[data-pick], [data-put]'); }); on('[data-bye]', () => C.closeSheet());
    // 1 to 4 pick from the list
    pane.onkeydown = e => { if (e.ctrlKey || e.metaKey || e.altKey || !/^[1-4]$/.test(e.key)) return; const b = $$('[data-pick]', pane)[+e.key - 1]; if (b) { e.preventDefault(); e.stopPropagation(); b.click(); } };
    if (focus) try { $(focus, pane)?.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
  });
}
function choose(C, i) {
  const s = C.visit, k = VISITS[s.id].kind; if (s.out) return;
  if (k === 'ask' && s.asked.length < ASKS) { s.asked.push(i); sfx('paper'); draw(C, '[data-pick]'); return; }
  if (k === 'ask') { s.name = i; finish(C, { asked: s.asked, name: i }); return; }
  if (k === 'count' && s.row == null) { s.row = i; sfx('paper'); draw(C, '[data-pick]'); return; }
  if (k === 'count') { s.act = i; finish(C, { row: s.row, act: i }); return; }
  if (k === 'trade') { s.say = i; finish(C, { say: i }); }
}
function finish(C, p) {
  const s = C.visit; s.out = judge(s.id, s.c, p); sfx(s.out.ok ? 'success' : 'paper');
  if (s.out.ok) { const r = solved(s.id, s.c.id); if (r.first) s.gift = VISITS[s.id].keep.name; if (r.all) toast(C.root, `Everything solved at ${VISITS[s.id].place}. A gold plate goes under your keepsake.`); bus.emit('houses:progress', { id: s.id }); }
  draw(C, '[data-next]');
}
if (typeof window !== 'undefined') window.__visits = { VISITS, keepsakes, loadVisits }; // tests/world/houses.mjs plays them through
