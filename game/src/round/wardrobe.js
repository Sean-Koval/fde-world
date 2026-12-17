// Wardrobe tab in the career sheet: every badge reward, what it takes to unlock, a live preview of your FDE
// wearing it, emotes you can play, and the next rewards to aim for. State lives in core/cosmetics.js.
import './wardrobe.css';
import { esc } from '../core/text.js';
import { bus } from '../bus.js';
import { PROFILE, specOf, DEFAULT_LOOK } from '../core/profile.js';
import { RARITY, SLOTS, SLOT_LABELS, ITEMS, EMOTES, catalog, worn, equip, unequip, nextGoals, SPRITE_SLOTS } from '../core/cosmetics.js';
import { dressSheet, wornSpec, iconCanvas } from '../art/cosmetics.js';
import { $$, sfx, People } from './dom.js';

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
function drawFrame(cv, sheet, dir, col) {
  if (!cv || !sheet || !cv.getContext) return;
  const ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false; ctx.clearRect(0, 0, cv.width, cv.height);
  ctx.drawImage(sheet, col * 16, DIRS.indexOf(dir) * 32, 16, 32, 0, 0, cv.width, cv.height);
}

export function wardrobeHTML(C) {
  const cat = catalog(), w = worn(), got = cat.filter(i => i.ok).length;
  const tryId = C.wdTry && cat.find(i => i.id === C.wdTry && !i.ok) ? C.wdTry : null;
  const goals = nextGoals(3);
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
      return `<div class="wd-item${i.ok ? '' : ' locked'}${on ? ' on' : ''}${tri ? ' trying' : ''}" data-item="${i.id}">
        <canvas class="wd-thumb" data-thumb="${i.id}" width="32" height="64"></canvas>
        <div class="wd-info"><b>${esc(i.label)}</b> ${chip(i.rarity)}${on ? ' <span class="wd-worn">Wearing</span>' : ''}
          <small>${esc(i.desc)}</small>${i.ok ? '' : `<small class="lk">🔒 ${esc(i.how)}</small>${meter(i)}`}
          <div class="row">${btn}</div></div></div>`;
    }).join('');
    return `<h2>${SLOT_LABELS[s]}<small class="mute"> · ${esc(BLURB[s])}</small></h2><div class="wd-grid">${cards}</div>`;
  }).join('');
  return `<div class="wd">
    <div class="cr-card wd-top">
      <div class="wd-stage"><canvas id="wdPreview" width="96" height="192" aria-label="Your FDE, wearing your picks"></canvas><div class="wd-dirs"><button class="btn sm ghost" data-turn="1" aria-label="Turn">↻ Turn</button></div></div>
      <div class="wd-side"><div class="cr-tag">Wardrobe · ${got} of ${ITEMS.length} unlocked</div>
        ${tryId ? `<p class="sm wd-trynote">Previewing a locked reward. ${esc(cat.find(i => i.id === tryId).how)}</p>` : '<p class="sm mute">Badges, Spire floors and Integration Yard systems unlock rewards. The rarer the reward, the harder it is to earn.</p>'}
        ${goals.length ? `<div class="cr-tag">Next to unlock</div>${goals.map(g => `<div class="wd-goal"><b>${esc(g.label)}</b> ${chip(g.rarity)}<small>${esc(g.how)}</small>${meter(g)}</div>`).join('')}` : '<p class="sm">You have unlocked every reward. Legendary work.</p>'}
      </div>
    </div>
    <h2>Emotes<small class="mute"> · Press 1 to ${EMOTES.length} in the city, or tap one here</small></h2>
    <div class="wd-emotes">${emotes}</div>
    ${slots}
  </div>`;
}

export function bindWardrobe(C, pane, redraw) {
  const w = worn();
  const view = { ...w };
  if (C.wdTry) { const it = ITEMS.find(i => i.id === C.wdTry); if (it) view[it.slot] = it.id; }
  // big preview: walks in place and turns
  const big = pane.querySelector('#wdPreview');
  const sheet = sheetFor(view);
  let dir = C.wdDir || 'down', col = 0;
  drawFrame(big, sheet, dir, 2);
  if (C.wdTimer) clearInterval(C.wdTimer);
  C.wdTimer = setInterval(() => {
    if (!big || !big.isConnected) { clearInterval(C.wdTimer); C.wdTimer = null; return; }
    col = (col + 1) % 4; drawFrame(big, sheet, dir, 2 + col);
  }, 140);
  $$('[data-turn]', pane).forEach(b => b.onclick = () => { sfx('click'); dir = DIRS[(DIRS.indexOf(dir) + 1) % 4]; C.wdDir = dir; });
  // thumbnails: you, wearing that item with the rest of your outfit
  $$('[data-thumb]', pane).forEach(cv => {
    const it = ITEMS.find(i => i.id === cv.dataset.thumb); if (!it) return;
    if (SPRITE_SLOTS.includes(it.slot)) drawFrame(cv, sheetFor({ ...w, [it.slot]: it.id }), it.slot === 'ride' ? 'left' : 'down', 0);
    else {
      const ic = iconCanvas(it.id, 3); if (!ic) return;
      const ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false; ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.drawImage(ic, 2, 18, 27, 27);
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
