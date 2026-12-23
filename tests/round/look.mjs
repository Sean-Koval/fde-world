// Runs in the page (page.evaluate(look, selector)): everything wrong with the window that is open, or with one part of the screen.
// Words too faint, too small or cut short, buttons too small to tap or with no name, anything off the side.
export function look(sel) {
  const win = (sel && document.querySelector(sel)) || document.querySelector('#round .rd-sheet .pane, #hud .gm-win, .gm-pane') || [...document.querySelectorAll('#hud [role="dialog"]')].find(e => e.getBoundingClientRect().width);
  if (!win) return null;
  const W = innerWidth, H = innerHeight, box = win.getBoundingClientRect(), touch = matchMedia('(pointer: coarse)').matches || W < 600;
  const say = e => (e.getAttribute('aria-label') || e.textContent || e.className || e.tagName).trim().replace(/\s+/g, ' ').slice(0, 36);
  const shown = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && +s.opacity > .05 && e.checkVisibility?.({ checkOpacity: true }) !== false; };
  const rgb = c => { const m = c.match(/[\d.]+/g); if (!m) return [0, 0, 0, 0]; const v = m.map(Number); return /^color\(srgb/.test(c) ? [v[0] * 255, v[1] * 255, v[2] * 255, v[3] ?? 1] : [v[0], v[1], v[2], v[3] ?? 1]; };
  const over = (a, b) => [0, 1, 2].map(i => a[i] * a[3] + b[i] * (1 - a[3])).concat(1);
  const lum = c => { const [r, g, b] = c.map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  // the colour behind an element; null when a picture is in the way and the colour can't be known
  const behind = e => { const stack = []; for (let n = e; n; n = n.parentElement) { const s = getComputedStyle(n); let c = rgb(s.backgroundColor); if (c[3] < .98 && /gradient/.test(s.backgroundImage)) { const g = (s.backgroundImage.match(/rgba?\([^)]*\)/g) || []).map(rgb).filter(x => x[3] > .9); if (g.length) c = [0, 1, 2].map(i => g.reduce((t, x) => t + x[i], 0) / g.length).concat(1); } // wood, sky: the middle of its colours
     if (c[3] > 0) stack.push(c); if (c[3] >= .98) break; if (/url\(/.test(s.backgroundImage)) return null; } return stack.reverse().reduce((a, c) => over(c, a), [20, 21, 40, 1]); };
  let least = 99; const out = { dim: [], tiny: [], small: [], wide: [], cut: [], noname: [], typed: [] };
  for (const e of win.querySelectorAll('*')) {
    if (e.closest('svg, .mv') || !shown(e)) continue; // names painted on a map are set for the map; the same places are in the list beside it
    const r = e.getBoundingClientRect(), s = getComputedStyle(e), own = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    const pans = (() => { for (let n = e.parentElement; n && n !== win; n = n.parentElement) if (/auto|scroll/.test(getComputedStyle(n).overflowX) && n.scrollWidth > n.clientWidth + 1) return true; return false; })();
    if (!pans && (r.right > Math.min(W, box.right) + 2 || r.left < Math.max(0, box.left) - 2)) out.wide.push(say(e));
    if (own) {
      const size = parseFloat(s.fontSize), bold = +s.fontWeight >= 600;
      least = Math.min(least, size * (e.currentCSSZoom || 1)); if (size < 11.5) out.tiny.push(`${say(e)} ${size}px`);
      if (e.scrollWidth > e.clientWidth + 2 && s.overflowX === 'hidden' && s.display !== 'inline') out.cut.push(say(e));
      const back = behind(e), off = e.closest('[disabled], [aria-disabled="true"], .locked, [aria-hidden="true"]');
      if (back && !off) {
        let al = 1; for (let n = e; n && n !== win; n = n.parentElement) al *= +getComputedStyle(n).opacity;
        const c = rgb(s.color); c[3] *= al; const k = ratio(over(c, back), back);
        if (k < (size >= 24 || (bold && size >= 18.6) ? 3 : 4.5)) out.dim.push(`${say(e)} ${k.toFixed(1)}`);
      }
      const t = [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('');
      if (/[\u{1F300}-\u{1FAFF}\u2190-\u21FF\u2600-\u27BF\u25A0-\u25FF]/u.test(t)) out.typed.push(say(e));
    }
    if (e.matches('button, a[href], input:not([type=hidden]), select, textarea, [role="button"], [role="tab"]')) {
      if (touch && (r.height < 36 || r.width < 32) && !e.matches('input[type=checkbox], input[type=radio], input[type=range]')) out.small.push(`${say(e)} ${Math.round(r.width)}x${Math.round(r.height)}`);
      const name = e.getAttribute('aria-label') || e.getAttribute('title') || e.textContent.trim() || (e.id && document.querySelector(`label[for="${e.id}"]`)?.textContent) || e.closest('label')?.textContent || e.getAttribute('placeholder') || e.getAttribute('aria-labelledby');
      if (!name) out.noname.push(e.id || e.className || e.tagName);
    }
  }
  const x = win.querySelector('#shX, [data-close], .gm-x, [aria-label="Close"]'), xr = x && x.getBoundingClientRect();
  return { ...out, least, fits: box.left >= -1 && box.right <= W + 1 && box.top >= -1 && box.bottom <= H + 1, mid: Math.abs((box.left + box.right) / 2 - W / 2) < 3, side: win.scrollWidth > win.clientWidth + 1,
    close: !!xr && xr.width > 0 && xr.top >= 0 && xr.bottom <= H && xr.right <= W + 1 && xr.left > W / 2, focus: win.contains(document.activeElement) || win === document.activeElement, box: [box.left, box.top, box.width, box.height].map(Math.round) };
}
