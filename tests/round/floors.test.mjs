import { loadPlans, run } from './floors.cases.mjs';
let failed = 0; const check = (ok, m) => { console.log((ok ? 'ok   ' : 'FAIL ') + m); if (!ok) failed++; };
await loadPlans(); run(check); console.log(failed ? `${failed} failed` : 'all floor checks passed'); process.exit(failed ? 1 : 0);
