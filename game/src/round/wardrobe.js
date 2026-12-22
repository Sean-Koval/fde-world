// Wardrobe tab in the career sheet: every badge reward, what it takes to unlock, a live preview of your FDE
// wearing it, emotes you can play, and the next rewards to aim for. State lives in core/cosmetics.js.
import './wardrobe.css';
import { esc } from '../core/text.js';
import { bus } from '../bus.js';
import { PROFILE, specOf, DEFAULT_LOOK } from '../core/profile.js';
import { RARITY, SLOTS, SLOT_LABELS, ITEMS, EMOTES, catalog, worn, equip, unequip, nextGoals, SPRITE_SLOTS } from '../core/cosmetics.js';
import { dressSheet, wornSpec, iconCanvas } from '../art/cosmetics.js';
import { $$, sfx, icon, glyph, People } from './dom.js';
const walkLabel = still => still ? `${glyph('walk')} Walk` : `${icon('still')} Stand`;
import { calmMotion } from '../core/settings.js';

const BLURB = {
  avatar: 'Become something else entirely.', hat: 'On your head.', face: 'Over your eyes.', back: 'On your back.',
  ride: 'Ride instead of walk. Rides are faster.', aura: 'Light that follows you.', trail: 'What you leave behind as you move.',
};
const DIRS = ['down', 'left', 'right', 'up'];

// The dressed sheet for a set of worn items, or null before people.js has loaded.
function sheetFor(w) {
  const m = People.mod; if (!m) return null;
  try {
    const look = PROFILE.p ? PROFILE.p.look : DEFAULT_LOOK;
    const spec = wornSpec(specOf(m.PLAYER_SPEC, look), w);
    const base = m.drawSpritesheet ? m.drawSpritesheet(spec) : m.spritesheetFor(spec);
    return SPRITE_SLOTS.some(s => w[s]) ? dressSheet(base, w) : base;
  } catch (e) { return null; }
}
const fhOf = sheet => Math.round(sheet.height / 4);
const colsOf = sheet => Math.max(1, Math.round(sheet.width / 16));
// Draw one frame at a whole-pixel scale, feet on the bottom edge of the canvas (ride frames are taller).
function drawFrame(cv, sheet, dir, col, under = null) {
  if (!cv || !sheet || !cv.getContext) return;
  const fh = fhOf(sheet), k = Math.max(1, Math.floor(cv.width / 16));
  const ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false; ctx.clearRect(0, 0, cv.width, cv.height);
  if (under) under(ctx, k);
  ctx.drawImage(sheet, col * 16, DIRS.indexOf(dir) * fh, 16, fh, Math.round((cv.width - 16 * k) / 2), cv.height - (fh + (under ? 3 : 0)) * k, 16 * k, fh * k);
}
// The same loops the world plays: breathe, blink and glance standing; eight frames a stride walking.
const IDLE_LOOP = [[0, 650], [1, 550], [0, 650], [1, 550], [2, 130], [0, 520], [1, 550], [3, 900], [0, 450], [1, 550]];
function colAt(sheet, walking, ms) {
  const cols = colsOf(sheet);
  if (walking) return cols >= 12 ? 4 + Math.floor(ms / 62) % 8 : 2 + Math.floor(ms / 111) % 4;
  if (cols < 12) return Math.floor(ms / 500) % 2;
  const total = IDLE_LOOP.reduce((a, [, d]) => a + d, 0);
  let t = ms % total;
  for (const [c, d] of IDLE_LOOP) { if (t < d) return c; t -= d; }
  return 0;
}
const calm = () => calmMotion();
// Under the figure on the big preview: a soft shadow, and the aura and trail you wear, so they show here too.
const AURA_RGB = { glow: '166,207,98', sparkle: '143,220,195', golden: '245,200,90' };
function stageUnder(view, dir, walking, ms) {
  return (ctx, k) => {
    const W = ctx.canvas.width, H = ctx.canvas.height, cx = W / 2, feet = H - 4 * k;
    const aura = AURA_RGB[view.aura];
    if (aura) {
      const pulse = calm() ? 0.5 : 0.5 + 0.18 * Math.sin(ms / 420);
      const g = ctx.createRadialGradient(cx, feet - 14 * k, 2 * k, cx, feet - 14 * k, 15 * k);
      g.addColorStop(0, `rgba(${aura},${pulse})`); g.addColorStop(1, `rgba(${aura},0)`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    // a small grassy pedestal, drawn in art pixels, with the shadow on top
    const px = (x, y, w, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(cx + x * k), Math.round(feet + y * k), w * k, k); };
    px(-9, 0, 18, '#3c6e47'); px(-10, 1, 20, '#2f5a3a'); px(-9, 2, 18, '#244634'); px(-7, 0, 2, '#4f8a57'); px(4, 0, 3, '#4f8a57');
    ctx.fillStyle = 'rgba(11,12,20,.4)'; ctx.fillRect(cx - 6 * k, feet, 12 * k, k);
    if (view.trail && walking && (dir === 'left' || dir === 'right')) {
      const back = dir === 'left' ? 1 : -1;
      if (view.trail === 'rainbow') {
        ['#dc6b4e', '#f5c85a', '#6aa84f', '#6db1dc', '#8c5aa0'].forEach((c, i) => { ctx.fillStyle = c; ctx.globalAlpha = 0.8; ctx.fillRect(back > 0 ? cx + 2 * k : 0, feet - (6 - i) * k, cx - 2 * k, k); });
        ctx.globalAlpha = 1;
      } else {
        ctx.fillStyle = '#8fdcc3';
        for (let i = 1; i <= 3; i++) { ctx.globalAlpha = 1 - i * 0.28; ctx.fillRect(cx + back * (i * 5 + ((ms / 120) | 0) % 2) * k - k, feet - (i % 2) * k, 2 * k, k); }
        ctx.globalAlpha = 1;
      }
    }
    if ((view.aura === 'sparkle' || view.aura === 'golden') && !calm()) {
      const n = Math.floor(ms / 180);
      ctx.fillStyle = view.aura === 'golden' ? '#fbe9a6' : '#fbf7ef';
      for (let i = 0; i < 3; i++) {
        const s = (n + i * 7) % 12, x = cx + ((i * 37 + n * 13) % 24 - 12) * k, y = feet - (6 + s * 2) * k;
        ctx.fillRect(x, y, k, k);
        if (s % 4 === 0) { ctx.fillRect(x - k, y, 3 * k, k); ctx.fillRect(x, y - k, k, 3 * k); }
      }
    }
  };
}

export function wardrobeHTML(C) {
  const cat = catalog(), w = worn(), got = cat.filter(i => i.ok).length;
  const tryId = C.wdTry && cat.find(i => i.id === C.wdTry && !i.ok) ? C.wdTry : null;
  const goals = nextGoals(3);
  const view = { ...w }; if (tryId) view[ITEMS.find(i => i.id === tryId).slot] = tryId;
  const legendary = Object.values(view).some(id => (ITEMS.find(i => i.id === id) || {}).rarity === 'legendary');
  const chip = r => `<span class="wd-rar r-${r}">${RARITY[r].label}</span>`;
  const meter = i => (i.need > 1 ? `<div class="cr-meter wd-meter"><i style="width:${Math.round(i.have / i.need * 100)}%"></i></div><small class="mute">${i.have} of ${i.need}</small>` : '');
  const emotes = cat.filter(i => i.slot === 'emote').map((i, n) => `<button class="wd-emote${i.ok ? '' : ' locked'}" data-emote="${i.id}" aria-label="${esc(i.label)}${i.ok ? `, key ${n + 1}` : ', locked'}" title="${esc(i.ok ? i.desc : i.how)}">
      <canvas data-icon="${i.id}" width="27" height="27"></canvas><b>${esc(i.label)}</b>${i.ok ? `<small>Key ${n + 1}</small>` : `<small class="lk">${esc(i.how)}</small>`}</button>`).join('');
  const slots = SLOTS.map(s => {
    const items = cat.filter(i => i.slot === s);
    const cur = w[s] || null;
    const cards = items.map(i => {
      const on = cur === i.id, tri = tryId === i.id;
      const btn = i.ok ? (on ? `<button class="btn sm ghost" data-off="${s}">Take off</button>` : `<button class="btn sm" data-wear="${i.id}">Wear</button>`)
        : `<button class="btn sm ghost" data-try="${i.id}">${tri ? 'Stop preview' : 'Preview'}</button>`;
      return `<div class="wd-item r-${i.rarity}${i.ok ? '' : ' locked'}${on ? ' on' : ''}${tri ? ' trying' : ''}" data-item="${i.id}">
        <canvas class="wd-thumb" data-thumb="${i.id}" width="32" height="84"></canvas>
        <div class="wd-info"><b>${esc(i.label)}</b> ${chip(i.rarity)}${on ? ' <span class="wd-worn">Wearing</span>' : ''}
          <small>${esc(i.desc)}</small>${i.ok ? '' : `<small class="lk">${icon('lock')} ${esc(i.how)}</small>${meter(i)}`}
          <div class="row">${btn}</div></div></div>`;
    }).join('');
    return `<h2>${SLOT_LABELS[s]}<small class="mute">${esc(BLURB[s])}</small></h2><div class="wd-grid">${cards}</div>`;
  }).join('');
  return `<div class="wd">
    <div class="cr-card wd-top">
      <div class="wd-stage${legendary ? ' wd-legend' : ''}"><canvas id="wdPreview" width="96" height="270" aria-label="Your FDE, wearing your picks"></canvas><div class="wd-dirs"><button class="btn sm ghost" data-turn="1" aria-label="Turn">${glyph('turn')} Turn</button><button class="btn sm ghost" data-walk="1">${walkLabel(C.wdStand)}</button></div></div>
      <div class="wd-side"><div class="cr-tag">Wardrobe, ${got} of ${ITEMS.length} unlocked</div>
        ${tryId ? `<p class="sm wd-trynote">Previewing a locked reward. ${esc(cat.find(i => i.id === tryId).how)}</p>` : '<p class="sm mute">Badges, Spire floors and Integration Yard systems unlock rewards. The rarer the reward, the harder it is to earn.</p>'}
        ${goals.length ? `<div class="cr-tag">Next to unlock</div>${goals.map(g => `<div class="wd-goal"><b>${esc(g.label)}</b> ${chip(g.rarity)}<small>${esc(g.how)}</small>${meter(g)}</div>`).join('')}` : '<p class="sm">You have unlocked every reward. Legendary work.</p>'}
      </div>
    </div>
    <h2>Emotes <small class="mute">Press 1 to ${EMOTES.length} in the city, or tap one here</small></h2>
    <div class="wd-emotes">${emotes}</div>
    ${slots}
  </div>`;
}

export function bindWardrobe(C, pane, redraw) {
  const w = worn();
  const view = { ...w };
  if (C.wdTry) { const it = ITEMS.find(i => i.id === C.wdTry); if (it) view[it.slot] = it.id; }
  // big preview: plays the same loops as the world (walk, or stand and breathe), turns, and shows your aura and trail
  const big = pane.querySelector('#wdPreview');
  pane.classList.toggle('wd-calm', calm());
  const sheet = sheetFor(view);
  let dir = C.wdDir || 'down';
  const t0 = performance.now();
  const thumbs = new Map();   // hovered thumbnails animate too
  const paint = () => {
    const ms = calm() ? 0 : performance.now() - t0, walking = !C.wdStand;
    drawFrame(big, sheet, dir, colAt(sheet || big, walking && !calm(), ms), stageUnder(view, dir, walking && !calm(), ms));
    for (const [cv, th] of thumbs) drawFrame(cv, th.sheet, th.dir, colAt(th.sheet, true, ms));
  };
  paint();
  if (C.wdTimer) clearInterval(C.wdTimer);
  C.wdTimer = setInterval(() => {
    if (!big || !big.isConnected) { clearInterval(C.wdTimer); C.wdTimer = null; return; }
    paint();
  }, 40);
  $$('[data-walk]', pane).forEach(b => b.onclick = () => { sfx('click'); C.wdStand = !C.wdStand; b.innerHTML = walkLabel(C.wdStand); });
  $$('[data-turn]', pane).forEach(b => b.onclick = () => { sfx('click'); dir = DIRS[(DIRS.indexOf(dir) + 1) % 4]; C.wdDir = dir; });
  // thumbnails: you, wearing that item with the rest of your outfit; point at one to see it move
  $$('[data-thumb]', pane).forEach(cv => {
    const it = ITEMS.find(i => i.id === cv.dataset.thumb); if (!it) return;
    if (SPRITE_SLOTS.includes(it.slot)) {
      const th = { sheet: sheetFor({ ...w, [it.slot]: it.id }), dir: it.slot === 'ride' || it.slot === 'back' ? 'left' : 'down' };
      if (!th.sheet) return;
      drawFrame(cv, th.sheet, th.dir, 0);
      const card = cv.closest('.wd-item') || cv;
      card.addEventListener('pointerenter', () => { if (!calm()) thumbs.set(cv, th); });
      card.addEventListener('pointerleave', () => { thumbs.delete(cv); drawFrame(cv, th.sheet, th.dir, 0); });
    } else {
      const ic = iconCanvas(it.id, 3); if (!ic) return;
      const ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false; ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.drawImage(ic, 2, 28, 27, 27);
    }
  });
  $$('[data-icon]', pane).forEach(cv => { const ic = iconCanvas(cv.dataset.icon, 3); if (ic) { const ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false; ctx.drawImage(ic, 0, 0); } });
  $$('[data-wear]', pane).forEach(b => b.onclick = () => { const r = equip(b.dataset.wear); sfx(r.ok ? 'pop' : 'fail'); C.wdTry = null; redraw(); });
  $$('[data-off]', pane).forEach(b => b.onclick = () => { unequip(b.dataset.off); sfx('click'); redraw(); });
  $$('[data-try]', pane).forEach(b => b.onclick = () => { sfx('click'); C.wdTry = C.wdTry === b.dataset.try ? null : b.dataset.try; redraw(); });
  $$('[data-emote]', pane).forEach(b => b.onclick = () => {
    const it = ITEMS.find(i => i.id === b.dataset.emote);
    if (!it || b.classList.contains('locked')) { sfx('fail'); return; }
    sfx('click'); C.closeSheet(); setTimeout(() => bus.emit('emote', { id: it.id }), 60);
  });
}
