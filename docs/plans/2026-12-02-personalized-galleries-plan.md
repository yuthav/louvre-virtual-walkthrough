# Personalized Galleries & Monetization — Build Plan

Synergetics · Revision 1 · 2026-12-02

**Build status (2026-12-03):** Tasks A1–E1 are implemented in this repository; E2 is scripted in `tests/walkthrough.md`; E3 is blocked on Vercel credentials and production values. See `docs/2026-12-03-deployment-status.md`.

**Goal:** ship a per-gallery, tiered personalization layer on the existing Louvre walkthrough, with server-side entitlements, recorded consent and Stripe billing, by 2026-12-17.

**Architecture:** a gallery document is the single contract between the editor, the guard, the renderer and the public read-only route. All writes pass a fail-closed guard that reads billing state per gallery and consent state per user. Stripe reaches the guard through a signature-verified webhook that maps one subscription item to one gallery.

**Tech stack:** plain HTML/CSS/JS with vendored Three.js r160; Vercel Functions (Node); Upstash Redis REST; Vercel Blob; Stripe. No npm build step in the existing app.

**Spec:** `docs/2026-12-02-personalized-galleries-design.md` (Revision 3). Diagrams: `docs/2026-12-02-diagrams.md`. Editor screen: `docs/mock-gallery-editor.html`.

## Global constraints

- One gallery document shape serves owner and public views. Do not change it without a design revision.
- Entitlements come from the server, per gallery. Never accept a tier from the browser. Fail closed when billing state is unreadable.
- One account may own multiple galleries. The first may be Free; every additional gallery requires a paid plan. One Stripe customer, one subscription, one item per gallery; the user is billed the total.
- Limits: rooms `1 / 4 / 8`, floors `1 / 1 / 2`, photos `5 / 100 / 300`, storage bytes `209715200 / 2147483648 / 10737418240`, uploads `30/hour`.
- Photo cap `4194304` bytes; MIME limited to `image/jpeg`, `image/png`, `image/webp`; slug suffix 6 characters; session `2592000` seconds.
- Consent purposes: `terms`, `privacy`, `processing`, `marketing`, `sharing`, each versioned under one `noticeVersion`. Marketing defaults false.
- Append-only logs (`louvre:consents`, `louvre:stripe_events`, `louvre:audit`) are never edited; identifiers are pseudonymised on erasure.
- No raw passwords, no card data, no client-declared tier, no cross-user reads, no unpublished galleries reachable by slug.
- Walkthrough video is phase 2 and must not be promised at launch.

**Error codes and statuses:** `AUTH_REQUIRED` 401 · `FORBIDDEN` 403 · `GALLERY_NOT_FOUND` 404 · `SLUG_NOT_FOUND` 404 · `PLAN_LIMIT` 409 · `STALE_VERSION` 409 · `CONSENT_REQUIRED` 403 · `CONSENT_VERSION_STALE` 409 · `PAYMENT_REQUIRED` 402 · `INVALID_ASSET` 400 · `ASSET_LIMIT` 409 · `RATE_LIMITED` 429 · `BAD_SIGNATURE` 400 · `BODY_TOO_LARGE` 413 · `BILLING_UNAVAILABLE` 503 · `CONFIG_MISSING` 503 · `INVALID_DOCUMENT` 400.

## Decisions this plan adds to the spec

- Task and file names, route paths and shared signatures below.
- Tests are co-located in `tests/` and named after the concern they cover.
- Every task ends with one commit; commits are small and buildable.
- A paid gallery is created `pending`; only the verified webhook activates it.
- Public sharing consent is captured at publish time, not at signup.
- Plan changes apply immediately on the verified subscription update.
- Gallery deletion removes Blob bytes immediately and cancels the subscription if it held the last paid item.

## Review focus

| Risk | Task whose tests catch it |
| --- | --- |
| Entitlement bypass via crafted document or client-supplied plan | B2, B3 |
| Cross-tenant leak through public or asset route | B4 |
| Consent accepted without evidence or with stale notice version | C1, C2 |
| Webhook mis-mapping, replay or raw-body failure | C3 |
| Storage cost blow-up from oversized or excessive uploads | D1 |

Put the strongest reviewer on **C3** and **B2**.

## Suggested schedule

One agent, 2026-12-03 to 2026-12-17. Legal review runs in parallel and must start during Track C.

| Dates | Work |
| --- | --- |
| 12-03 | Track A: repository, contract, stubs |
| 12-04 to 12-08 | Tracks B and C in parallel |
| 12-08 to 12-12 | Track D |
| 12-12 to 12-14 | Track E |
| 12-15 to 12-17 | Buffer, review, production deploy |

**Cut first if slipping:** phase-2 video seam documentation, then preset wall decor and space properties, then multi-gallery management UI. Never cut the guard, consent records or webhook verification. Scope is roughly twice the original app; the date is at risk from C3 and consent work.

## Repository layout

| File | Responsibility |
| --- | --- |
| `index.html` | Auth gate, editor shell, public view container |
| `css/styles.css` | Museum theme plus editor styles |
| `js/data.js` | `PLANS`, consent versions, palettes, decor presets, slot coordinates |
| `js/auth.js` | Signup/signin forms with consent notice |
| `js/app.js` | Route handling and UI wiring |
| `js/gallery.js` | Gallery document load/save through the API |
| `js/editor.js` | Editor interactions |
| `js/museum.js` | Three.js renderer, curated tour and document modes |
| `api/_lib/{db,auth,errors,entitlement,gallery,consent,billing,assets}.js` | Shared server helpers |
| `api/galleries/index.js`, `api/galleries/[id].js`, `api/galleries/[id]/publish.js` | Owner gallery routes |
| `api/assets/index.js`, `api/assets/[id].js` | Validated intake and gated delivery |
| `api/consent/index.js`, `api/consent/withdraw.js` | Consent records and withdrawal |
| `api/data/export.js`, `api/data/erase.js` | Data principal rights |
| `api/billing/checkout.js`, `api/billing/portal.js`, `api/stripe/webhook.js` | Billing |
| `api/public/[slug].js` | Anonymous read-only route |
| `terms.html`, `privacy.html`, `disclaimer.html` | Served legal pages |
| `vercel.json` | Security headers plus `/g/:slug` rewrite |

**Data tables:** `louvre:owners`, `louvre:galleries`, `louvre:assets`, `louvre:subscriptions`, `louvre:consents`, `louvre:stripe_events`, `louvre:audit`, `louvre:videos` (reserved), `louvre:progress` (existing, curated tour only).

## Tasks

### Track A — Repository and contract

**A1 Repository and configuration**
- Files: `vercel.json`, `.env.example`, `docs/2026-12-02-api-contract.md`
- Interfaces: none; fixes the rewrite and env names
- Tests: `tests/config.test.js` — rewrite present; all seven security headers survive; no secret value committed
- Implement: add `/g/:slug` rewrite; add `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_CREATOR`, `STRIPE_PRICE_STUDIO`, `BLOB_READ_WRITE_TOKEN`
- Commit: `chore: freeze routing and env config for gallery platform`

**A2 Contract data and errors**
- Files: `js/data.js`, `api/_lib/errors.js`
- Interfaces: `PLANS`, `CONSENT_NOTICE_VERSIONS`, `PALETTES`, `DECOR_PRESETS`, `SLOT_COORDS`, `apiError(code, message) -> Error`
- Tests: `tests/contract.test.js` — exact limit values per plan; all 17 codes map to stated statuses; five slots per wall
- Implement: add data only, no business logic
- Commit: `feat: add gallery contract data and error codes`

**A3 Shared helper stubs**
- Files: `api/_lib/{entitlement,gallery,consent,billing,assets}.js`
- Interfaces: `requireSession(req) -> {user}` · `requireGalleryAccess(req, galleryId) -> {user, doc}` · `limitsForPlan(plan) -> LIMITS` · `validateGalleryDocument(doc, limits) -> {ok, errors[]}` · `recordConsent(userId, purpose, version, req) -> record` · `requireConsent(userId, purposes[]) -> void` · `verifyStripeSignature(rawBody, header, secret) -> event` · `syncGalleryPlans(userId, subscription) -> void` · `storePhoto(userId, bytes, mime) -> assetRecord`
- Tests: `tests/stubs.test.js` — exported names exist; missing config yields `CONFIG_MISSING`
- Implement: signatures and configuration checks only
- Commit: `feat: add server helper stubs`

### Track B — Gallery data and guard

**B1 Redis layer**
- Files: `api/_lib/db.js`
- Interfaces: add `hdel(key, field)` and append-only-safe writes
- Tests: `tests/db.test.js` — keys namespaced `louvre:*`; misses return null; existing append-only entries survive a rewrite
- Implement: extend the existing REST client
- Commit: `feat: extend Redis layer with append-only writes`

**B2 Entitlement guard**
- Files: `api/_lib/entitlement.js`, `api/_lib/gallery.js`
- Interfaces: as in A3; stale `updatedAt` yields `STALE_VERSION`
- Tests: `tests/entitlement.test.js` — Free with 6 photos → `PLAN_LIMIT`; Studio 6 rooms and 2 floors passes; document `plan` field ignored; stale version → `STALE_VERSION`; unknown billing → Free
- Implement: fail closed; compare whole document before write
- Commit: `feat: add per-gallery entitlement guard`

**B3 Gallery routes**
- Files: `api/galleries/*`
- Interfaces: GET list, POST create, GET/PUT/DELETE by id, POST publish with `{published: boolean}`
- Tests: `tests/galleries.test.js` — cross-owner GET → `FORBIDDEN`; second free gallery → `PAYMENT_REQUIRED`; free publish → `FORBIDDEN`; publish without consent → `CONSENT_REQUIRED`; unpublish invalidates slug
- Implement: validate whole document; revoke slug on unpublish
- Commit: `feat: add gallery create, update and publish routes`

**B4 Public route**
- Files: `api/public/[slug].js`, `api/assets/[id].js`
- Interfaces: anonymous document read; gated asset bytes
- Tests: `tests/public.test.js` — unpublished slug → `SLUG_NOT_FOUND`; published document has no `ownerId` or `plan`; unpublished asset → `FORBIDDEN`
- Implement: strip private fields; no direct blob URLs
- Commit: `feat: add read-only public gallery and asset access`

### Track C — Consent, billing and data rights

**C1 Consent records**
- Files: `api/_lib/consent.js`, `api/consent/*`
- Interfaces: `recordConsent`, `requireConsent`
- Tests: `tests/consent.test.js` — missing purpose → `CONSENT_REQUIRED`; old version → `CONSENT_VERSION_STALE`; withdrawal appends; marketing false by default; under-18 rejected
- Implement: record user id, purpose, version, timestamp, IP, user agent, source screen
- Commit: `feat: record and verify versioned consent`

**C2 Signup with consent**
- Files: `api/signup.js`, `js/auth.js`, `index.html`
- Interfaces: signup body gains `consents{}` and `ageConfirmed`
- Tests: `tests/signup-consent.test.js` — no user written without consent; consent record matches user
- Implement: notice, separate checkboxes, legal links
- Commit: `feat: gate signup on notice, age and consents`

**C3 Stripe billing**
- Files: `api/_lib/billing.js`, `api/billing/*`, `api/stripe/webhook.js`
- Interfaces: `verifyStripeSignature`, `syncGalleryPlans`
- Tests: `tests/billing.test.js` — bad signature → `BAD_SIGNATURE`; replay is a no-op; pending gallery has no premium features; item total equals sum of prices; one lapse leaves others active; refund removes features; last item deletion cancels subscription
- Implement: raw-byte verification, event id log, gallery id in Checkout metadata
- Commit: `feat: add per-gallery Stripe items and verified webhooks`

**C4 Data rights**
- Files: `api/data/*`
- Interfaces: GET export JSON; DELETE erasure with confirmation flag
- Tests: `tests/data-rights.test.js` — export has five sections; erasure requires confirmation; append-only entries survive pseudonymised; no identifier remains
- Implement: delete mutable records and bytes; pseudonymise logs
- Commit: `feat: add data export and confirmed erasure`

### Track D — Editor and renderer

**D1 Asset intake**
- Files: `api/_lib/assets.js`, `api/assets/index.js`
- Interfaces: `storePhoto`
- Tests: `tests/assets.test.js` — 4 MB JPEG passes; 4 MB + 1 byte → `BODY_TOO_LARGE`; bad MIME → `INVALID_ASSET`; sixth free photo → `ASSET_LIMIT`; 31st hourly upload → `RATE_LIMITED`; EXIF absent
- Implement: validate, strip metadata, store bytes, record asset
- Commit: `feat: add validated photo intake and gated delivery`

**D2 Editor UI**
- Files: `js/editor.js`, `js/gallery.js`, `index.html`, `css/styles.css`
- Interfaces: gallery load/save through API routes
- Tests: `tests/editor-ui.test.js` — switching galleries updates four limit cards; free cannot publish; past due shows the word `PAST DUE`; every state has a word or sign, not colour alone
- Implement: match `docs/mock-gallery-editor.html`
- Commit: `feat: add gallery editor screen`

**D3 Renderer documents**
- Files: `js/museum.js`
- Interfaces: render gallery document mode; keep curated tour mode
- Tests: `tests/renderer.test.js` — five slots per wall; one floor for Free and Creator, two for Studio; no curated artwork inside a user gallery
- Implement: reuse procedural textures; preset decor only
- Commit: `feat: render gallery documents in 3D`

**D4 Public view**
- Files: `js/app.js`
- Interfaces: `/g/:slug` route to read-only renderer
- Tests: `tests/public-ui.test.js` — no edit controls; revoked slug shows not-found
- Implement: hidden editor affordances in public mode
- Commit: `feat: add read-only public gallery route`

### Track E — Hardening and deploy

**E1 Legal pages**
- Files: `terms.html`, `privacy.html`, `disclaimer.html`
- Tests: `tests/legal.test.js` — no `[DATE]`, `[EMAIL]`, `[OPERATOR` or `LOGO_DATA_URI` placeholder remains
- Implement: generate from drafts after placeholders filled and counsel review
- Commit: `docs: publish reviewed legal pages`

**E2 Walk-through**
- Files: `tests/walkthrough.md`
- Tests: manual script with pass/fail per design section 8 step
- Implement: run in browser with Stripe test mode and a fresh browser for public view
- Commit: `test: record launch walk-through results`

**E3 Deploy**
- Files: `vercel.json`, Vercel project settings
- Tests: `tests/production.test.js` — HTTPS, HSTS, CSP, `Secure` cookie, `no-store` API, 200 on known slug
- Implement: Preview then Production
- Commit: `chore: promote verified build to production`

## Spec coverage

| Design section | Tasks |
| --- | --- |
| 1 Intent and milestones | Schedule above |
| 2 Goals, non-goals, anti-goals | B2, B3, C1, D1 |
| 3 Constraints | A1, A2, all tracks |
| 4 Approaches | Approach A is the basis of D2–D4 |
| 5 Registry and roles | A2, B1, B3 |
| 5 Intake and time | D1 |
| 5 Processing rules and limits | B2, B3 |
| 5 Consent and data rights | C1, C2, C4 |
| 5 History, distribution, disputes | B1, B4, C3 |
| 5 Concurrency and operations | B2, E3 |
| 6 Contract | A2, all route tasks |
| 7 Outside components | A1, C3, D1 |
| 8 Walk-through | E2 |
| 9 Testing | Every task and E2 |
| 10 Left to builder | C3, E1 |
| 11 Decisions | A2 and design document |
