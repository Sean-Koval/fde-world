// Wardrobe tab in the career sheet: a dressing room with a live, turning, walking preview of your FDE; everything you
// can wear as pictures of you wearing it; what is locked and exactly how to earn it; three saved outfits for quick
// changes; and the medal case, with what each medal was for. State lives in core/cosmetics.js and core/medals.js.
import './wardrobe.css';
import { esc } from '../core/text.js';
import { bus } from '../bus.js';
import { store } from '../core/storage.js';
import { PROFILE, specOf, DEFAULT_LOOK } from '../core/profile.js';
import { RARITY, SLOTS, SLOT_LABELS, ITEMS, itemById, catalog, worn, equip, unequip, setWorn, nextGoals, SPRITE_SLOTS, rewardsForAward } from '../core/cosmetics.js';
import { medals, pinned, pinnedLook, togglePin, nextMedals, PIN_MAX } from '../core/medals.js';
import { wornSpec, iconCanvas } from '../art/cosmetics.js';
import { awardImg, awardMeter, nearLine, nextName } from './award.js';
import { $, $$, sfx, People } from './dom.js';
import { glyph } from '../ui/ui.js';
import { mountStage, frameOf } from './stage.js';

const BLURB = {
  top: 'Whole outfits, over the clothes in your profile.', hat: 'On your head.', face: 'Over your eyes.', neck: 'Round your neck.', hand: 'What you carry.',
  back: 'On your back.', ride: 'Ride instead of walk. Rides are faster.', avatar: 'Become something else entirely.', aura: 'Light that follows you.',
  trail: 'What you leave behind as you move.', emote: 'Play one in the city with keys 1 to 7, or click it here.', 
};
const TABS = ['medals', ...SLOTS, 'emote'];
const TAB_LABEL = { ...SLOT_LABELS, medals: 'Badges', emote: 'Emotes' };
const DEED = { wave: 'wave', thumbs: 'nod', heart: 'cheer', idea: 'point', dance: 'dance', confetti: 'cheer', backflip: 'cheer' };
const when = d => { const [y, m, n] = String(d).split('-').map(Number); return y ? new Date(y, m - 1, n).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : ''; };

// You, wearing w (with your medals), as the art draws you.
export function youIn(w) {
  const m = People.mod; if (!m) return null;
  try { return wornSpec(specOf(m.PLAYER_SPEC, PROFILE.p ? PROFILE.p.look : DEFAULT_LOOK), { ...w, medals: w.medals || pinnedLook() }); } catch (e) { return null; }
}
const rar = r => `<span class="wd-rar r-${r}">${RARITY[r].label}</span>`;
const meter = (have, need) => (need > 1 ? `<div class="cr-meter wd-meter" role="img" aria-label="${have} of ${need}"><i style="width:${Math.round(have / need * 100)}%"></i></div><small class="mute">${have} of ${need}</small>` : '');

/* ---------- three saved outfits ---------- */
export function sets() { const v = (store.get('wardrobe', {}) || {}).sets; return [0, 1, 2].map(i => (v && typeof v === 'object' && v['s' + i] && typeof v['s' + i] === 'object' ? v['s' + i] : null)); }
function saveSet(i, w) { const v = store.get('wardrobe', {}) || {}, s = v.sets && typeof v.sets === 'object' ? { ...v.sets } : {}; if (w) s['s' + i] = w; else delete s['s' + i]; store.set('wardrobe', { ...v, sets: s }); }
const wearable = w => Object.fromEntries(Object.entries(w || {}).filter(([s]) => SLOTS.includes(s)));

function itemDetail(it, w, trying) {
  const on = w[it.slot] === it.id;
  return `<div class="wd-det r-${it.rarity}"><div class="wd-dh"><b>${esc(it.label)}</b> ${rar(it.rarity)}</div><p>${esc(it.desc)}</p>
    ${it.ok ? '' : `<p class="lk"><b>How to earn it.</b> ${esc(it.how)}</p>${meter(it.have, it.need)}`}
    <div class="row">${it.slot === 'emote' ? (it.ok ? `<button class="btn" data-emote="${it.id}">Play it in the city</button>` : '')
    : it.ok ? (on ? `<button class="btn ghost" data-off="${it.slot}">Take off</button>` : `<button class="btn" data-wear="${it.id}">Wear it</button>`)
      : trying ? '<span class="wd-trynote">You are trying it on. It comes off when you leave.</span>' : ''}</div></div>`;
}
// Which companies count toward the next level, and the one that is nearest to counting.
const craftProof = m => `${m.counted.length ? `Counted: ${m.counted.join(', ')}.` : 'None counted yet.'}${m.short && m.short.v >= 2 ? ` Nearest: ${m.short.name}, ${(Math.floor(m.short.v * 10) / 10).toFixed(1)}.` : ''}`;
function medalDetail(m, pins, all) {
  if (!m) {
    const next = nextMedals(3, all);
    return next.length ? `<div class="wd-det wd-near"><b class="wd-nh">Almost yours</b>${next.map(n => `<button class="wd-nr" data-msel="${n.id}">${awardImg(n, 'aw-s')}<span><b>${esc(nextName(n))}</b>${awardMeter(n)}<small>${esc(nearLine(n) || n.how)}</small></span></button>`).join('')}</div>`
      : '<div class="wd-det"><p>Every badge and medal is yours.</p></div>';
  }
  const on = pins.includes(m.id), gifts = rewardsForAward(m.id).filter(i => !m.levelled || i.req.lv > m.lv).map(i => i.label), more = m.levelled ? m.lv < 3 : !m.got;
  const from = m.from ? `${m.from.name ? `Earned at <b>${esc(m.from.name)}</b>` : 'Earned'}${m.from.date ? ` on ${esc(when(m.from.date))}` : ''}${m.from.verdict ? `, with ${/^[aeiou]/i.test(m.from.verdict) ? 'an' : 'a'} ${esc(m.from.verdict)} verdict` : ''}.` : 'Earned.';
  return `<div class="wd-det${m.got ? ' got' : ''}"><div class="wd-dh">${awardImg(m)}<div><b>${esc(m.label)}</b>
      ${m.got ? `<p>${esc(m.for)}</p>${m.levelled && more ? '' : `<p class="mute">${from}${m.note ? ` ${esc(m.note)}.` : ''}</p>`}` : ''}
      ${more ? `<p class="lk">${m.levelled ? '' : '<b>How to earn it.</b> '}${esc(m.how)}</p>${awardMeter(m)}<small class="mute">${esc(m.craft && m.lv ? craftProof(m) : nearLine(m))}</small>` : ''}
      ${gifts.length ? `<p class="mute">${!m.levelled && m.got ? 'It opened' : 'It opens'} ${esc(gifts.join(', '))}.</p>` : ''}</div></div>
    <div class="row">${m.got ? `<button class="btn${on ? ' ghost' : ''}" data-pin="${m.id}">${on ? 'Take off' : 'Pin it on'}</button>` : ''}<button class="btn ghost" data-msel="">Almost yours</button></div></div>`;
}

export function wardrobeHTML(C) {
  const cat = catalog(), w = worn(), meds = medals(), gotM = meds.filter(m => m.got).length, got = cat.filter(i => i.ok).length;
  const tab = TABS.includes(C.wdTab) ? C.wdTab : (C.wdTab = 'medals'), pins = pinned(), tryIt = C.wdTry && cat.find(i => i.id === C.wdTry && !i.ok);
  const tabs = TABS.map(t => {
    const n = t === 'medals' ? `${gotM}/${meds.length}` : `${cat.filter(i => i.slot === t && i.ok).length}/${cat.filter(i => i.slot === t).length}`;
    return `<button role="tab" class="wd-tab${t === tab ? ' on' : ''}" aria-selected="${t === tab}" data-wdtab="${t}">${esc(TAB_LABEL[t])}<small>${n}</small></button>`;
  }).join('');
  let body = '', detail = '';
  if (tab === 'medals') {
    const sel = meds.find(m => m.id === C.wdMedal) || null;
    const case1 = (list, name, cls = '') => `<div class="wd-shelf ${cls}"><span class="wd-plate">${name}</span>${list.map(m => `<button class="wd-slot${m.got ? ' got' : ''}${pins.includes(m.id) ? ' pinned' : ''}${C.wdMedal === m.id ? ' sel' : ''}" data-msel="${m.id}" aria-label="${esc(m.label)}${m.got ? (pins.includes(m.id) ? ', wearing it' : ', earned') : ', not earned yet'}">
      ${awardImg(m)}<small>${esc(m.name.replace('Pride of ', ''))}</small>${m.levelled || (!m.got && m.close > 0) ? awardMeter(m) : ''}</button>`).join('')}</div>`;
    body = `<div class="wd-case">${case1(meds.filter(m => m.craft), 'Craft', 'craft')}${case1(meds.filter(m => m.side), 'Side areas', 'side')}${case1(meds.filter(m => !m.levelled && !m.district), 'Skill')}${case1(meds.filter(m => m.district), 'Districts')}</div>`;
    detail = medalDetail(sel, pins, meds);
  } else {
    const items = cat.filter(i => i.slot === tab).sort((a, b) => RARITY[a.rarity].rank - RARITY[b.rarity].rank), sel = items.find(i => i.id === (tryIt ? tryIt.id : C.wdSel)) || items.find(i => w[tab] === i.id) || null;
    body = `<div class="wd-grid">${tab === 'emote' ? '' : `<button class="wd-item none${w[tab] || tryIt ? '' : ' on'}" data-off="${tab}" aria-pressed="${!w[tab]}"><canvas class="wd-thumb" data-thumb="" data-slot="${tab}" width="48" height="80"></canvas><b>${tab === 'top' ? 'Your own clothes' : 'Nothing'}</b></button>`}
      ${items.map((i) => { const on = w[tab] === i.id, tr = !!tryIt && tryIt.id === i.id; return `<button class="wd-item r-${i.rarity}${i.ok ? '' : ' locked'}${on ? ' on' : ''}${tr ? ' trying' : ''}" data-item="${i.id}" ${i.ok ? (tab === 'emote' ? `data-pose="${i.id}"` : on ? `data-off="${tab}"` : `data-wear="${i.id}"`) : `data-try="${i.id}"`} aria-pressed="${on || tr}" title="${esc(i.ok ? i.desc : i.how)}">
        <canvas class="wd-thumb" data-thumb="${i.id}" data-slot="${tab}" width="48" height="80"></canvas><b>${esc(i.label)}</b>${on ? '<span class="wd-worn">On</span>' : i.ok ? '' : `<span class="wd-lock" aria-hidden="true">${glyph('lock')}</span>${i.need > 1 ? `<small>${i.have} of ${i.need}</small>` : ''}`}</button>`; }).join('')}</div>`;
    detail = sel ? itemDetail(sel, w, !!tryIt) : `<div class="wd-det"><p>${esc(BLURB[tab])} Click one to put it on. Locked ones show how to earn them.</p></div>`;
  }
  const goals = nextGoals(3);
  const quick = sets().map((s, i) => `<span class="wd-set${s ? ' full' : ''}"><button class="wd-setb" data-set="${i}" aria-label="${s ? `Put on outfit ${i + 1}` : `Save what you wear as outfit ${i + 1}`}"><canvas width="48" height="80" data-setcv="${i}"></canvas><small>${s ? `Outfit ${i + 1}` : 'Save here'}</small></button>${s ? `<button class="wd-setx" data-setx="${i}" aria-label="Clear outfit ${i + 1}">${glyph('close')}</button>` : ''}</span>`).join('');
  return `<div class="wd wd2">
    <div class="wd-left">
      <div id="wdStage" class="ch-stage-host"></div>
      <div class="wd-quick">${quick}<div class="wd-qb"><button class="btn sm ghost" data-shuffle="1">Surprise me</button><button class="btn sm ghost" data-clear="1">All off</button></div></div>
    </div>
    <div class="wd-right">
      <div class="wd-sum"><b>${gotM} of ${meds.length}</b> badges and medals · <b>${got} of ${ITEMS.length}</b> rewards</div>
      <div class="wd-tabs" role="tablist">${tabs}</div>
      <div class="wd-detail${(tab === 'medals' ? C.wdMedal : C.wdSel) ? ' stay' : ''}" aria-live="polite">${detail}</div>
      ${body}
      ${goals.length ? `<div class="wd-goals"><div class="cr-tag">Closest to unlocking</div>${goals.map(g => `<button class="wd-goal" data-goal="${g.id}"><b>${esc(g.label)}</b> ${rar(g.rarity)}<small>${esc(g.how)}</small>${meter(g.have, g.need)}</button>`).join('')}</div>` : '<p class="sm">You have unlocked every reward. Legendary work.</p>'}
    </div>
  </div>`;
}


export function bindWardrobe(C, pane, redraw) {
  const root = $('.wd2', pane) || pane, w = worn(), tryIt = C.wdTry && itemById(C.wdTry);
  const view = { ...w }; if (tryIt) view[tryIt.slot] = tryIt.id;
  const m = People.mod;
  const stage = mountStage($('#wdStage', pane), { spec: youIn(view), worn: view, state: C.stage || (C.stage = {}), label: 'Your FDE, wearing your picks' });
  const cv = $('#wdStage canvas', pane); if (cv) cv.id = 'wdPreview';
  if (C.wdAct && stage) { stage.act(...C.wdAct); C.wdAct = null; }
  const put = (c, spec, dir = 'down', anim = 'idle', f = 0) => { const x = c && c.getContext && c.getContext('2d'); if (!x || !m || !spec) return; x.imageSmoothingEnabled = false; x.clearRect(0, 0, c.width, c.height); try { x.drawImage(frameOf(m, spec, dir, anim, f), 0, 0); } catch (e) { /* a picture is a nicety */ } };
  // pictures of you in each thing; point at one to see it walk
  $$('[data-thumb]', pane).forEach((c) => {
    const it = itemById(c.dataset.thumb), slot = c.dataset.slot;
    if (it && it.slot !== 'emote' && !SPRITE_SLOTS.includes(it.slot)) { icon(c, it.id, youIn(w), put); return; }
    if (it && it.slot === 'emote') { put(c, youIn(w), 'down', DEED[it.id] || 'wave', 1); icon(c, it.id); return; }
    const on = { ...w }; if (it) on[slot] = it.id; else delete on[slot];
    if (it && it.slot !== 'avatar') delete on.avatar;
    const spec = youIn(on), dir = slot === 'back' ? 'upright' : slot === 'ride' ? 'right' : 'downright';
    put(c, spec, dir);
    let t = null; const card = c.closest('button');
    card.addEventListener('pointerenter', (e) => { if (t || e.pointerType === 'touch') return; let f = 0; t = setInterval(() => { if (!c.isConnected) { clearInterval(t); return; } put(c, spec, dir, 'walk', f++ % 8); }, 80); });
    card.addEventListener('pointerleave', () => { clearInterval(t); t = null; put(c, spec, dir); });
  });
  const kept = sets();
  $$('[data-setcv]', pane).forEach((c) => { const s = kept[+c.dataset.setcv]; if (s) put(c, youIn(s)); });
  const go = (act = null) => { C.wdTry = null; C.wdAct = act; redraw(); };
  $$('[data-wdtab]', root).forEach(b => b.onclick = () => { sfx('click'); C.wdTab = b.dataset.wdtab; C.wdSel = null; go(); });
  $$('[data-msel]', root).forEach(b => b.onclick = () => { sfx('click'); C.wdMedal = b.dataset.msel || null; go(); });
  $$('[data-pin]', root).forEach(b => b.onclick = () => { const r = togglePin(b.dataset.pin); if (!r.ok) { sfx('fail'); C.toast(r.error); return; } sfx('pop'); go(r.on ? ['nod', 1] : null); });
  $$('[data-wear]', root).forEach(b => b.onclick = () => { const it = itemById(b.dataset.wear), r = equip(b.dataset.wear); sfx(r.ok ? 'pop' : 'fail'); C.wdSel = b.dataset.wear; go(r.ok && it && !['ride', 'avatar'].includes(it.slot) ? ['cheer', 1] : null); });
  $$('[data-off]', root).forEach(b => b.onclick = () => { unequip(b.dataset.off); sfx('click'); C.wdSel = null; go(); });
  $$('[data-try]', root).forEach(b => b.onclick = () => { sfx('click'); const id = b.dataset.try; C.wdSel = id; C.wdTry = C.wdTry === id ? null : id; redraw(); });
  $$('[data-pose]', root).forEach(b => b.onclick = () => { sfx('click'); C.wdSel = b.dataset.pose; go([DEED[b.dataset.pose] || 'wave', 4]); });
  $$('[data-goal]', root).forEach(b => b.onclick = () => { sfx('click'); const it = itemById(b.dataset.goal); if (!it) return; C.wdTab = it.slot; C.wdSel = it.id; C.wdTry = it.id; redraw(); });
  $$('[data-set]', root).forEach(b => b.onclick = () => { const i = +b.dataset.set, s = kept[i]; sfx('pop'); if (s) { setWorn(s); go(['cheer', 1]); } else { saveSet(i, wearable(w)); go(); } });
  $$('[data-setx]', root).forEach(b => b.onclick = () => { sfx('click'); saveSet(+b.dataset.setx, null); go(); });
  $$('[data-clear]', root).forEach(b => b.onclick = () => { sfx('click'); setWorn({}); go(); });
  $$('[data-shuffle]', root).forEach(b => b.onclick = () => {
    const ok = catalog().filter(i => i.ok && i.slot !== 'emote' && i.slot !== 'avatar'), out = {};
    for (const s of SLOTS) { const p = ok.filter(i => i.slot === s); if (p.length && Math.random() < (s === 'top' ? 0.8 : 0.5)) out[s] = p[Math.floor(Math.random() * p.length)].id; }
    sfx('pop'); setWorn(out); go(['cheer', 1]);
  });
  $$('[data-emote]', root).forEach(b => b.onclick = () => { const it = itemById(b.dataset.emote); if (!it) return; sfx('click'); C.closeSheet(); setTimeout(() => bus.emit('emote', { id: it.id }), 60); });
}
// Auras, trails and emotes have no clothes to show: a small you with the effect's icon beside it.
function icon(c, id, spec = null, put = null) {
  if (spec && put) put(c, spec, 'downright');
  const ic = iconCanvas(id, 2), x = c.getContext && c.getContext('2d'); if (!ic || !x) return;
  x.imageSmoothingEnabled = false; x.fillStyle = '#1b1726'; x.fillRect(28, 0, 20, 20); x.fillStyle = '#f6eedb'; x.fillRect(29, 1, 18, 18); x.drawImage(ic, 29, 1);
}
