// Runs any browser suite on a big monitor instead of the laptop size it asks for (phone sizes are left alone):
//   node --import ./tests/bigview.mjs tests/world/works.mjs --no-build          2560 x 1440
// The picture is drawn at half its pixels, or a computer with no graphics card would be too slow to walk about in.
//   BIG=3440x1440 node --import ./tests/bigview.mjs tests/world/yard.mjs --no-build
import puppeteer from 'puppeteer';
const [W, H] = (process.env.BIG || '2560x1440').split('x').map(Number), launch = puppeteer.launch.bind(puppeteer), done = new WeakSet();
const wrap = page => { const proto = Object.getPrototypeOf(page); if (done.has(proto)) return; done.add(proto); const set = proto.setViewport;
  proto.setViewport = function (v) { return set.call(this, v && !v.isMobile && !v.hasTouch && v.width >= 1200 ? { ...v, width: W, height: H, deviceScaleFactor: 0.5 } : v); };
  const go = proto.goto; proto.goto = async function (...a) { if (!this.__fine) { this.__fine = 1; await this.evaluateOnNewDocument(() => { try { localStorage.setItem('fdeg2.world.quality', '"high"'); } catch (e) { /* none */ } }); } return go.apply(this, a); }; };
puppeteer.launch = async o => { const b = await launch(o); const [p] = await b.pages(); if (p) wrap(p); return b; };
