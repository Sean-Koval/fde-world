// Paints the maps in a worker, so the street never stops for one (world/painter.js is the page's end of it).
//   in:  { art: { city: url, ... } }                       the building sheets, for the little pictures
//        { id, list, o }                                   o: what paintMap() takes, without P and sites; o.only: a place's own sites
//   out: { id, map: ImageBitmap } or { id, error }
import './ahead/plain.js';
import { paintMap } from './mapart.js';
import { mapPlaces, mapSites } from './mapdata.js';
import { giveAtlas } from './mapicons.js';

let ready = null;
const got = {};
const sheets = (art) => Promise.all(Object.entries(art).map(async ([name, url]) => { const r = await fetch(url); if (!r.ok) throw new Error(url); giveAtlas(name, await createImageBitmap(await r.blob())); }));
self.onmessage = async ({ data }) => {
  if (data.art) { ready = sheets(data.art).then(() => { got.art = true; }); ready.catch(() => {}); return; }
  const { id, list, o } = data;
  try {
    await ready;
    const sites = mapSites(list), cv = paintMap({ ...o, P: mapPlaces(list), sites: o.only ? sites.filter((s) => s.place === o.only) : sites });
    const map = cv.transferToImageBitmap(); self.postMessage({ id, map }, [map]);
  } catch (e) { self.postMessage({ id, error: String(e && e.message || e) }); }
};
