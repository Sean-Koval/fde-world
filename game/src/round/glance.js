// The first thing on the Career page: are you getting better, which skill is weakest, what to play next. The last ten rounds
// stand side by side, one column each, with a row for the average and one for each of the five graded skills. A column is a
// button that opens that round's lessons. Scores and wording come from core/scoreline.js.
import './glance.css';
import { esc, shortDate } from '../core/text.js';
import { scoreline, verdictLine, HIRE } from '../core/scoreline.js';
import { icon, glyph, $$ } from './dom.js';

const SHOW = 10, f1 = v => (+v).toFixed(1), f2 = v => (+v).toFixed(2);
export const tone = v => (v < 2.5 ? 'low' : v < HIRE ? 'mid' : 'ok');
const has = v => v != null && Number.isFinite(+v);
export const bar = (v, rep) => (has(v) ? `<i class="${tone(+v)}${rep ? ' rep' : ''}" style="height:${Math.max(6, +v / 4 * 100).toFixed(0)}%"></i>` : '<i class="none"></i>');
const WAY = { up: ['up', 'Up'], down: ['down', 'Down'], flat: ['', 'Steady'], new: ['', ''] };
export const move = (way, change) => (way === 'new' ? '<span class="scl-mv"></span>' : `<span class="scl-mv ${way}">${WAY[way][0] ? glyph(WAY[way][0]) : ''}${way === 'flat' ? 'Steady' : `<span class="sr">${WAY[way][1]} </span>${f1(Math.abs(change))}`}</span>`);
const HEAD = { up: 'up', down: 'down', flat: 'flat', new: 'new' };

export function glanceHTML(s = scoreline()) {
  const v = verdictLine(s), rs = s.rounds.slice(-SHOW), n = rs.length, w = s.weakest;
  const top = `<div class="scl-top"><div><h2 class="scl-h ${n ? HEAD[s.all.way] : 'new'}">${esc(v.head)}</h2><p class="sm">${esc(v.text)}</p></div>${s.rounds.length > 1 ? `<button type="button" class="btn ghost sm" data-crgo="history">${s.rounds.length > SHOW ? `All ${s.rounds.length} rounds` : 'Rounds'}</button>` : ''}</div>`;
  if (!n) return `<section class="cr-card scl" aria-label="Your scores over time">${top}<ul class="scl-five">${s.skills.map(k => `<li><b>${esc(k.label)}</b><span>${esc(k.what)}</span></li>`).join('')}</ul><p class="sm mute">Every round is scored from 1 to 4 on these five, and on how you explain it. A Hire is 3.25 on average.</p></section>`;
  const cells = f => `<div class="scl-bars" aria-hidden="true">${rs.map(r => bar(f(r), r.rep)).join('')}</div>`;
  const named = (label, key) => (key ? `<button type="button" class="scl-b" data-sclskill="${key}" data-tip="Every note your debriefs left on it">${esc(label)}</button>` : `<b>${esc(label)}</b>`);
  const row = (label, f, c, cls = '', tag = '', key = '') => `<div class="scl-r ${cls}"><div class="scl-l">${named(label, key)}${tag}</div>${cells(f)}<b class="scl-n">${c.now == null ? '-' : f1(c.now)}</b>${move(c.way, c.change)}</div>`;
  const say = r => `${r.name}, ${shortDate(r.date)}: ${f2(r.avg)}${r.verdict ? `, ${r.verdict}` : ''}${r.af ? ', auto-fail' : ''}${r.rep ? ', replay' : ''}`;
  return `<section class="cr-card scl" aria-label="Your scores over time" style="--n:${Math.max(n, 5)}">${top}
    <div class="scl-grid">${row('Round score', r => r.avg, s.all, 'all', '<small>Hire at the line</small>')}
      ${s.skills.map(k => row(k.label, r => r.fin[k.k], k, w && k.k === w.k && s.counted ? 'weak' : '', w && k.k === w.k ? '<span class="scl-tag">Weakest</span>' : '', k.k)).join('')}
      <div class="scl-cols">${rs.map(r => `<button type="button" data-sclround="${r.i}" data-tip="${esc(say(r))}" aria-label="${esc(say(r))}. Open its lessons"></button>`).join('')}</div>
      <div class="scl-x"><span>${esc(shortDate(rs[0].date))}</span>${n > 1 ? `<span>${esc(shortDate(rs[n - 1].date))}</span>` : ''}</div>
    </div>
    <p class="sm mute scl-key">${icon('scroll')}<span>Click a column for that round's lessons, or a skill for every note on it.${rs.some(r => r.rep) ? ' Outlined columns are replays, which stay out of the averages.' : ''}</span></p></section>`;
}
export function bindGlance(pane, open, skill) {
  $$('[data-sclround]', pane).forEach(b => b.onclick = () => open(+b.dataset.sclround));
  $$('[data-sclskill]', pane).forEach(b => b.onclick = () => skill(b.dataset.sclskill));
}
