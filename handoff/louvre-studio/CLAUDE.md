# CLAUDE.md — Louvre Studio handoff

## 1. What this is

A production build package for adding personalized, tiered galleries to an existing Three.js museum walkthrough. The components are a gallery-document registry, a fail-closed entitlement and consent guard, a photo intake service, a Stripe billing bridge, an editor, a renderer and a public read-only route.

**The rule that must never break:** the browser never declares a tier. Entitlements, consent and gallery access are decided on the server, per gallery, from billing and consent state.

## 2. Read these first

1. `docs/2026-12-02-personalized-galleries-design.md` — the specification and decision log.
2. `docs/plans/2026-12-02-personalized-galleries-plan.md` — the task order and contract.
3. `docs/2026-12-02-api-contract.md` if present; otherwise the contract tables in the plan.

If they disagree, stop and ask. Do not silently reconcile them.

## 3. How to work

- Work in task order. Track A is the repository and contract; nothing starts before it is committed.
- Follow the test-first cycle in each task: write the named test with the exact values, watch it fail, implement, watch it pass, commit.
- Use the exact file names, signatures, error codes and route names in the plan.
- The contract is frozen after Task A2. Any change needs a design revision first.
- One task per session. Do not batch unrelated tasks.

## 4. Commands

| Command | Purpose |
| --- | --- |
| `vercel dev` | Run static app and API functions locally |
| `npm test` | Run the test suite when the builder adds it |
| `node --check <file>` | Syntax-check a JavaScript file |
| `git status --short --branch` | Confirm a clean tree between tasks |
| `vercel deploy` | Deploy Preview, then promote to Production |

## 5. Hard rules

**Separation:** one gallery document shape serves owner and public views; the renderer never invents content; the curated tour stays a separate read-only mode.

**Privacy and authority:** no cross-user reads or edits; no unpublished gallery by slug; consent recorded with version, time, source, IP and user agent; withdrawal appends; erasure pseudonymises append-only logs.

**Production grade:** fail closed when billing state is unreadable; verify Stripe signatures against raw bytes; never store card data or raw passwords; enforce the 4 MB photo cap and 30 uploads/hour on the server.

**Values:** rooms `1 / 4 / 8`; floors `1 / 1 / 2`; photos `5 / 100 / 300`; storage `200 MB / 2 GB / 10 GB`; slug suffix 6 characters.

**Interface:** exact error codes and statuses in the plan; no new codes without updating the contract.

## 6. Out of scope

- Walkthrough video generation and sharing (phase 2).
- Free-form 3D layout, arbitrary room dimensions and curved walls.
- View analytics, moderation queue, team ownership, mobile editor, localisation.
- A second residency region beyond US and India.
- Changing the curated Louvre tour into a user document.

## 7. Done means

- The launch walk-through in specification section 8 passes in a browser with Stripe test mode and Upstash.
- Every test named in the plan passes, including the five review-focus risks.
- A fresh browser can open a published slug and cannot see edit controls or another account's data.
- Legal pages are served with no placeholders and have been reviewed by counsel.
- Preview and Production deployments pass the production checks.

## 8. When to stop and ask

- A document or diagram contradicts another document.
- A task needs a new plan limit, error code or route.
- A client-side feature would require trusting the browser for a tier or consent.
- Legal copy still contains placeholders, or counsel has not reviewed it.
- The schedule slips past the cut order and you must decide what to drop.

## 9. Product owner

The repository owner. Product decisions are logged with dates in the specification's decision log; unconfirmed calls are listed there as "awaiting confirmation" and must not be changed without asking.
