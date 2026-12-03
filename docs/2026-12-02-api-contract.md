# Louvre Studio API contract

Synergetics · Frozen at Task A2 · 2026-12-02

All routes are Vercel Functions under `/api`, JSON unless noted, `credentials: same-origin`. Owner routes require the signed session cookie. Every failure returns `{ error: CODE, message: STRING }` with the status below. The browser never supplies a plan, tier or entitlement.

## Error codes

| Code | Status |
| --- | --- |
| `AUTH_REQUIRED` | 401 |
| `FORBIDDEN` | 403 |
| `GALLERY_NOT_FOUND` | 404 |
| `SLUG_NOT_FOUND` | 404 |
| `PLAN_LIMIT` | 409 |
| `STALE_VERSION` | 409 |
| `CONSENT_REQUIRED` | 403 |
| `CONSENT_VERSION_STALE` | 409 |
| `PAYMENT_REQUIRED` | 402 |
| `INVALID_DOCUMENT` | 400 |
| `INVALID_ASSET` | 400 |
| `ASSET_LIMIT` | 409 |
| `RATE_LIMITED` | 429 |
| `BAD_SIGNATURE` | 400 |
| `BODY_TOO_LARGE` | 413 |
| `BILLING_UNAVAILABLE` | 503 |
| `CONFIG_MISSING` | 503 |

## Limits

| Plan | Rooms | Floors | Photos | Storage bytes | Uploads/hour |
| --- | --- | --- | --- | --- | --- |
| `free` | 1 | 1 | 5 | 209715200 | 30 |
| `creator` | 4 | 1 | 100 | 2147483648 | 30 |
| `studio` | 8 | 2 | 300 | 10737418240 | 30 |

`MAX_PHOTO_BYTES = 4194304`; MIME limited to `image/jpeg`, `image/png`, `image/webp`; five photo slots per wall; slug suffix 6 hex characters; session 2592000 seconds.

Consent purposes: `terms`, `privacy`, `processing`, `marketing`, `sharing`. Every version is `2026-12-02` at launch.

## Routes

| Method | Path | Actor | Request | Response |
| --- | --- | --- | --- | --- |
| GET | `/api/galleries` | owner | — | `{ galleries: [{id,name,plan,status,published,slug,rooms,floors,photos,updatedAt}] }` |
| POST | `/api/galleries` | owner | `{plan, name}` | `{gallery, checkoutUrl}`; second free gallery → `PAYMENT_REQUIRED` |
| GET | `/api/galleries/:id` | owner | — | `{gallery, plan}` |
| PUT | `/api/galleries/:id` | owner | `{document, expectedUpdatedAt}` | `{gallery, plan}`; mismatch → `STALE_VERSION` |
| DELETE | `/api/galleries/:id` | owner | — | `{ok:true}`; removes assets and the subscription item |
| POST | `/api/galleries/:id/publish` | owner, paid | `{published:boolean}` | `{published, slug}`; requires sharing consent |
| POST | `/api/assets` | owner | binary body; headers `x-gallery-id`, `x-mime` | `{asset, gallery}` |
| GET | `/api/assets/:id` | owner or published parent | — | image bytes |
| DELETE | `/api/assets/:id` | owner | — | `{ok:true}` |
| GET | `/api/consent` | owner | — | `{consents, versions}` |
| POST | `/api/consent` | owner | `{consents:{}, version, ageConfirmed}` | `{ok:true, versions}` |
| POST | `/api/consent/withdraw` | owner | `{purpose}` | `{withdrawn, record}` |
| GET | `/api/data/export` | owner | — | `{account, galleries, assets, consents, subscription, curatedProgress}` |
| DELETE | `/api/data/erase` | owner | `{confirm:true}` | `{erased:true}` |
| POST | `/api/billing/checkout` | owner | `{galleryId, plan, origin}` | `{url, id}` |
| POST | `/api/billing/portal` | owner | `{origin}` | `{url}` |
| POST | `/api/stripe/webhook` | Stripe | signed raw body | `{received}` |
| GET | `/api/public/:slug` | anonymous | — | `{gallery}` without `ownerId`, `plan`, `published` |

Existing auth routes `/api/signup`, `/api/signin`, `/api/signout`, `/api/me` and `/api/progress` are unchanged except that signup now also requires `ageConfirmed` and `consents`.

## Shared signatures

- `requireSession(req) -> { user }`
- `requireGalleryAccess(req, galleryId) -> { user, doc }`
- `limitsForPlan(plan) -> LIMITS`
- `validateGalleryDocument(doc, limits) -> { ok, errors[] }`
- `recordConsent(userId, purpose, version, req) -> record`
- `requireConsent(userId, purposes[]) -> void`
- `verifyStripeSignature(rawBody, header, secret) -> event`
- `syncGalleryPlans(userId, subscription) -> void`
- `storePhoto(userId, galleryId, bytes, mime) -> assetRecord`
- `apiError(code, message) -> Error with .status and .code`

## Gallery document

```
{
  id, ownerId, name, slug, published, plan, status, template,
  createdAt, updatedAt,
  floors: [{ id, index, name, rooms: [{ id, name, wall, decor,
    photos: [{ id, assetId, slot, caption }] }] }]
}
```

The stored `plan` is the desired plan; the effective plan is always read from the subscription item for that gallery. A document may not supply a plan itself.
