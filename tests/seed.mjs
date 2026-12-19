// Seed localStorage for a browser test on the page's first load only.
// Tests used to guard their "wipe and seed" script with a sessionStorage flag, so a reload would keep the save the
// test had just made. On a file:// page that flag is not reliable: now and then a reload starts with empty
// sessionStorage, the guard runs again, and it wipes localStorage, so the reloaded page finds no saved round (and a
// first-launch offer shows instead). Here the seed script is registered for one navigation and then removed, so later
// reloads and navigations never run it.
//   const unseed = await seedFirstLoad(page, (s) => { localStorage.clear(); ... }, settings);
//   await page.goto(URL); await unseed();
export async function seedFirstLoad(page, fn, ...args) {
  const { identifier } = await page.evaluateOnNewDocument(fn, ...args);
  let done = false;
  return async () => { if (done) return; done = true; await page.removeScriptToEvaluateOnNewDocument(identifier); };
}
