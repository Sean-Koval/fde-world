// Grounds painted when the page was built (tools/web/prebake.mjs): { ground_city_winter: { url, w, h, depth: () => the file with { w, h, runs } } }.
// Empty in the one-file build and while developing, where world/ground paints them in the browser.
import BAKED from 'virtual:fde-prebaked';
import { readRuns } from './runs.js';
export const baked = (key) => BAKED[key] || null;
export const bakedDepth = async (b) => { if (!b.depth) return null; const d = (await b.depth()).default; return { w: d.w, h: d.h, data: readRuns(d.runs, d.w * d.h) }; };
