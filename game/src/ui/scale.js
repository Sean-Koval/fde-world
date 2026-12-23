// How big the interface is drawn. A laptop shows it at its own size; on a bigger window every panel, button and line of
// text grows together, in steps, so a menu on a 27-inch monitor reads like one on a laptop and nothing is stretched.
// The street and the rooms are not touched: the canvas picks its own zoom (world/density.js).
//
// The layers in LAYERS (ui.css) carry `zoom: var(--k)`. Inside them a CSS pixel is k pixels on the page, so:
//   - code that turns a place on the page (a pointer, getBoundingClientRect, the canvas, innerWidth) into a style or a
//     scroll position goes through here: rectOf(el), pointOf(event), uiW(), uiH(), or divides by uiK()
//   - offsetWidth, clientWidth, scrollTop and style lengths are already the interface's own pixels
//   - stylesheets write calc(90 * var(--vh)) and calc(90 * var(--vw)), never 90vh or 90vw (tests/round/scale.test.mjs)
const STEPS = [3, 2, 1.5, 1.25];
const MIN_W = 1420, MIN_H = 740; // what a step has to leave: at least a laptop's worth of room, so no layout for small windows kicks in

export function scaleFor(w, h) { return STEPS.find(k => w / k >= MIN_W && h / k >= MIN_H) || 1; }

let k = 1;
// Pixel art at one and a half times its size can't have even pixels. The icon sheet is enlarged four times with hard
// edges first and then drawn smoothly from that, so each pixel keeps its shape and only its rim is blended.
let soft = null;
function sharpIcons() {
  const el = document.documentElement, need = (k * (window.devicePixelRatio || 1)) % 1 !== 0; el.classList.toggle('ui-soft', false); el.style.removeProperty('--ui-sheet'); if (!need) return;
  const src = getComputedStyle(el).getPropertyValue('--ui-sheet').match(/url\(["']?(.*?)["']?\)/)?.[1]; if (!src && !soft) return;
  const put = () => { el.style.setProperty('--ui-sheet', `url(${soft})`); el.classList.add('ui-soft'); }; if (soft) { put(); return; }
  const im = new Image(); im.onload = () => { try { const c = document.createElement('canvas'); c.width = im.width * 4; c.height = im.height * 4; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(im, 0, 0, c.width, c.height); soft = c.toDataURL(); if ((k * (window.devicePixelRatio || 1)) % 1 !== 0) put(); } catch (e) { /* the plain sheet stays */ } }; im.src = src;
}
const can = () => typeof Element !== 'undefined' && 'currentCSSZoom' in Element.prototype; // a browser that measures zoomed boxes the standard way
export const uiK = () => k;
export const uiW = () => window.innerWidth / k;
export const uiH = () => window.innerHeight / k;
// a box on the page, in the interface's own pixels
export function rectOf(el) { const r = el.getBoundingClientRect(); return k === 1 ? r : { left: r.left / k, top: r.top / k, right: r.right / k, bottom: r.bottom / k, width: r.width / k, height: r.height / k }; }
export const pointOf = e => [e.clientX / k, e.clientY / k];

export function fitScale() {
  const n = can() ? scaleFor(window.innerWidth, window.innerHeight) : 1; if (n === k && document.documentElement.style.getPropertyValue('--k')) return k;
  k = n; document.documentElement.style.setProperty('--k', String(k)); document.documentElement.classList.toggle('ui-big', k > 1); if (document.readyState !== 'loading') sharpIcons(); return k;
}
if (typeof window !== 'undefined' && typeof document !== 'undefined' && document.documentElement?.style) {
  fitScale(); window.addEventListener('resize', fitScale); // before any other resize handler: this file loads first (main.js)
  if (document.readyState !== 'complete') window.addEventListener('load', sharpIcons, { once: true });
}
