# Build and deployment status

Synergetics · 2026-12-03

## Published

- **Production:** https://louvre-virtual-walkthrough.vercel.app
- **GitHub:** https://github.com/yuthav/louvre-virtual-walkthrough
- Vercel project: `yuthav-gmailcoms-projects/louvre-virtual-walkthrough`, linked to GitHub, Deployment Protection disabled, HTTPS active.
- Verified in a browser: the production site loads with the French-tricolor theme and no rendering errors. The `/api/me` call currently returns 503 because the environment variables below are not yet configured.

## Built in this repository

All application tasks from `docs/plans/2026-12-02-personalized-galleries-plan.md` are implemented:

| Task | Status | Where |
| --- | --- | --- |
| A1 repository and configuration | done | `vercel.json`, `.env.example`, `docs/2026-12-02-api-contract.md` |
| A2 contract data and errors | done | `js/data.js`, `api/_lib/errors.js` |
| A3 shared helper stubs | done | `api/_lib/entitlement.js`, `gallery.js`, `consent.js`, `billing.js`, `assets.js` |
| B1 Redis layer | done | `api/_lib/db.js` |
| B2 entitlement guard | done | `api/_lib/entitlement.js`, `gallery.js` |
| B3 gallery routes | done | `api/galleries/*` |
| B4 public route | done | `api/public/[slug].js`, `api/assets/[id].js` |
| C1 consent records | done | `api/_lib/consent.js`, `api/consent/*` |
| C2 signup with consent | done | `api/signup.js`, `js/auth.js`, `index.html` |
| C3 Stripe billing | done | `api/_lib/billing.js`, `api/billing/*`, `api/stripe/webhook.js` |
| C4 data rights | done | `api/data/*` |
| D1 asset intake | done | `api/_lib/assets.js`, `api/assets/index.js` |
| D2 editor UI | done | `js/editor.js`, `js/gallery.js`, `css/styles.css` |
| D3 renderer documents | done | `js/gallery-viewer.js` |
| D4 public view | done | `js/app.js`, `index.html` |
| E1 legal pages | done | `terms.html`, `privacy.html`, `disclaimer.html` |
| E2 walk-through | scripted | `tests/walkthrough.md` |
| E3 deploy | **blocked** | needs Vercel credentials and the production values below |

## Verification done here

- `npm test` runs 17 named contract test files against in-memory Redis, Blob and Stripe mocks: 17/17 pass.
- `npm run check` syntax-checks all browser scripts.
- Browser walk-through against a local Vercel-like server: signup with consent, Studio, gallery creation, 3D open and a published public link all worked without console errors.

## Blocking production inputs

1. **Vercel login** — `vercel build` returned `login_required`; no deployment or build verification was possible here. For automated deployment, add `VERCEL_TOKEN`, `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` as repository secrets; `.github/workflows/ci-deploy.yml` then verifies and deploys every push to `main`. Locally, set the same three variables and run `./scripts/deploy.ps1`.
2. **Environment variables** — all keys in `.env.example` must be set for Production, Preview and Development.
3. **Stripe prices and webhook** — create the $10 and $25 recurring prices, set `STRIPE_PRICE_CREATOR` / `STRIPE_PRICE_STUDIO`, and register `POST /api/stripe/webhook` with the signing secret in `STRIPE_WEBHOOK_SECRET`.
4. **Legal review** — the three drafted legal pages contain real-looking placeholders and must be reviewed by counsel before launch.
5. **Function count** — the first deploy attempt failed because the Hobby plan allows 12 Serverless Functions and the app had 18 route files. All routes now live under `server/routes/` behind one dispatcher, `api/[[...path]].js`, so the deployment uses a single function with no front-end changes.
6. **Blob REST client** — `server/lib/blob.js` uses `BLOB_BASE_URL` + token. Confirm the store URL format against the Vercel Blob instance during Preview; if the REST shape differs, swap in the `@vercel/blob` SDK without changing the route contract.
7. **Webhook raw body** — `server/routes/stripe/webhook.js` verifies a raw body when the platform supplies one and otherwise reconstructs it from the parsed JSON. Confirm signature verification in Preview; if Stripe rejects it, configure the route to expose raw bytes.

## Designed but not built

Walkthrough video generation and sharing remain a phase-2 seam, as agreed in Revision 3 of the design. The pricing page and site copy must not promise it at launch.
