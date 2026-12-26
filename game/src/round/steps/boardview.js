// The whiteboard: draw a system from pieces and arrows, drag it about, and watch a case walk through it. Shared by the
// design step, Sam's review, the debrief and Blueprint Works. Everything works by mouse, touch and keyboard.
// The model is core/steps/board.js; see docs/DESIGN_BOARD.md for the interface.
import { uiK, pointOf } from '../../ui/scale.js';
import './board.css';
import { esc } from '../../core/text.js';
import { calmMotion } from '../../core/settings.js';
import { $, $$, sfx } from '../dom.js';
import { BW, BH, NW, NH, TW, KINDS, WHOS, MAX_NODES, addNode, addEdge, setWho, removePiece, nodeOf, tidy, tallSpot, costOf, usd } from '../../core/steps/board.js';

const PALETTE = [['in', null, 'Comes in', 'What starts it'], ['step', 'rules', 'Rules or code', 'Same facts, same result'], ['step', 'model', 'Model', 'Reads, writes, suggests'], ['step', 'person', 'Person', 'Decides or checks'], ['sys', null, 'Their system', 'Where records live'], ['out', null, 'Goes out', 'What someone gets']];
const HINT = { in: 'What arrives, and from whom?', rules: 'What does it check or do?', model: 'What does it read, and what does it give back?', person: 'Who, and what do they decide?', sys: 'Which system of theirs?', out: 'What goes out, and to whom?' };
const kindOf = n => (n.k === 'step' ? n.who || 'none' : n.k), label = n => (n.k === 'step' ? WHOS[n.who] || 'Step' : KINDS[n.k]);
const touch = () => { try { return matchMedia('(pointer: coarse)').matches; } catch (e) { return false; } };
const wide = () => { try { return matchMedia('(min-width: 900px)').matches; } catch (e) { return true; } };

export function mountBoard(el, o) {
  const b = o.board, ro = !!o.readOnly; let sel = null, last = null, join = null, undo = [], lastEdit = '', dead = false, scale = 1, badge = null, playing = 0;
  const tall = !(o.wide ?? wide()), X = tall ? 'tx' : 'x', Y = tall ? 'ty' : 'y', W = tall ? TW : BW;
  if (b.nodes.some(n => n[X] === undefined)) { if (tall) { if (b.nodes.every(n => n.tx === undefined)) tidy(b, true); else b.nodes.forEach((n, i) => { if (n.tx === undefined) Object.assign(n, tallSpot(b, i ? b.nodes[i - 1].id : null)); }); } else tidy(b); }
  el.classList.add('bd'); el.classList.toggle('tall', tall); el.classList.toggle('ro', ro);
  el.innerHTML = `${ro ? '' : `<div class="bd-pal" role="toolbar" aria-label="Pieces to add">${PALETTE.filter(p => !o.palette || o.palette.includes(p[1] || p[0])).map(([k, w, t, s]) => `<button type="button" class="bd-add k-${w || k}" data-k="${k}" data-w="${w || ''}" title="${esc(s)}"><i aria-hidden="true"></i><span>${esc(t)}</span></button>`).join('')}
      <span class="bd-tools"><button type="button" class="bd-t" data-t="undo" title="Undo">Undo</button><button type="button" class="bd-t" data-t="tidy" title="Line the pieces up">Tidy up</button></span></div>`}
    <div class="bd-mid"><div class="bd-scroll"><div class="bd-surf"><svg class="bd-svg" aria-hidden="true"><defs>${['a', 'f', 'r', 'h'].map(m => `<marker id="bdm-${m}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M0,1 L9,5 L0,9 z" class="m-${m}"/></marker>`).join('')}</defs><g class="bd-lines"></g><path class="bd-draft" d=""/></svg><div class="bd-nodes"></div><div class="bd-tok" hidden></div></div>${ro ? '' : '<div class="bd-tip"></div>'}</div>
    ${ro ? '' : '<div class="bd-insp" aria-live="off"></div>'}</div><div class="sr" role="status" aria-live="polite" id="bdSay"></div>`;
  const surf = $('.bd-surf', el), nodesEl = $('.bd-nodes', el), lines = $('.bd-lines', el), insp = $('.bd-insp', el), scr = $('.bd-scroll', el), tok = $('.bd-tok', el);
  const say = t => { const s = $('#bdSay', el); if (s) s.textContent = t; };
  const change = what => { delete b.src; o.onChange && o.onChange(b, what); };
  const snap = key => { if (key && key === lastEdit) return; lastEdit = key || ''; undo.push(JSON.stringify({ nodes: b.nodes, edges: b.edges, n: b.n })); if (undo.length > 40) undo.shift(); };
  const height = () => { const low = Math.max(0, ...b.nodes.map(n => (n[Y] || 0) + NH)); return tall ? Math.max(430, low + 60) : Math.min(BH, Math.max(ro ? 200 : 430, low + (ro ? 28 : 70))); };

  /* ---- drawing ---- */
  function fit() { if (dead) return; const w = scr.clientWidth || W, h = height(), byW = w / W, room = o.maxH && !tall ? o.maxH() : 1e6; scale = Math.max(tall ? 0.8 : 0.5, Math.min(o.maxScale || 1.35, byW, Math.max(0.55, room / h))); surf.style.width = W + 'px'; surf.style.height = h + 'px'; surf.style.transform = `scale(${scale})`; scr.style.height = Math.ceil(h * scale) + 'px'; surf.style.marginLeft = Math.max(0, (w - W * scale) / 2) + 'px'; }
  function draw() {
    nodesEl.innerHTML = b.nodes.map(n => { const t = String(n.t || '').trim(), extra = n.who === 'model' ? `${n.loop ? '<b class="bd-loop" title="Picks its own next look-up">loops</b>' : ''}` : '';
      return `<div class="bd-n k-${kindOf(n)}${sel === n.id ? ' sel' : ''}${t ? '' : ' blank'}${String(n.fail || '').trim() ? ' has-fail' : ''}" data-id="${n.id}" style="left:${n[X]}px;top:${n[Y]}px" role="button" tabindex="0" aria-label="${esc(label(n))}: ${esc(t || 'no words yet')}${b.edges.filter(e => e.a === n.id).length ? '. Goes to ' + esc(b.edges.filter(e => e.a === n.id).map(e => (nodeOf(b, e.b).t || KINDS[nodeOf(b, e.b).k])).join(', ')) : ''}"><span class="bd-k">${esc(label(n))}${extra}</span><span class="bd-x">${esc(t || (ro ? '' : 'Say what happens'))}</span>${ro ? '' : '<i class="bd-h" title="Drag to where it goes next"></i>'}</div>`; }).join('');
    drawLines(); fit();
  }
  const box = n => ({ x: n[X], y: n[Y], cx: n[X] + NW / 2, cy: n[Y] + NH / 2 });
  // Where a line from one piece's middle to another's leaves the edge of the box.
  function port(p, q) { const dx = q.cx - p.cx, dy = q.cy - p.cy, s = Math.min(dx ? (NW / 2 + 3) / Math.abs(dx) : 9, dy ? (NH / 2 + 3) / Math.abs(dy) : 9); return [p.cx + dx * s, p.cy + dy * s]; }
  function geom(e) {
    const A = box(nodeOf(b, e.a)), B = box(nodeOf(b, e.b)), back = b.edges.some(q => q.a === e.b && q.b === e.a), twin = b.edges.some(q => q !== e && q.a === e.a && q.b === e.b), [x1, y1] = port(A, B), [x2, y2] = port(B, A), mx = (x1 + x2) / 2, my = (y1 + y2) / 2, d = Math.hypot(x2 - x1, y2 - y1) || 1;
    // A line that would cross another piece bows round it.
    const cross = b.nodes.some(n => n.id !== e.a && n.id !== e.b && near(n, x1, y1, x2, y2)), bow = (cross ? Math.min(96, 40 + d * 0.16) : back ? 22 : 0) + (twin ? (e.f ? 34 : -16) : 0), nx = -(y2 - y1) / d, ny = (x2 - x1) / d, cx = mx + nx * bow, cy = my + ny * bow;
    return { d: `M${x1.toFixed(1)},${y1.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`, lx: mx + nx * bow / 2, ly: my + ny * bow / 2, at: t => [(1 - t) * (1 - t) * x1 + 2 * t * (1 - t) * cx + t * t * x2, (1 - t) * (1 - t) * y1 + 2 * t * (1 - t) * cy + t * t * y2], len: d, flat: Math.abs(x2 - x1) > Math.abs(y2 - y1) * 1.5 };
  }
  const near = (n, x1, y1, x2, y2) => { for (let k = 1; k < 12; k++) { const x = x1 + (x2 - x1) * k / 12, y = y1 + (y2 - y1) * k / 12; if (x > n[X] - 4 && x < n[X] + NW + 4 && y > n[Y] - 4 && y < n[Y] + NH + 4) return true; } return false; };
  // Slide each arrow's words along it to the first spot clear of the pieces and of other words. On a phone, words with
  // no clear spot become a number on the arrow, and the key under the board says them.
  function settle() {
    const all = $$('.bd-l', surf), size = all.map(l => [l.offsetWidth, l.offsetHeight]), put = [], keys = [], tallOf = {};
    $$('.bd-n', nodesEl).forEach(x => { tallOf[x.dataset.id] = x.offsetHeight; });
    const over = (x, y, w, h) => { let s = 0; for (const [X0, Y0, X1, Y1] of [...b.nodes.map(n => [n[X], n[Y], n[X] + NW, n[Y] + (tallOf[n.id] || NH)]), ...put]) s += Math.max(0, Math.min(x + w / 2, X1) - Math.max(x - w / 2, X0)) * Math.max(0, Math.min(y + h / 2, Y1) - Math.max(y - h / 2, Y0)); return s; };
    const spot = (g, w, h) => { let best = null; for (const t of [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74, 0.18, 0.82]) { let [x, y] = g.at(t); x = Math.max(w / 2 + 2, Math.min(W - w / 2 - 2, x)); y = Math.max(h / 2 + 2, y); const s = over(x, y, w, h); if (!best || s < best.s - 1) best = { x, y, s }; if (s < 1) break; } return best; };
    all.forEach((l, i) => {
      const e = b.edges.find(q => q.id === l.dataset.e); let [w, h] = size[i]; if (!e || !w) return; const g = geom(e); let p = spot(g, w, h);
      if (tall && !l.classList.contains('dot') && p.s > w * h * 0.12) { keys.push(l); l.setAttribute('aria-label', l.textContent); l.textContent = ''; l.classList.add('num'); w = h = 22; p = spot(g, w, h); }
      l.style.left = p.x + 'px'; l.style.top = p.y + 'px'; put.push([p.x - w / 2, p.y - h / 2, p.x + w / 2, p.y + h / 2]);
    });
    keys.sort((p, q) => parseFloat(p.style.top) - parseFloat(q.style.top)).forEach((l, i) => { l.textContent = i + 1; });
    if (tall) { let k = $('.bd-key', el); if (!k) { k = document.createElement('ol'); k.className = 'bd-key'; scr.after(k); } k.hidden = !keys.length; k.innerHTML = keys.map(l => `<li>${esc(l.getAttribute('aria-label'))}</li>`).join(''); }
  }
  function drawLines() {
    lines.innerHTML = b.edges.map(e => { const g = geom(e), sys = nodeOf(b, e.b).k === 'sys', m = e.f ? 'f' : sys ? 'r' : 'a', cls = `bd-e${e.f ? ' fail' : ''}${sys ? ' sys' : ''}${sys && !e.v ? ' ask' : ''}${sel === e.id ? ' sel' : ''}`;
      return `<g class="${cls}" data-e="${e.id}"><path class="hit" d="${g.d}"/><path class="ln" d="${g.d}" ${sys && e.v === 'reads' ? `marker-start="url(#bdm-${m})"` : `marker-end="url(#bdm-${m})"`}/></g>`; }).join('');
    $$('.bd-l', surf).forEach(x => x.remove());
    for (const e of b.edges) { const sys = nodeOf(b, e.b).k === 'sys', t = [sys ? e.v || (ro ? '' : 'reads or changes?') : '', e.l, e.f && !e.l ? 'if it breaks' : ''].filter(Boolean).join(': '); if (!t && ro) continue; const g = geom(e), l = document.createElement(ro ? 'span' : 'button'); if (!ro) l.type = 'button'; l.className = `bd-l${t ? '' : ' dot'}${e.f ? ' fail' : ''}${sys && !e.v ? ' ask' : ''}${sel === e.id ? ' sel' : ''}`; l.dataset.e = e.id; l.textContent = t || ''; if (!t) l.setAttribute('aria-label', 'Arrow. Press to add words'); l.style.left = g.lx + 'px'; l.style.top = g.ly + 'px'; if (g.flat) l.style.maxWidth = Math.max(64, g.len - 14) + 'px'; surf.insertBefore(l, tok); if (!ro) l.onclick = () => pick(e.id); }
    settle();
    if (!ro) $$('[data-e]', lines).forEach(g => { g.onclick = () => pick(g.dataset.e); });
  }

  /* ---- choosing and editing ---- */
  function pick(id, focus) {
    if (join && id && nodeOf(b, id)) { finishJoin(id); return; }
    sel = id; if (id && nodeOf(b, id)) last = id; draw(); inspect(); reveal(id); if (o.onPick) o.onPick(id);
    if (focus && insp) { const f = $('[data-f="t"]', insp); if (f && !(touch() && focus !== 'force')) { try { f.focus({ preventScroll: tall }); f.setSelectionRange(f.value.length, f.value.length); } catch (e) { /* ignore */ } } }
  }
  // On a phone the editor is a drawer over the lower half of the screen: bring what is being edited above it.
  function reveal(id) {
    if (!tall || ro || !id || !insp) return; const x = $(`.bd-n[data-id="${id}"]`, nodesEl) || $(`.bd-l[data-e="${id}"]`, surf); if (!x) return;
    const page = el.closest('#round') || document.scrollingElement, r = x.getBoundingClientRect(), top = Math.max(0, page.getBoundingClientRect().top) + 100, low = Math.min(insp.getBoundingClientRect().top, innerHeight - insp.offsetHeight) - 12; // where it ends up, not where it is while it slides in
    if (low <= top || (r.top >= top && r.bottom <= low)) return; try { page.scrollBy({ top: r.bottom > low ? Math.min(r.bottom - low, r.top - top) : r.top - top, behavior: calmMotion() ? 'auto' : 'smooth' }); } catch (e) { /* jsdom */ }
  }
  function finishJoin(id) { const a = join; join = null; el.classList.remove('joining'); if (id === a) { sel = a; draw(); inspect(); return; } snap(); const e = addEdge(b, a, id); if (e) { sfx('click'); change('join'); const s = nodeOf(b, e.b).k === 'sys' && !e.v; sel = s || (e.f && b.edges.some(q => q !== e && q.a === e.a && q.b === e.b)) ? e.id : null; last = id; say(`Arrow to ${nodeOf(b, id).t || KINDS[nodeOf(b, id).k]}`); } else { undo.pop(); sel = a; say('That arrow can\'t go there.'); sfx('fail'); } draw(); inspect(); }
  const seg = (name, opts, v) => `<span class="bd-seg" role="radiogroup" aria-label="${esc(name)}">${opts.map(([k, t]) => `<button type="button" role="radio" aria-checked="${v === k}" class="${v === k ? 'on' : ''}" data-seg="${name}" data-v="${k}">${esc(t)}</button>`).join('')}</span>`;
  const n0 = v => (v ? v : ''), numF = (f, t, v, ph) => `<label class="bd-num"><span>${t}</span><input data-f="${f}" data-num="1" inputmode="numeric" value="${n0(v)}" placeholder="${ph}" autocomplete="off"></label>`;
  let costOpen = false;
  function inspect() {
    if (!insp) return; const n = sel && nodeOf(b, sel), e = sel && b.edges.find(q => q.id === sel); el.classList.toggle('editing', !!(n || e)); tip();
    if (n && !tall) insp.classList.toggle('left', n[X] + NW / 2 > BW * 0.56); else if (e && !tall) insp.classList.toggle('left', (nodeOf(b, e.a)[X] + nodeOf(b, e.b)[X]) / 2 + NW / 2 > BW * 0.56);
    if (n) {
      const k = kindOf(n), row = n.who === 'model' && costOf(b).rows.find(r => r.id === n.id);
      insp.innerHTML = `<div class="bd-ih k-${k}">${esc(label(n))}<button type="button" class="bd-x2" data-a="close" aria-label="Close">x</button></div>
        <label class="sr" for="bdT">What this piece is</label><textarea id="bdT" data-f="t" rows="2" maxlength="160" placeholder="${esc(HINT[k] || 'What happens here?')}">${esc(n.t)}</textarea>
        ${n.k === 'step' ? `<label class="bd-fl" for="bdF">When this breaks</label><input id="bdF" data-f="fail" maxlength="160" value="${esc(n.fail || '')}" placeholder="What happens then?" autocomplete="off">` : ''}
        ${n.k === 'out' ? `<label class="bd-fl" for="bdB">How soon does it have to get there?</label><input id="bdB" data-f="by" maxlength="80" value="${esc(n.by || '')}" autocomplete="off">` : ''}
        ${n.who === 'model' ? `<div class="bd-fl">Size</div>${seg('size', [['small', 'Small'], ['mid', 'Mid'], ['large', 'Large']], n.size)}
          <label class="bd-ck"><input type="checkbox" data-c="loop" ${n.loop ? 'checked' : ''}><span>Picks its own next look-up</span></label>${n.loop ? numF('max', 'Stops after how many steps', n.max, '') : ''}
          <details class="bd-cost"${costOpen ? ' open' : ''}><summary>What it costs${row && row.usd !== null ? ` <b>${usd(row.usd)} a month</b>` : ''}</summary>${numF('calls', 'Calls a month', n.calls, '')}${numF('tin', 'Tokens in, each', n.tin, '')}${numF('same', 'of those, the same every time', n.same, '')}${numF('tout', 'Tokens out, each', n.tout, '')}
          <label class="bd-ck"><input type="checkbox" data-c="batch" ${n.batch ? 'checked' : ''}><span>Can run in overnight batches</span></label><p class="help">A page is about 700 tokens.</p></details>` : ''}
        <div class="bd-ib"><button type="button" class="btn sm" data-a="join"${n.k === 'out' ? ' disabled' : ''}>Arrow from here</button><button type="button" class="btn ghost sm" data-a="del">Remove</button></div>`;
    } else if (e) {
      const A = nodeOf(b, e.a), B = nodeOf(b, e.b), sys = B.k === 'sys';
      insp.innerHTML = `<div class="bd-ih">Arrow<button type="button" class="bd-x2" data-a="close" aria-label="Close">x</button></div><p class="help">${esc((A.t || KINDS[A.k]).slice(0, 60))} <b>to</b> ${esc((B.t || KINDS[B.k]).slice(0, 60))}</p>
        ${sys ? `<div class="bd-fl">At that system, it</div>${seg('v', [['reads', 'Reads'], ['writes', 'Changes it']], e.v)}` : ''}
        <label class="bd-fl" for="bdT">When does it go this way?</label><input id="bdT" data-f="l" maxlength="60" value="${esc(e.l)}" placeholder="Leave empty for always" autocomplete="off">
        ${!sys && A.k === 'step' ? `<label class="bd-ck"><input type="checkbox" data-c="f" ${e.f ? 'checked' : ''}><span>Only when the first piece breaks</span></label>` : ''}
        <div class="bd-ib"><button type="button" class="btn ghost sm" data-a="del">Remove arrow</button></div>`;
    } else insp.innerHTML = '';
    const it = n || e;
    $$('[data-f]', insp).forEach(f => { f.oninput = () => { const k = f.dataset.f; snap(it.id + k); if (f.dataset.num) { const d = f.value.replace(/[^\d]/g, ''); it[k] = d ? Math.min(+d, 1e9) : null; } else it[k] = f.value; change('edit'); if (k === 't' || k === 'l') { if (n) { const x = $(`.bd-n[data-id="${it.id}"]`, nodesEl); if (x) { $('.bd-x', x).textContent = it.t.trim() || 'Say what happens'; x.classList.toggle('blank', !it.t.trim()); } } else drawLines(); }
      if (f.dataset.num) { const s = $('.bd-cost summary', insp), r = costOf(b).rows.find(q => q.id === it.id); if (s) s.innerHTML = `What it costs${r && r.usd !== null ? ` <b>${usd(r.usd)} a month</b>` : ''}`; } };
      f.onkeydown = q => { if (q.key === 'Enter' && !q.shiftKey) { q.preventDefault(); pick(null); const x = $(`[data-id="${it.id}"]`, nodesEl); if (x) x.focus(); else f.blur(); } if (q.key === 'Escape') { q.preventDefault(); q.stopPropagation(); pick(null); const x = $(`[data-id="${it.id}"]`, nodesEl); if (x) x.focus({ preventScroll: true }); } }; });
    const cd = $('.bd-cost', insp); if (cd) cd.ontoggle = () => { costOpen = cd.open; };
    $$('[data-seg]', insp).forEach(s => { s.onclick = () => { snap(); it[s.dataset.seg] = s.dataset.v; sfx('click'); change('edit'); draw(); inspect(); const again = $(`[data-seg="${s.dataset.seg}"][data-v="${s.dataset.v}"]`, insp); if (again) again.focus({ preventScroll: true }); }; });
    $$('[data-c]', insp).forEach(c => { c.onchange = () => { snap(); it[c.dataset.c] = c.checked; if (e && c.dataset.c === 'f') { const t = b.edges.find(q => q !== e && q.a === e.a && q.b === e.b); if (t) t.f = !e.f; } sfx('click'); change('edit'); draw(); inspect(); }; });
    $$('[data-a]', insp).forEach(a => { a.onclick = () => { if (a.dataset.a === 'close') pick(null); if (a.dataset.a === 'del') remove(); if (a.dataset.a === 'join') startJoin(sel); }; });
  }
  // The empty board says how to begin; after that one line along the bottom says what can be done.
  function tip() {
    const t = $('.bd-tip', el); if (!t) return; t.classList.toggle('start', !b.nodes.length);
    t.innerHTML = join ? '<b>Click where it goes next.</b> <button type="button" class="btn ghost sm" data-a="stop">Never mind</button>' : !b.nodes.length ? '<b>An empty board</b><span>Add what comes in first, then what happens to it. Say each step the way you would say it out loud.</span>' : b.edges.length < 2 || (o.chain && b.nodes.length < 5) ? `<span>${o.chain ? 'Each new piece joins the one before it. ' : ''}${touch() ? 'Tap a piece, then Arrow from here.' : `Drag from the dot on a piece ${o.chain ? 'for another arrow' : 'to where it goes next'}.`}</span>` : touch() ? '' : '<span>Keys: arrows move a piece, Enter writes, C starts an arrow, Delete removes, Ctrl Z undoes.</span>';
    const x = $('[data-a]', t); if (x) x.onclick = () => { join = null; el.classList.remove('joining'); inspect(); };
  }
  function startJoin(id) { const n = nodeOf(b, id); if (!n || n.k === 'out') return; join = id; el.classList.add('joining'); if (insp) insp.innerHTML = ''; tip(); say('Choose where the arrow goes, then press Enter.'); }
  function remove() { if (!sel) return; snap(); const id = sel, i = b.nodes.findIndex(n => n.id === id); removePiece(b, id); sel = null; sfx('paper'); change('drop'); draw(); inspect(); const next = b.nodes[Math.max(0, i - 1)]; if (next && !touch()) { const x = $(`[data-id="${next.id}"]`, nodesEl); if (x) x.focus({ preventScroll: true }); } }
  function undoOne() { const s = undo.pop(); lastEdit = ''; if (!s) { say('Nothing to undo'); return; } Object.assign(b, JSON.parse(s)); sel = null; sfx('paper'); change('undo'); draw(); inspect(); }
  // With o.chain, a piece from the bar joins the one you have open, or the end of the line. A piece dropped by hand joins
  // nothing. One undo takes back both the piece and its arrow.
  function chain(n) {
    if (n.k === 'in') return; const goes = q => b.edges.some(e => e.a === q.id && nodeOf(b, e.b).k !== 'sys'); let f = sel && nodeOf(b, sel);
    if (f && f.k === 'sys') { const e = b.edges.find(q => q.b === f.id); f = e && nodeOf(b, e.a); } if (!f) f = b.nodes.filter(q => q !== n && !['sys', 'out'].includes(q.k) && !goes(q)).pop();
    if (f && f !== n && f.k !== 'out') addEdge(b, f.id, n.id);
  }
  function add(k, w, at) {
    if (b.nodes.length >= MAX_NODES) { sfx('fail'); say('The board is full.'); if (o.onFull) o.onFull(); return; } snap();
    const from = last && nodeOf(b, last) ? last : (b.nodes.filter(n => n.k !== 'sys').slice(-1)[0] || {}).id, spot = at ? { [X]: at[0], [Y]: at[1] } : tall ? tallSpot(b, from) : {}, n = addNode(b, k, { after: from, ...(w ? { who: w } : {}), ...spot });
    if (o.chain && !at) chain(n);
    sfx('pop'); change('add'); say(`${label(n)} added`); pick(n.id, true); const x = $(`[data-id="${n.id}"]`, nodesEl); if (x) { if (!calmMotion()) x.classList.add('pop'); if (!tall) try { x.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) { /* jsdom */ } }
  }

  /* ---- pointer ---- */
  const at = e => { const r = surf.getBoundingClientRect(); const k = scale * uiK(); return [(e.clientX - r.left) / k, (e.clientY - r.top) / k]; };
  const under = (x, y, not) => b.nodes.slice().reverse().find(n => n.id !== not && x > n[X] - 6 && x < n[X] + NW + 6 && y > n[Y] - 6 && y < n[Y] + NH + 6);
  if (!ro) {
    $$('.bd-add', el).forEach(p => {
      p.onclick = () => { if (p.dataset.dragged) { delete p.dataset.dragged; return; } add(p.dataset.k, p.dataset.w); };
      p.onpointerdown = e => { if (e.pointerType === 'touch') return; const sx = e.clientX, sy = e.clientY; let g = null;
        const mv = q => { if (!g && Math.hypot(q.clientX - sx, q.clientY - sy) > 8) { g = p.cloneNode(true); g.classList.add('ghosting'); document.body.appendChild(g); p.dataset.dragged = 1; } if (g) { [g.style.left, g.style.top] = pointOf(q).map(v => v + 'px'); } };
        const up = q => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); if (!g) return; g.remove(); const r = scr.getBoundingClientRect(); if (q.clientX > r.left && q.clientX < r.right && q.clientY > r.top && q.clientY < r.bottom) { const [x, y] = at(q); add(p.dataset.k, p.dataset.w, [clamp(x - NW / 2, W - NW), clamp(y - NH / 2, height() - NH)]); } setTimeout(() => { delete p.dataset.dragged; }, 0); };
        addEventListener('pointermove', mv); addEventListener('pointerup', up); };
    });
    $$('.bd-t', el).forEach(t => { t.onclick = () => { if (t.dataset.t === 'undo') undoOne(); else { snap(); tidy(b, tall); sfx('whoosh'); change('tidy'); draw(); } }; });
    nodesEl.onpointerdown = e => {
      const x = e.target.closest('.bd-n'); if (!x || (e.button && e.button !== 0)) return; const id = x.dataset.id, n = nodeOf(b, id), h = e.target.closest('.bd-h'), [px, py] = at(e), ox = n[X], oy = n[Y]; let moved = false;
      if (join) { e.preventDefault(); finishJoin(id); return; }
      try { nodesEl.setPointerCapture(e.pointerId); } catch (q) { /* ignore */ }
      const mv = q => { const [cx, cy] = at(q); if (!moved && Math.hypot(cx - px, cy - py) * scale < 6) return;
        if (h) { moved = true; const A = box(n), t = under(cx, cy, id); $('.bd-draft', el).setAttribute('d', `M${A.cx + NW / 2},${A.cy} L${cx},${cy}`); $$('.bd-n.aim', nodesEl).forEach(z => z.classList.remove('aim')); if (t) $(`[data-id="${t.id}"]`, nodesEl).classList.add('aim'); return; }
        if (!moved) { moved = true; snap(); x.classList.add('drag'); } n[X] = Math.round(clamp(ox + cx - px, W - NW)); n[Y] = Math.round(clamp(oy + cy - py, (tall ? 4000 : BH) - NH)); x.style.left = n[X] + 'px'; x.style.top = n[Y] + 'px'; drawLines(); };
      const up = q => { nodesEl.removeEventListener('pointermove', mv); nodesEl.removeEventListener('pointerup', up); nodesEl.removeEventListener('pointercancel', up); $('.bd-draft', el).setAttribute('d', ''); x.classList.remove('drag');
        if (h && moved) { const [cx, cy] = at(q), t = under(cx, cy, id); if (t) { join = id; finishJoin(t.id); } else draw(); return; }
        if (h) { pick(id); startJoin(id); return; } if (moved) { change('move'); draw(); return; } if (q.type !== 'pointercancel') pick(id, true); };
      nodesEl.addEventListener('pointermove', mv); nodesEl.addEventListener('pointerup', up); nodesEl.addEventListener('pointercancel', up);
    };
    surf.onclick = e => { if (e.target === surf || e.target === nodesEl || e.target.classList.contains('bd-svg')) { if (join) { join = null; el.classList.remove('joining'); } if (sel) pick(null); } };
    el.addEventListener('keydown', key);
  } else nodesEl.onclick = e => { const x = e.target.closest('.bd-n'); if (x && o.onPick) o.onPick(x.dataset.id); };
  const clamp = (v, m) => Math.max(4, Math.min(m - 4, v));
  function key(e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.target.matches('input, textarea')) { e.preventDefault(); undoOne(); return; }
    if (e.key === 'Escape' && (join || sel)) { e.stopPropagation(); e.preventDefault(); if (join) { join = null; el.classList.remove('joining'); inspect(); } else pick(null); return; }
    const x = e.target.closest && e.target.closest('.bd-n'); if (!x || e.ctrlKey || e.metaKey || e.altKey) return; const id = x.dataset.id, n = nodeOf(b, id), again = () => { const y = $(`[data-id="${id}"]`, nodesEl); if (y) y.focus({ preventScroll: true }); };
    if (join && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); finishJoin(id); const y = (sel && $(`[data-id="${sel}"], [data-e="${sel}"].bd-l`, surf)) || $(`[data-id="${id}"]`, nodesEl); if (y) y.focus({ preventScroll: true }); return; }
    const d = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }[e.key];
    if (d) { e.preventDefault(); e.stopPropagation(); snap('mv' + id); n[X] = clamp(n[X] + d[0], W - NW); n[Y] = clamp(n[Y] + d[1], (tall ? 4000 : BH) - NH); change('move'); draw(); again(); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); pick(id, 'force'); } else if (e.key.toLowerCase() === 'c') { e.preventDefault(); e.stopPropagation(); sel = id; draw(); startJoin(id); again(); } else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); e.stopPropagation(); sel = id; remove(); }
  }

  /* ---- a case walking through ---- */
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const mark = (id, cls) => { const x = $(`[data-id="${id}"]`, nodesEl); if (x) x.classList.add(cls); return x; };
  function clear() { $$('.lit, .cracked, .passed, .pointed', el).forEach(x => x.classList.remove('lit', 'cracked', 'passed', 'pointed')); tok.hidden = true; if (badge) { badge.remove(); badge = null; } }
  // Walks one runCase result over the drawing: { path, ok, at, line }. Resolves when it has landed.
  async function play(r, { icon = 'text', fast = false } = {}) {
    const me = ++playing; clear(); const still = calmMotion() || fast, step = still ? 0 : 110, go = r.path.length ? r.path : r.at ? [r.at] : [];
    tok.className = `bd-tok i-${icon}`; tok.hidden = !go.length || still;
    for (const [k, id] of go.entries()) { const n = nodeOf(b, id); if (!n) continue; tok.style.transform = `translate(${n[X] + NW / 2 - 14}px, ${n[Y] - 20}px)`; if (step) { try { const q = $(`[data-id="${id}"]`, nodesEl); if (tall && q) q.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { /* jsdom */ } await wait(k ? step : 40); if (dead || me !== playing) return; sfx('blip', { pitch: 0.9 + k * 0.08 }); } mark(id, 'lit'); if (step) await wait(50); if (dead || me !== playing) return; }
    const end = r.ok ? r.at || go[go.length - 1] : r.at; if (end) mark(end, r.ok ? 'passed' : 'cracked'); tok.classList.add(r.ok ? 'ok' : 'no');
    sfx(r.ok ? 'pop' : 'fail', r.ok ? { pitch: 1.3 } : undefined); if (!still) await wait(r.ok ? 90 : 170);
  }
  // Somebody points at a piece. Returns nothing; clear() or the next play removes it.
  function point(id) { clear(); const x = mark(id, 'pointed'); if (x) { try { x.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: calmMotion() ? 'auto' : 'smooth' }); } catch (e) { /* jsdom */ } } }
  const onSize = () => fit(); addEventListener('resize', onSize); let ob = null; try { ob = new ResizeObserver(onSize); ob.observe(scr); } catch (e) { /* old browser */ }
  draw(); inspect(); requestAnimationFrame(fit);
  return { play, point, clear, redraw: () => { draw(); inspect(); }, select: pick, selected: () => sel, fit, destroy() { dead = true; playing++; removeEventListener('resize', onSize); if (ob) ob.disconnect(); } };
}
