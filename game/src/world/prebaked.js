// Grounds painted when the page was built (tools/web/prebake.mjs): { ground_city_winter: { url, w, h, depth: { w, h, runs } } }.
// Empty in the one-file build and while developing, where world/ground paints them in the browser.
import BAKED from 'virtual:fde-prebaked';
import { readRuns } from './runs.js';
export const baked = (key) => BAKED[key] || null;
export const bakedDepth = (b) => b.depth && { w: b.depth.w, h: b.depth.h, data: readRuns(b.depth.runs, b.depth.w * b.depth.h) };
