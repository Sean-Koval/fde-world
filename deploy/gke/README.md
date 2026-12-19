# Hosting the team server on GKE

One small Node service on GKE Autopilot behind Identity-Aware Proxy, Postgres on Cloud SQL, and models through
Claude on Google Cloud with Workload Identity (no key). The service keeps the answer keys, runs the referee and the
scoring, and writes every board row itself. Nothing in this folder has been applied to a real project yet.

Two hostnames, one Deployment:

| Host | Service | Sign-in | Serves |
|---|---|---|---|
| `REPLACE_HOST` (e.g. fde.example.com) | `fde-web` (port 8080) | IAP, company accounts | the game page, `/board`, the whole API, model calls |
| `REPLACE_UPLOAD_HOST` (e.g. upload.fde.example.com) | `fde-upload` (port 8081) | upload tokens | `/api/v1/rounds*`, `/api/v1/practice`, `/api/v1/me`, `/api/v1/leaderboard` |

Local players make an upload token on `https://REPLACE_HOST/board` and run
`npm run play -- --backend claude-code --server https://REPLACE_UPLOAD_HOST --token-file ~/.fde-token`.

## One-time setup (you run these; nothing here creates resources for you)

Replace `PROJECT`, `REGION` (e.g. us-central1) and `PROJECT_NUMBER`.

```
gcloud services enable container.googleapis.com sqladmin.googleapis.com aiplatform.googleapis.com \
  iap.googleapis.com artifactregistry.googleapis.com certificatemanager.googleapis.com --project PROJECT

# Claude on Google Cloud: enable the Claude models you use (Haiku 5.5, Sonnet 5.5) in Model Garden for PROJECT.

gcloud container clusters create-auto fde --region REGION --project PROJECT
gcloud artifacts repositories create fde --repository-format docker --location REGION --project PROJECT
gcloud builds submit --tag REGION-docker.pkg.dev/PROJECT/fde/fde-world:latest .     # from the repo root

gcloud sql instances create fde-db --database-version POSTGRES_16 --tier db-f1-micro --region REGION \
  --network default --no-assign-ip --project PROJECT
gcloud sql databases create fde --instance fde-db --project PROJECT
gcloud sql users create fde --instance fde-db --password 'CHOOSE_ONE' --project PROJECT

gcloud compute addresses create fde-ip --global --project PROJECT
# Certificate: a Google-managed certificate for both hosts, named REPLACE_CERT_NAME in gateway.yaml.
gcloud compute ssl-certificates create fde-cert --domains REPLACE_HOST,REPLACE_UPLOAD_HOST --global --project PROJECT
# Point both hostnames' DNS A records at the fde-ip address.
```

Workload Identity: the pods run as the Kubernetes service account `fde-game` in namespace `fde-game`. Grant it the
two roles directly (principal identifier form):

```
P=principal://iam.googleapis.com/projects/PROJECT_NUMBER/locations/global/workloadIdentityPools/PROJECT.svc.id.goog/subject/ns/fde-game/sa/fde-game
gcloud projects add-iam-policy-binding PROJECT --role roles/aiplatform.user --member "$P"
gcloud projects add-iam-policy-binding PROJECT --role roles/cloudsql.client --member "$P"
```

Fill the `REPLACE_` values in `kustomization.yaml`, `deployment.yaml`, `gateway.yaml` and `models.json`, then:

```
kubectl create namespace fde-game
kubectl -n fde-game create secret generic fde-db --from-literal=url='postgres://fde:CHOOSE_ONE@127.0.0.1:5432/fde'
kubectl apply -k deploy/gke
```

IAP: in the console, IAP lists the `fde-web` backend once the Gateway is up. Grant your Google group
`IAP-secured Web App User` on it. Then copy the backend service's audience
(`/projects/PROJECT_NUMBER/global/backendServices/ID`, shown in IAP's "Get JWT audience code") into `IAP_AUDIENCE`
in `kustomization.yaml` and apply again. The server rejects every request without a valid IAP header for that audience.

## Notes

- `policies.yaml` turns IAP on for `fde-web` with the Google-managed OAuth client. Older GKE versions need
  `clientID` and `oauth2ClientSecret`; check GKE's "Configure Gateway resources" page for your version.
- The upload host has no IAP on purpose: local play can't pass a browser sign-in, so it uses upload tokens, which
  the server stores only as hashes and which reach only the round and board routes.
- Models: `models.json` puts every job on Claude on Google Cloud (Haiku 5.5 for referee and voice, Sonnet 5.5 for the
  grader). Remove a role to keep that job scripted. A provider that needs a key reads it from an environment variable
  set from a Kubernetes Secret (see the commented block in `deployment.yaml`).
- Model calls from the hosted page go through `POST /api/v1/sample`, which takes the prompt the page built. Only
  signed-in people reach it, at most 600 calls an hour each, 40,000 characters a prompt, capped output per job.
  Moving prompt building onto the server (the page sends only the role and the player's words) is a follow-up.
- Rough cost for 20 people, from the plan doc: about $70 to $110 a month without a GPU.
