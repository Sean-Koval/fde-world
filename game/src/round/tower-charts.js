// The control room's charts (the Spire's landings), drawn as SVG strings. One axis each, thin marks, a table behind the
// big ones. Position, shape and words carry the reading; color only repeats it. Numbers come from core/tower-cases.js.
import { rectOf } from '../ui/scale.js';
import { esc } from '../core/text.js';

const pct = x => `${Math.round(x * 100)}%`;
const f = x => Math.round(x * 10) / 10;
const txt = (x, y, s, cls = '', a = 'start') => `<text x="${f(x)}" y="${f(y)}" text-anchor="${a}" class="${cls}">${esc(s)}</text>`;
const line = (x1, y1, x2, y2, cls) => `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" class="${cls}"/>`;
const signed = d => (d > 0 ? `+${d}` : d < 0 ? `−${-d}` : '0');
function ticks(lo, hi, want = 4) {
  const step = [0.05, 0.1, 0.2, 1, 2, 5, 10, 20, 50].find(s => (hi - lo) / s <= want + 0.5) || 100, out = [];
  for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + 1e-9; v += step) out.push(Math.round(v * 100) / 100);
  return out;
}

// Score by day, with the band a normal day falls in, the release, and (once you have acted) the days after your move.
export function dayChart(w, c, { width, after = null, height = 0 }) {
  const W = width, narrow = W < 460, H = height || (narrow ? 226 : 268), L = 40, R = narrow ? 10 : 64, T = 34, B = 40;
  const pts = [...w.score, ...(after || [])], n = pts.length, days = w.score.length, real = pts.filter(v => v != null);
  const lo = Math.max(0, Math.floor((Math.min(...real, w.lo) - 0.02) * 20) / 20), hi = Math.min(1, Math.ceil((Math.max(...real, w.hi) + 0.02) * 20) / 20);
  const X = i => L + 10 + i * (W - L - R - 20) / (n - 1), Y = v => T + (hi - v) / (hi - lo) * (H - T - B);
  const out = v => v < w.lo || v > w.hi, day0 = c.startDay, step = narrow ? 3 : 2;
  const mark = (v, i, late) => (out(v) ? `<path d="M${f(X(i))} ${f(Y(v) - 6)}l6 6l-6 6l-6 -6z" class="tc-pt out${late ? ' late' : ''}"/>` : `<circle cx="${f(X(i))}" cy="${f(Y(v))}" r="4.5" class="tc-pt${late ? ' late' : ''}"/>`);
  const xs = X(days - 4) - (X(1) - X(0)) / 2, xe = X(days - 1) + (X(1) - X(0)) / 2, rx = X(w.release) - (X(1) - X(0)) / 2;
  const flagLeft = rx > W - 90, up = w.score.slice(-4).reduce((a, b) => a + b) / 4 > w.base; // the label goes where the line isn't
  return `<svg class="tc-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="The judge's score for each of ${days} days. A normal day falls between ${pct(w.lo)} and ${pct(w.hi)}.">
    ${ticks(lo, hi).map(v => line(L, Y(v), W - R, Y(v), 'tc-grid') + txt(L - 6, Y(v) + 4, pct(v), 'tc-ax', 'end')).join('')}
    <rect x="${L}" y="${f(Y(w.hi))}" width="${f(W - L - R)}" height="${f(Y(w.lo) - Y(w.hi))}" class="tc-band"/>
    ${line(L, Y(w.base), W - R, Y(w.base), 'tc-base')}
    ${narrow ? '' : txt(W - R + 6, Y(w.base) + 1, 'usual', 'tc-ax') + txt(W - R + 6, Y(w.base) + 15, pct(w.base), 'tc-ax')}
    <path d="M${f(xs)} ${T - 8}v-5H${f(xe)}v5" class="tc-brk"/>${txt((xs + xe) / 2, T - 18, 'last 4 days', 'tc-ax', 'middle')}
    ${line(rx, T - 2, rx, H - B, 'tc-rel')}${txt(rx + (flagLeft ? -5 : 5), up ? H - B - 6 : T + 12, `v${w.version} live`, 'tc-lab', flagLeft ? 'end' : 'start')}
    ${after ? `<rect x="${f(xe)}" y="${T}" width="${f(W - R - xe)}" height="${f(H - T - B)}" class="tc-after"/>${txt((xe + W - R) / 2, T - 18, narrow ? 'after' : 'after your move', 'tc-ax', 'middle')}` : ''}
    <polyline points="${w.score.map((v, i) => `${f(X(i))},${f(Y(v))}`).join(' ')}" class="tc-line"/>
    ${after ? `<polyline points="${(after[0] == null ? [null, ...after] : [w.score.at(-1), ...after]).map((v, i) => (v == null ? '' : `${f(X(days - 1 + i))},${f(Y(v))}`)).join(' ')}" class="tc-line late"/>${after[0] == null ? txt(X(days + 0.5), (T + H - B) / 2, 'off', 'tc-lab', 'middle') : ''}` : ''}
    ${pts.map((v, i) => (v == null ? '' : mark(v, i, i >= days))).join('')}
    ${pts.map((_, i) => (i % step === 0 || i === n - 1) && !(i !== n - 1 && n - 1 - i < step) ? txt(X(i), H - B + 18, String(day0 + i + 1), 'tc-ax', 'middle') : '').join('')}
    ${txt((L + W - R) / 2, H - 4, 'Day', 'tc-ax', 'middle')}
    ${pts.map((v, i) => v == null ? '' : `<rect x="${f(X(i) - (X(1) - X(0)) / 2)}" y="${T}" width="${f(X(1) - X(0))}" height="${H - T - B}" class="tc-hit" data-tip="Day ${day0 + i + 1}: ${pct(v)}${out(v) ? ', outside the band' : ', inside the band'}" data-x="${f(X(i))}" data-y="${f(Y(v))}"/>`).join('')}
  </svg>`;
}

// Before and since, one row each, both with their margins: hollow is before, filled is the last four days.
export function rowChart(rows, { width, label = 'Passed', lo: lo0, hi: hi0, first = true, names = 84, rowH = 44 }) {
  const W = width, T = 6, B = 24, H = T + B + rows.length * rowH, L = names, R = 46;
  const vals = rows.flatMap(r => [r.was - (r.wasM || 0), r.now - (r.nowM || 0), r.was + (r.wasM || 0), r.now + (r.nowM || 0)]);
  const lo = lo0 ?? Math.max(0, Math.floor((Math.min(...vals) - 0.01) * 20) / 20), hi = hi0 ?? Math.min(1, Math.ceil((Math.max(...vals) + 0.01) * 20) / 20);
  const X = v => L + (Math.min(hi, Math.max(lo, v)) - lo) / (hi - lo) * (W - L - R);
  const row = (r, i) => {
    const y = T + i * rowH, a = y + rowH / 2 - 8, b = y + rowH / 2 + 8, mid = y + rowH / 2 + 4, d = Math.round(r.now * 100) - Math.round(r.was * 100);
    const bar = (v, m, yy, cls) => (m ? line(X(v - m), yy, X(v + m), yy, `tc-err ${cls}`) + line(X(v - m), yy - 4, X(v - m), yy + 4, `tc-err ${cls}`) + line(X(v + m), yy - 4, X(v + m), yy + 4, `tc-err ${cls}`) : '') + `<circle cx="${f(X(v))}" cy="${yy}" r="5" class="tc-dot ${cls}"/>`;
    return `<g>${i ? line(0, y, W, y, 'tc-grid') : ''}${first && !i ? `<rect x="0" y="${y}" width="${W}" height="${rowH}" class="tc-row1"/>` : ''}${txt(4, mid, r.name, 'tc-lab')}${bar(r.was, r.wasM, a, 'was')}${bar(r.now, r.nowM, b, 'now')}
      ${txt(W - 4, mid + 1, signed(d), 'tc-val', 'end')}<rect x="0" y="${y}" width="${W}" height="${rowH}" class="tc-hit" data-x="${f(X(r.now))}" data-y="${b}" data-tip="${esc(r.name)}: ${pct(r.was)}${r.wasM ? ` ± ${Math.round(r.wasM * 100)}` : ''} before, ${pct(r.now)}${r.nowM ? ` ± ${Math.round(r.nowM * 100)}` : ''} now"/></g>`;
  };
  return `<svg class="tc-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}, before and in the last four days. ${esc(rows.map(r => `${r.name}: ${pct(r.was)} then ${pct(r.now)}`).join('. '))}">
    ${ticks(lo, hi, W < 360 ? 3 : 4).map(v => line(X(v), T, X(v), H - B, 'tc-grid') + txt(X(v), H - 7, pct(v), 'tc-ax', 'middle')).join('')}${rows.map(row).join('')}</svg>`;
}
export const beforeNow = '<p class="tc-key"><span><i class="was"></i>before</span><span><i class="now"></i>last 4 days</span><span class="mute">bars: margin of error</span></p>';

// Seconds by day: the slowest calls.
export function spark(vals, { width, unit = 's', start = 0 }) {
  const W = width, H = 120, L = 34, R = 8, T = 10, B = 22, hi = Math.max(...vals) * 1.1, X = i => L + i * (W - L - R) / (vals.length - 1), Y = v => T + (1 - v / hi) * (H - T - B);
  return `<svg class="tc-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Slowest calls by day, from ${vals[0]} to ${vals.at(-1)} seconds">
    ${ticks(0, hi, 3).map(v => line(L, Y(v), W - R, Y(v), 'tc-grid') + txt(L - 5, Y(v) + 4, `${v}${unit}`, 'tc-ax', 'end')).join('')}
    <polyline points="${vals.map((v, i) => `${f(X(i))},${f(Y(v))}`).join(' ')}" class="tc-line"/>
    ${vals.map((v, i) => `<rect x="${f(X(i) - 10)}" y="${T}" width="20" height="${H - T - B}" class="tc-hit" data-x="${f(X(i))}" data-y="${f(Y(v))}" data-tip="Day ${start + i + 1}: ${v} seconds"/>`).join('')}
    <circle cx="${f(X(vals.length - 1))}" cy="${f(Y(vals.at(-1)))}" r="4.5" class="tc-pt"/>
    ${[0, 6, 13].map(i => txt(X(i), H - 5, `day ${start + i + 1}`, 'tc-ax', i === 0 ? 'start' : i === 13 ? 'end' : 'middle')).join('')}</svg>`;
}

// Share of the work by type: two bars a type, with the number at the end of each.
export function shareBars(x, { width }) {
  const W = width, L = 78, R = 40, rowH = 42, H = x.slices.length * rowH + 2, hi = 70, bw = v => Math.max(2, v / hi * (W - L - R));
  return `<svg class="tc-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Share of the work by type. ${x.slices.map((s, i) => `${esc(s)}: ${x.was[i]}% then ${x.now[i]}%`).join('. ')}">${x.slices.map((s, i) => { const y = i * rowH;
    return `${txt(0, y + 24, s, 'tc-lab')}<rect x="${L}" y="${y + 5}" width="${f(bw(x.was[i]))}" height="12" rx="3" class="tc-bar was"/><rect x="${L}" y="${y + 20}" width="${f(bw(x.now[i]))}" height="12" rx="3" class="tc-bar now"/>
      ${txt(L + bw(x.was[i]) + 5, y + 15, `${x.was[i]}%`, 'tc-ax')}${txt(L + bw(x.now[i]) + 5, y + 31, `${x.now[i]}%`, 'tc-lab')}`; }).join('')}${line(L, 0, L, H, 'tc-axis')}</svg>`;
}

// Days back from today: when pages changed and when they were last loaded.
export function agoStrip(x, { width }) {
  const W = width, H = 60, L = 8, R = 30, hi = 14, X = d => W - R - Math.min(hi, d) / hi * (W - L - R), y = 30;
  return `<svg class="tc-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Pages last loaded ${x.age} days ago. ${x.changed.map(c => `${esc(c.page)} changed ${c.ago} days ago`).join('. ')}">
    ${line(L, y, W - R, y, 'tc-axis')}${[14, 7, 0].map(d => txt(X(d), H - 6, d ? `${d} days ago` : 'today', 'tc-ax', d === 14 ? 'start' : d ? 'middle' : 'end')).join('')}
    <path d="M${f(X(x.age))} ${y - 3}l-6 -11h12z" class="tc-load"/>${txt(X(x.age) + (x.age < 3 ? 6 : 0), 11, 'loaded', 'tc-lab', x.age < 3 ? 'end' : 'middle')}
    ${x.changed.map(c => `<rect x="${f(X(c.ago) - 5)}" y="${y - 5}" width="10" height="10" class="tc-chg"/>`).join('')}</svg>`;
}

// One tooltip a chart: hover, tap or focus nothing else needed (the same numbers are in the table under it).
export function bindTips(pane) {
  pane.querySelectorAll('.tc-plot').forEach(box => {
    const svg = box.querySelector('svg'); if (!svg) return;
    let tip = box.querySelector('.tc-tip'); if (!tip) { tip = document.createElement('div'); tip.className = 'tc-tip'; tip.hidden = true; box.appendChild(tip); }
    const show = e => { const h = e.target.closest && e.target.closest('[data-tip]'); if (!h) { tip.hidden = true; return; }
      const k = rectOf(svg).width / svg.viewBox.baseVal.width, x = +h.dataset.x * k, wide = rectOf(svg).width;
      tip.textContent = h.dataset.tip; tip.hidden = false; const w = tip.offsetWidth; tip.style.left = `${Math.max(0, Math.min(wide - w, x - w / 2))}px`; tip.style.top = `${Math.max(0, +h.dataset.y * k - tip.offsetHeight - 12)}px`; };
    svg.onpointermove = show; svg.onpointerdown = show; svg.onpointerleave = () => { tip.hidden = true; };
  });
}
