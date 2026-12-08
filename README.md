# Le Louvre — Virtual Walkthrough & Gallery Studio

**Live:** https://louvre-virtual-walkthrough.vercel.app

A browser-based 3D Louvre walkthrough with a **Gallery Studio**: signed-in users can own multiple galleries, each on its own plan, customise rooms and walls, place their own photos, publish a read-only link, and export or erase their data.

## What is built

- **Auth gate** — email sign-up/sign-in, server-side scrypt hashes, HttpOnly signed cookies, age confirmation and separate, versioned, evidenced consents.
- **Personal starter gallery** — choose a country at signup or let the site detect it from your connection; free accounts begin with a gallery of four curated works from that country (G20, plus a random European set for the EU), with a curator's note. Click any label to remove it or use **Make this gallery mine** to clear the curation and start with an empty room.
- **Curated tour** — five procedurally built Louvre galleries, 15 works, keyboard navigation, minimap and discovery tracking.
- **Gallery Studio** at `/studio` (or the ✦ button) — create a free gallery or a paid one via Stripe Checkout, rename it, add rooms and floors, change wall colours and preset decor, upload photos into wall slots, publish/unpublish a share link.
- **Public galleries** at `/g/<slug>` — read-only 3D view, no account required, no edit controls, no private fields.
- **Plans, per gallery** — Free (1 room / 5 photos), Creator $10/mo (4 rooms / 100 photos), Studio $25/mo (8 rooms / 2 floors / 300 photos). One Stripe customer, one subscription, one item per gallery; the account is billed the total.
- **Data rights** — JSON export and explicitly confirmed erasure with pseudonymised append-only logs.

## Run locally

A plain static server cannot run the API. Use the Vercel CLI:

```bash
npm i -g vercel
cp .env.example .env.local   # fill in the values below
vercel dev                   # http://localhost:3000
```

Environment variables (Vercel Project Settings → Environment Variables, all environments):

- `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` — Upstash Redis
- `BLOB_BASE_URL`, `BLOB_READ_WRITE_TOKEN` — photo object storage
- `AUTH_SECRET` — session signing, generate with `openssl rand -hex 32`
- `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`
- `STRIPE_PRICE_CREATOR`, `STRIPE_PRICE_STUDIO`

## Tests

```bash
npm test
```

`tests/run.js` runs 19 named contract test files against local mocks for Redis, Blob and Stripe: config, contract, helper stubs, db, entitlements, signup consent, country detection and starter galleries, starter curation and conversion, consent records, galleries, public access, billing, assets, data rights, editor UI, renderer, public UI, legal pages and production headers. `tests/walkthrough.md` is the manual 22-step launch script. A live deployment still requires the inputs listed in `docs/2026-12-03-deployment-status.md`.

## Deploy to Vercel

Every push to `main` is verified and deployed by `.github/workflows/ci-deploy.yml`. Add these three repository secrets before the first push: `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`. Pull requests run the tests and syntax check without deploying. Locally, set the same three variables and run `./scripts/deploy.ps1` for the same sequence.

Manual setup, if you prefer:

1. Create an Upstash Redis database and copy its REST URL and token.
2. Create two Stripe recurring prices ($10 and $25) and copy their price ids.
3. Set the environment variables above for Production, Preview and Development.
4. Import `yuthav/louvre-virtual-walkthrough`. No build command or output directory is needed; `/api` functions are detected automatically. `vercel.json` supplies the `/g/:slug` rewrite and security headers.
5. Register the Stripe webhook `POST /api/stripe/webhook` and set `STRIPE_WEBHOOK_SECRET` from its signing secret.
6. Deploy, then sign up, create a gallery, upgrade with Stripe test mode, publish and open the link in a fresh browser.

## Controls

| Key | Action |
| --- | --- |
| `W` `A` `S` `D` / arrows | Walk / strafe |
| Mouse drag (click to capture in the tour) | Look around |
| `Q` `E` | Turn |
| `Shift` | Walk faster |
| `1`–`5` | Tour gallery teleport |
| `R` `F` | Change floor in a Studio gallery |
| `M` / `G` / `H` | Map / guide / help |
| `Esc` | Release mouse / close panels |

## Files

```
index.html, css/styles.css      Auth gate, tour HUD, studio and public views
js/data.js                      Content, plans, palettes, decor and slot coordinates
js/auth.js                      Sign-up / sign-in with consent
js/gallery.js                   Studio API client
js/editor.js                    Studio editor UI
js/gallery-viewer.js            Document-driven 3D viewer
js/museum.js                    Curated Louvre renderer
js/app.js                       Routing and UI wiring
api/[[...path]].js              The single Vercel Function that dispatches every /api route
server/routes/*                 Route handlers (auth, galleries, assets, consent, billing, public)
server/lib/*                    Shared db, guards, plans, consent, billing, asset and country helpers
tests/run.js                    Contract test suite
docs/                           Design, diagrams, plan and legal drafts
archive/                        Previous unrelated app (preserved)
```

Design documents, the build plan, diagrams and the handoff package are in `docs/` and `handoff/`. Video generation remains a designed phase-2 seam and is not implemented or promised at launch.
