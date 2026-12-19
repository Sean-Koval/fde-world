// Hosting files: the GKE manifests parse and fit together, the models config loads, nothing secret is committed,
// and the Docker image copies what the server imports.
//   node tests/server/deploy.test.mjs
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';
import { makeGateway } from '../../server/lib/gateway.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const G = join(ROOT, 'deploy', 'gke');
let failed = false;
const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) failed = true; };

const kz = yaml.load(readFileSync(join(G, 'kustomization.yaml'), 'utf8'));
check(kz.resources.every(f => existsSync(join(G, f))), 'every kustomize resource file exists');
const docs = kz.resources.flatMap(f => yaml.loadAll(readFileSync(join(G, f), 'utf8')).filter(Boolean));
const by = k => docs.filter(d => d.kind === k);
check(docs.every(d => d.apiVersion && d.kind && d.metadata && d.metadata.name), `${docs.length} manifests parse with apiVersion, kind and name`);
const dep = by('Deployment')[0], app = dep.spec.template.spec.containers.find(c => c.name === 'game-api');
const ports = Object.fromEntries(app.ports.map(p => [p.name, p.containerPort]));
check(ports.web === 8080 && ports.upload === 8081, 'container ports match the server defaults (web 8080, upload 8081)');
check(app.readinessProbe.httpGet.path === '/healthz' && app.securityContext.readOnlyRootFilesystem === true && dep.spec.template.spec.securityContext.runAsNonRoot, 'probes on /healthz, read-only root, non-root');
const svc = Object.fromEntries(by('Service').map(s => [s.metadata.name, s.spec.ports[0].targetPort]));
check(svc['fde-web'] === 'web' && svc['fde-upload'] === 'upload', 'web and upload Services point at their own ports');
const iap = by('GCPBackendPolicy').find(p => p.spec.default.iap);
check(iap && iap.spec.default.iap.enabled === true && iap.spec.targetRef.name === 'fde-web', 'IAP is on for the web Service');
check(!by('GCPBackendPolicy').some(p => p.spec.default.iap && p.spec.targetRef.name === 'fde-upload'), 'the upload Service has no IAP (tokens only)');
const routes = by('HTTPRoute');
check(routes.some(r => r.spec.rules[0].backendRefs[0].name === 'fde-web') && routes.some(r => r.spec.rules[0].backendRefs[0].name === 'fde-upload' && r.spec.rules[0].matches[0].path.value === '/api/v1/'), 'routes: site to web, /api/v1/ on the upload host to upload');
const env = (kz.configMapGenerator.find(c => c.name === 'fde-env') || {}).literals || [];
check(env.includes('AUTH=iap') && env.some(l => l.startsWith('IAP_AUDIENCE=')), 'hosted config uses IAP sign-in');
const all = readdirSync(G).map(f => readFileSync(join(G, f), 'utf8')).join('\n');
check(!/sk-ant-|sk-[A-Za-z0-9]{20}|AIza[0-9A-Za-z_-]{20}|BEGIN [A-Z ]*PRIVATE KEY|ya29\./.test(all), 'no keys or tokens committed in deploy/');
const models = JSON.parse(readFileSync(join(G, 'models.json'), 'utf8'));
let gw = null; try { gw = makeGateway(models, { env: {}, fetchFn: async () => ({}), log: () => {} }); } catch (e) { /* fail below */ }
check(gw && gw.tiers().join() === 'quick,default,complex' && Object.values(models.providers).every(p => p.kind === 'vertex-claude'), 'models.json loads: every job on Claude on Google Cloud, no key needed');
const ex = JSON.parse(readFileSync(join(ROOT, 'server', 'models.example.json'), 'utf8'));
check(!!makeGateway(ex, { env: {}, fetchFn: async () => ({}), log: () => {} }), 'server/models.example.json loads');
const df = readFileSync(join(ROOT, 'Dockerfile'), 'utf8');
check(['server', 'game/src/core', 'game/src/data'].every(p => df.includes(`COPY ${p} ./${p}`)) && /FDE_PUBLIC=1 npx vite build game/.test(df) && /COPY --from=build \/app\/game\/dist-public/.test(df) && /USER node/.test(df), 'Dockerfile builds the public page (no facts), copies the server, core and data, runs as node');
console.log(failed ? '\ndeploy tests FAILED' : '\ndeploy tests passed');
process.exit(failed ? 1 : 0);
