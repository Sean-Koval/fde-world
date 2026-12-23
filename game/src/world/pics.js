// The big pictures, fetched and decoded away from the main thread. The published page starts on the ones the first street
// needs before any script has arrived (window.__pics, written by game/vite.config.js); this picks those up.
//   pic(key, url) -> a promise of something that can be drawn (ImageBitmap or Image)
const early = (typeof window !== 'undefined' && window.__pics) || {};
const image = (url) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('picture failed to load')); i.src = url; });
async function load(url) {
  if (/^https?:/.test(new URL(url, location.href).protocol) && window.createImageBitmap) {
    try { const r = await fetch(url); if (r.ok) return await createImageBitmap(await r.blob(), { premultiplyAlpha: 'premultiply' }); } catch (e) { /* the plain way, below */ }
  }
  return image(url);
}
export const pic = (key, url) => (early[key] ||= load(url).catch((e) => { early[key] = null; throw e; }));
// Adds it to Phaser's textures under that key. Resolves to false if it could not be loaded (the game draws a stand-in).
export async function picTexture(T, key, url) {
  if (T.exists(key)) return true;
  try {
    let p; try { p = await pic(key, url); } catch (e) { p = await load(url); }  // an early try that failed gets a second one
    if (!T.exists(key)) T.addImage(key, p);
    return true;
  } catch (e) { console.warn('[world] picture failed to load', key); return false; }
}
