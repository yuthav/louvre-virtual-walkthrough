Synergetics · Revision 3 · 2026-12-02

Revision 3 supersedes Revision 2. It settles nine edge cases raised by a second cold review: pending paid galleries, publish-time sharing consent, essential-consent withdrawal, data-rights handling, erasure versus append-only evidence, plan changes, residency scope, consent version keys, and deletion cleanup. Legal drafts were aligned where needed.

# Personalized Galleries & Monetization — Design Document

## 1. Intent

Turn the fixed Louvre walkthrough into a platform where each account owns one or more **gallery documents** rendered by the same 3D viewer. The first gallery may be free; every additional gallery has its own plan, and all plans are billed in total to the one user account. The free plan allows one room, a colour choice and five photos. Creator ($10/month per gallery) and Studio ($25/month per gallery) add rooms, a floor, naming, wall decor, public links and — in phase 2 — a walkthrough video.

Four rules everything else hangs on:

1. **A gallery belongs to its owner. Only that owner edits it. Nobody sees it unpublished.**
2. **Entitlements are decided on the server from billing state per gallery.** The browser never declares a tier.
3. **One document shape serves both views.** Owner editor and public link consume the same document; the public view omits edit controls.
4. **Consent is captured, versioned and recorded before processing begins, and can be withdrawn.** Data residency and usage limits are disclosed at signup, not buried later.

**Components:** account and entitlement service, gallery registry, asset intake and delivery, public share route, renderer, billing bridge, consent and data-rights service, legal notice surface, video seam.

**Milestones (proposed dates, one agent):**

| Date | Milestone |
| --- | --- |
| 2026-12-03 | Gallery document contract, Redis schema, consent records and API contract frozen |
| 2026-12-05 | Per-gallery entitlement calculation and role checks on every mutating call |
| 2026-12-08 | Signup consent capture, policy pages, data-rights endpoints |
| 2026-12-10 | Asset intake, gallery create/switch, form-based editor, live preview |
| 2026-12-12 | Renderer reads gallery documents; public share links work |
| 2026-12-14 | Stripe per-gallery items, verified webhooks, total billing |
| 2026-12-17 | Tests, hardening, production deploy |

The legal documents are drafted in `docs/2026-12-02-*`; they require legal review before launch.

## 2. Goals, non-goals, anti-goals

**Goals for the deadline**

- Free: 1 room, colour selection, 5 photos, private. One free gallery per account.
- Additional galleries: each on Creator or Studio, billed in total to the user.
- Creator ($10/gallery/month): 4 rooms, 1 floor, custom name, preset wall decor and space properties, revocable public link.
- Studio ($25/gallery/month): 8 rooms across 2 floors, everything in Creator.
- Photo upload with server-enforced type, size and count caps.
- Read-only public view via an unguessable slug at `/g/<slug>`.
- Stripe Checkout with signature-verified webhooks; each gallery maps to a subscription item.
- Consent capture at signup with recorded evidence, withdrawal, and data export/deletion requests.
- Data residency and usage disclaimers presented before account creation.
- The existing Louvre tour remains available as a read-only curated demo; new accounts start from a themed one-room shell.

**After the deadline, designed for but not built**

- Walkthrough video generation and sharing.
- Free-form decor placement and arbitrary room geometry.
- View analytics, social preview images, moderation review queue, team ownership, mobile editor, localisation.
- Any second residency region beyond US/India.

**Non-goals**

- Becoming a general 3D modelling tool.
- Storing card details, raw passwords, client-declared tiers, or consent given without a recorded version.
- Providing legal advice or guaranteeing DPDP compliance without counsel review.

**Anti-goals — failure even if the software runs**

- A browser flag granting premium features.
- Cross-user reads or edits; unpublished galleries reachable by slug.
- A gallery receiving features its own plan does not include.
- Consent inferred from silence, bundled into terms, or recorded without version, time and source.
- Charging for video in v1, when video ships in phase 2.
- Deleting gallery data on downgrade or withdrawal without an explicit, confirmed request.
- Unbounded storage or upload costs.

## 3. Constraints

- Runtime: Vercel Functions (Node), Upstash Redis REST, Vercel Blob, Stripe. No always-on server or long-running job inside a function.
- Vercel function request bodies are limited to approximately 4.5 MB. This is why the photo cap is 4 MB and uploads are proxied through a function.
- Existing front end: plain HTML/CSS/JS with vendored Three.js r160, no build step.
- Existing auth: signed HttpOnly cookie sessions, scrypt hashes, `louvre:users` and `louvre:progress`.
- `vercel.json` security headers already apply; new routes must work under that CSP. A rewrite is required for `/g/<slug>`.
- Data residency for launch: US and India only. Processors: Vercel, Upstash, Stripe and Google Fonts, each disclosed by name in the privacy policy.
- DPDP Act 2023 applies to personal data of individuals in India. Notice, consent, purpose limitation, withdrawal, data rights and a grievance contact are in scope for v1.
- One agent, approximately ten working days. The added compliance and per-gallery billing work is real; the editor remains form-based to fit.
- **The core must not store:** raw passwords, card data, client-declared tiers, unrecorded consent, or another user's gallery identifiers inside a session.
- Visual style continues the museum aesthetic: dark ink, warm gold, serif headings.

## 4. Approaches considered

| Approach | What it trades off |
| --- | --- |
| **A — Config-driven template editor** | Document drives a constrained floor grid with defined wall slots. Predictable rendering and simple sharing; limits architectural freedom. |
| **B — Free-form 3D builder** | Users draw arbitrary walls and rooms. Maximum expression, large editor and collision work; not fit for ten days. |
| **C — Third-party 3D gallery embed** | Fastest launch, rented experience, vendor fees, weak data ownership, dead Louvre renderer. |

**Chosen:** A, approved by the user on 2026-12-02. **Video:** browser-side capture with a guided camera path, designed now, built in phase 2.

**Binding rules:** gallery documents are the only rendering source of truth; layouts are grid-constrained; entitlements come from the server; public access is a separate read-only route; consent is recorded before processing; phase-2 video attaches through a seam rather than a rewrite.

## 5. The core, component by component

```
Visitor browser --(HTTPS + session cookie + consent)--> Vercel static app
        |                                                   |
        |                                             /api functions
        |                        +--------------------------+------------------+
        |                        |                          |                  |
        |                 Redis: galleries            Blob: photos      Stripe: one customer,
        |                 Redis: entitlements          via /api/assets    one subscription,
        |                 Redis: consents                                 one item per gallery
        |                        |                          |                  |
        |                        +------ gallery document --+                  |
        |                                     |                                |
        |                         renderer: owner edit / public read-only      |
        |                                     |                                |
        '-------------- /g/<slug> public page (anonymous, view only) ---------'
```

**Single contract between components:** the gallery document. Components produce it, validate it, store it, or render it.

### Registry

An account owns an **index of galleries**. A gallery is a top-level record owned by exactly one user, with its own name, slug, published flag and plan. The first gallery may be Free; every additional gallery must be Creator or Studio. Identifiers and slugs are generated on the server. A slug has a six-character random suffix so it cannot be enumerated. Unpublishing revokes the slug; republishing issues a new one. Deleting a gallery removes its subscription item and marks its assets for deletion.

| Record | Store | Key | Nature |
| --- | --- | --- | --- |
| Owner index | `louvre:owners` | user id | Mutable list of gallery ids |
| Gallery document | `louvre:galleries` | gallery id | Mutable, versioned |
| Asset record | `louvre:assets` | asset id | Mutable metadata; bytes in Blob |
| Subscription | `louvre:subscriptions` | user id | Customer/subscription ids, webhook-driven |
| Consent record | `louvre:consents` | consent id | **Append-only** |
| Stripe events | `louvre:stripe_events` | event id | **Append-only**, idempotency |
| Gallery audit | `louvre:audit` | sequence id | **Append-only** owner actions |
| Video record | `louvre:videos` | video id | Phase-2 seam, reserved now |

### Authentication and roles

Existing cookie sessions are reused. Roles are derived per gallery from the live subscription item, never from a cookie claim.

| Actor | Reads | Writes | Never |
| --- | --- | --- | --- |
| Anonymous | Published galleries by slug; public asset delivery | Nothing | See unpublished galleries, accounts or consents |
| Free owner | Own free gallery | 1 room, colour, 5 photos | Publish, name, decor, extra rooms/floors, extra free galleries, video |
| Creator gallery owner | Own galleries + own published links | 4 rooms, 1 floor, name, preset decor/properties, publish | Exceed caps; edit others |
| Studio gallery owner | Same | 8 rooms, 2 floors, all Creator abilities | Exceed caps; edit others |
| Billing webhook | Subscription state | Subscription and gallery plan state | Touch gallery content or consents |

### Intake

Photos arrive as JPEG, PNG or WebP, maximum **4 MB** each (stub value, bounded by the function body limit). The server validates MIME and size, strips metadata, writes bytes to Blob under an owner-scoped path, then records an asset. No client-supplied URL is accepted. A sixth free photo is rejected by the server with a clear message. Uploads are capped at 30 per hour per account.

### Time

All records carry UTC creation and update timestamps. Consent records carry acceptance and withdrawal timestamps. Entitlement is evaluated against each subscription item's status and the subscription's current period end at request time. Rate-limit counters expire after 15 minutes. Video duration is capped at 60 seconds in phase 2.

### Processing rules

- **Save:** validate the entire gallery document against that gallery's current entitlement before writing. Reject the whole write on any breach; never partially apply.
- **Create gallery:** require an active paid plan for the new gallery, or allow exactly one Free gallery per account.
- **Publish:** require an active paid plan for that gallery, a non-empty gallery and a fresh slug.
- **Unpublish:** set published false and invalidate the slug immediately.
- **Asset access:** serve bytes only to the owner or when the parent gallery is published.
- **Downgrade:** retain all documents and assets; public links are disabled. The owner may delete or replace assets and reduce rooms to become compliant again. Writes that increase usage beyond the new limits are blocked; writes that reduce usage are allowed.

### The calculation

Entitlement inputs: the gallery's subscription item status, the subscription period end, and the gallery document. Output: a limit set applied to every mutating call on that gallery.

| Entitlement | Free | Creator | Studio |
| --- | --- | --- | --- |
| Rooms | 1 | 4 | 8 |
| Floors | 1 | 1 | 2 |
| Photos | 5 | 100 | 300 |
| Storage | 200 MB | 2 GB | 10 GB |
| Custom name | no | yes | yes |
| Wall decor / space properties | no | yes | yes |
| Public link | no | yes | yes |
| Walkthrough video | no | phase 2 | phase 2 |
| Uploads per hour | 30 | 30 | 30 |

All numbers are **stub values, uncalibrated**, held as data and to be tuned after launch against real storage costs. Each gallery's plan is billed separately; the user pays the total of all gallery items on one Stripe customer.

### Consent and data rights

At signup the visitor sees a notice naming the purposes (account and authentication, gallery and photo storage, public sharing when enabled, billing, service logs), the processors, the US/India residency statement, and links to the terms, privacy policy and disclaimer. Required consents are captured by separate affirmative checkboxes; marketing is optional and off by default. Acceptance of terms, privacy and data processing is required. Age 18+ is confirmed.

A consent record stores: user id, notice version, accepted purposes, the exact notice text version, timestamp, IP address, user agent and source screen. Withdrawal appends a new record and stops processing for that purpose; withdrawal of essential processing closes the account. Consent version changes require fresh consent before the next write. Data export and deletion requests are available from account settings; deletion is confirmed explicitly and never inferred from downgrade or withdrawal.

### History

`louvre:consents`, `louvre:stripe_events` and `louvre:audit` are append-only. Application code does not edit historical entries during the launch window. The consent log is the evidence that permission was obtained.

### Distribution

A published gallery is reachable only at its slug via `/g/<slug>`, rewritten to the static app. The public route returns a document with edit affordances and private fields removed. Asset delivery passes an access check rather than exposing permanent public blob URLs. Public responses are cacheable; owner, consent and billing responses are not.

### Disputes

A refund or chargeback webhook moves the affected gallery's plan to inactive; entitlements follow on the next request and the other galleries are unaffected. Downgrade rules apply. The audit, consent and Stripe event logs form the evidence trail. Replaying a webhook must not change state twice.

### Concurrency

Gallery writes carry an `updatedAt` version; a stale write is rejected, so two open tabs cannot silently overwrite each other. Uploads are independent of document writes.

### Operations

Watch webhook failures, Blob usage against caps, upload rejection rates, consent-withdrawal volume and public-route errors. Entitlement checks fail closed: if billing state cannot be read, treat the gallery as Free.

### Settled edge cases (Revision 3)

- **Paid gallery creation:** a paid gallery is created in `pending` state with no premium features. Its Checkout Session id is stored on the gallery, and the session carries the gallery id in metadata. The webhook activates it only after confirmed payment. Expired or failed sessions leave the gallery inactive. No premium feature is available before confirmation.
- **Publish consent:** public sharing is a separate affirmative consent captured at publish time, with its own notice version, not folded into signup consent. Publishing without it is rejected.
- **Essential consent withdrawal:** withdrawing essential consent closes the account — processing and all Stripe items stop immediately. Data is retained for the statutory period; it is not deleted by withdrawal alone. Deletion requires the separate confirmed erasure request.
- **Data rights in v1:** name and email correction is self-service. Other corrections and nominee requests are manual through [PRIVACY EMAIL] with identity verification. Data export returns JSON containing account data, galleries, asset records, consent records and subscription status.
- **Erasure versus history:** append-only logs are never deleted, but on a confirmed erasure request the personal identifiers inside them are replaced with an opaque token. Mutable records and photo bytes are deleted; rate-limit counters expire naturally. Backups age out on their normal schedule.
- **Plan changes:** Creator to Studio is available in v1 through the Stripe portal. The new tier applies immediately on the verified `customer.subscription.updated` event; the Terms are worded accordingly.
- **Residency scope:** for v1 the US/India statement is disclosure-only. Region pinning of Vercel, Upstash or Stripe is not promised.
- **Consent versions:** terms, privacy, processing, marketing and public sharing each carry their own version key under one notice version. A material change to any required document forces fresh consent before the next write.
- **Gallery deletion:** if the deleted gallery held the last paid item, the subscription is cancelled. Its Blob bytes are deleted immediately, since no cleanup job exists in v1.

## 6. The contract

**Owner calls** (session required)

| Call | Purpose |
| --- | --- |
| GET galleries | List the account's galleries and their plans |
| POST gallery | Create a gallery with a plan |
| DELETE gallery | Delete a gallery and its subscription item |
| GET gallery | Load one gallery document |
| PUT gallery | Replace one document after full entitlement validation |
| POST gallery/publish · POST gallery/unpublish | Issue or revoke the slug |
| POST assets · DELETE asset | Upload/remove one photo |
| GET subscription | Read customer, items and total |
| POST billing/checkout · POST billing/portal | Start Checkout or open portal |
| GET consent · POST consent · POST consent/withdraw | Read, record and withdraw consent; purposes: terms, privacy, processing, marketing, public sharing |
| GET data/export · DELETE data | JSON export of account, galleries, assets, consents and subscription; confirmed erasure |

**Public calls** (no session)

| Call | Purpose |
| --- | --- |
| GET public gallery by slug | Read-only document, private fields omitted |
| GET asset by id | Bytes, allowed only for owner or published parent |
| GET terms · GET privacy · GET disclaimer | Legal notice surfaces |

**Billing call** (Stripe only, signature verified)

| Call | Purpose |
| --- | --- |
| POST stripe/webhook | Update subscription items, gallery plans and event log |

**Reserved, not built in v1:** POST video/generate, GET video by id.

## 7. Each outside component

**Stripe.** One customer per account and one subscription whose items map one-to-one to galleries, each item's price equal to that gallery's plan. The monthly total is the sum of items. Adding or deleting a gallery adds or removes an item. Webhook events to handle: checkout completion, subscription created/updated/deleted, invoice payment failure, refund and dispute. Signature verification must use raw request bytes; the route must be configured so the raw body is available. Price identifiers come from configuration.

**Vercel Blob.** Stores photo bytes under owner-scoped paths. The app can write, read and delete a blob. No blob URL is handed directly to a visitor.

**Upstash Redis.** Stores all structured records over its REST interface, including the append-only consent and event logs. It is the single source of truth for entitlements.

**Vercel.** Hosts the app and functions, terminates HTTPS, applies security headers, and rewrites `/g/<slug>` to the app shell.

**Google Fonts.** Supplies typography under the existing CSP. Disclosed as a processor in the privacy policy.

**Video renderer (phase 2 seam).** Will capture a guided camera path in the visitor's browser and upload through the reserved video calls. It attaches through the video record and asset route without changing the gallery document shape.

## 8. Running it and the walk-through

1. A visitor reads the notice, confirms 18+, accepts terms/privacy/data processing, and signs up. A consent record is written.
2. One free themed one-room gallery is provisioned with five photo slots.
3. They change the wall colour and place five photos. A sixth upload is rejected server-side.
4. They create a second gallery; it requires a plan. Checkout adds a Creator item; the webhook verifies and records it. The account is billed for both galleries in total.
5. In the Creator gallery they rename it, add up to four rooms on one floor, add preset decor and properties.
6. They publish. A slug is issued; unpublishing invalidates it.
7. A friend opens `/g/<slug>` and walks read-only, with no edit controls or access to account data.
8. A Studio gallery adds a second floor and four more rooms.
9. A gallery's plan lapses. Its links are disabled and its data retained; the owner may delete assets to comply or upgrade. Other galleries are unaffected.
10. The owner withdraws optional consent or requests export/deletion from account settings.
11. After launch, phase 2 adds walkthrough video generation and a second shareable link.

## 9. Testing

- Entitlement matrix: every limit per gallery for Free, Creator, Studio, lapsed and unknown-billing states.
- Multi-gallery: one free gallery maximum; second gallery requires a plan; total billing equals sum of items; lapsing one gallery leaves others intact.
- Consent: required checkboxes enforced, each acceptance recorded with version/time/source, withdrawal logged, version change forces re-consent, under-18 blocked.
- Contract: stale write rejected, cross-owner read rejected, unpublished slug rejected, unauthorised asset read rejected.
- Upload: bad MIME, oversized file, sixth free photo, hourly cap.
- Billing: bad signature, replayed event, refund/dispute downgrade, no client-supplied tier accepted.
- Data rights: export and confirmed deletion behave as described.
- Browser walk-through of steps 1–10, including reload persistence and a fresh browser for the public view.

## 10. Left to the builder

- Stripe price identifiers and the exact webhook event set beyond those named above.
- Concrete palette names, decor presets, space properties and wall-slot coordinates, reusing existing procedural textures where possible.
- Blob path naming and the metadata-stripping approach.
- Exact raw-body mechanism for signature verification on the webhook route.
- Editor form layout and microcopy within the museum visual style.
- Legal counsel review of the three drafted documents and replacement of placeholder contact details.

## 11. Decisions and who made them

**The user's decisions**

- 2026-12-02: repository is public; authentication is real and server-side.
- 2026-12-02: production grade, shipping soon, cut against approximately two weeks; design document requested and approved.
- 2026-12-02: Free = 1 room, colour, 5 photos; $10 = 4 rooms and full customization; $25 = 4 more rooms and one floor.
- 2026-12-02: one gallery per account; **revised the same day**: additional galleries are allowed, each gallery has its own payment plan, and the user is billed in total.
- 2026-12-02: new users start from a themed one-room shell; the curated Louvre tour stays as a separate demo.
- 2026-12-02: data residency and usage disclaimers, US and India for now; DPDP compliance; permissions taken from the user and recorded; comprehensive terms of use, privacy policy and a protective disclaimer.

**Proposed during design and awaiting confirmation. Build to them; ask before changing any.**

- One gallery may be Free; every additional gallery must be Creator or Studio.
- Stripe uses one customer, one subscription and one item per gallery so the user is billed a single total.
- $25 means 8 rooms total across 2 floors; "full customization" means every offered option inside a constrained grid.
- Free galleries are private; only the owner edits; share links are revocable.
- Video is deferred to phase 2 and must not be promised on launch pricing.
- Downgrade and consent withdrawal never delete data; export/deletion require explicit confirmation.
- Builder is one coding agent working from a handoff package.
- All stub limits and the proposed milestone dates.

**Calls already accepted**

- Approach A, the config-driven template editor, accepted 2026-12-02.
- The two-week cut with video deferred, accepted 2026-12-02.
- Designer calls made during review and folded into Revision 2: 4 MB photo cap with function-proxied upload; raw-byte Stripe signature verification; `/g/<slug>` with rewrite; auto-provisioned themed room; `louvre:progress` remains tied to the curated tour; downgraded owners may reduce usage to comply.
- Designer calls made during the second review and folded into Revision 3: pending paid galleries activated only by webhook; publish-time sharing consent; essential-consent withdrawal closes the account without deleting data; email-only correction and nominee requests with JSON export; erasure pseudonymises append-only logs; immediate plan changes; disclosure-only residency; separate consent version keys; immediate cleanup on gallery deletion.

**Legal status:** the three documents in `docs/` are drafted copy, not legal advice. They require review by qualified counsel before launch, particularly for DPDP obligations and the liability language.
