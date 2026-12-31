// How long something may take here: `ms`, or `frames` frames on a computer that can't keep up. A software renderer with
// other tests beside it draws five frames a second, and a ride made of tweens and frames takes that much longer on it.
export async function allowed(page, ms, frames) {
  const gap = await page.evaluate(() => new Promise(done => { let n = 0; const t0 = performance.now(); const f = () => { n++; performance.now() - t0 < 1000 ? requestAnimationFrame(f) : done((performance.now() - t0) / n); }; requestAnimationFrame(f); }));
  return Math.max(ms, Math.round(frames * gap));
}
