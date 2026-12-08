# Build and deployment status

Synergetics · 2026-12-03

## Published

- **Production:** https://louvre-virtual-walkthrough.vercel.app
- **GitHub:** https://github.com/yuthav/louvre-virtual-walkthrough
- Vercel project: `yuthav-gmailcoms-projects/louvre-virtual-walkthrough`, linked to GitHub, Deployment Protection disabled, HTTPS active.
- Verified in a browser: the production site loads with the French-tricolor theme and no rendering errors. Accounts, galleries, country starter galleries and photo storage were verified live on 2026-12-09.
- Live smoke test (2026-12-09): signup → `/api/me` → signin → `/api/galleries` → asset upload → private asset GET → asset DELETE all returned expected results. Nested routes (`/api/data/export`, `/api/stripe/webhook`, `/api/assets/:id`, `/api/public/:slug`) reach the function.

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
| E3 deploy | done | Vercel Production + GitHub CI |

## Verification done here

- `npm test` runs 19 named contract test files against in-memory Redis, Blob and Stripe mocks: 19/19 pass.
- `npm run check` syntax-checks all browser scripts and the API dispatcher/server modules.
- Browser walk-through against a local Vercel-like server: signup with consent, Studio, gallery creation, 3D open and a published public link all worked without console errors.

## Remaining before commercial launch

1. **Stripe prices and webhook** — verify the $10/$25 recurring prices in `STRIPE_PRICE_CREATOR` / `STRIPE_PRICE_STUDIO`, register `POST /api/stripe/webhook` with the signing secret in `STRIPE_WEBHOOK_SECRET`, and run one test-mode checkout end-to-end.
2. **Legal review** — the three drafted legal pages must be reviewed by counsel before launch.
3. **Webhook raw body** — `server/routes/stripe/webhook.js` verifies a raw body when the platform supplies one and otherwise reconstructs it from the parsed JSON. Confirm signature verification with a real Stripe test event.

## Resolved during deployment

- **Vercel login / build** — CLI login succeeded; `outputDirectory: "."` and a no-op build script fixed the static build; GitHub CI is connected on push to `main`.
- **Function count** — the Hobby 12-function cap was hit with 18 route files. All routes now live under `server/routes/` behind a single dispatcher, `api/[...path].js`.
- **Nested API routing** — Vercel's generated route matched only one path segment; an explicit `/api/(.*)` rewrite in `vercel.json` now sends every depth to the dispatcher.
- **Upstash REST format** — the single-command endpoint needs a flat command array; `server/lib/db.js` was corrected after a live 502 (`unsupported arg type: "["`).
- **Blob REST client** — `server/lib/blob.js` now uses Vercel Blob's REST API (PUT `/?pathname=`, private CDN GET, POST `/delete`); live upload/get/delete verified.
- **Environment variables** — the nine keys in `.env.example` are configured in Vercel and activated by a redeploy.

## Designed but not built

Walkthrough video generation and sharing remain a phase-2 seam, as agreed in Revision 3 of the design. The pricing page and site copy must not promise it at launch.
