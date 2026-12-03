# Louvre Studio — engineering handoff

**SUPERSEDED:** the application described here has been built in `louvre-virtual-walkthrough`; use the repository and `docs/2026-12-03-deployment-status.md` instead. The archived zip is kept only as a record of the design stage.

This folder contains the design, plan, diagrams, editor mock and legal drafts for adding personalized galleries to the Le Louvre walkthrough. **No application code exists in this folder** — it is a specification package for the team to build from. The plan has not been run.

## Contents

| Item | What it is |
| --- | --- |
| `CLAUDE.md` | Working rules for Claude Code and for engineers building by hand |
| `docs/2026-12-02-personalized-galleries-design.md` | Specification, tier matrix, access rules and decision log (Revision 3) |
| `docs/plans/2026-12-02-personalized-galleries-plan.md` | Contract-first build plan with tasks, tests and commit messages |
| `docs/2026-12-02-diagrams.html` | Published diagram set |
| `docs/2026-12-02-diagrams.md` | Editable Mermaid sources for the same five views |
| `docs/mock-gallery-editor.html` | The agreed editor screen, with working interactions |
| `docs/2026-12-02-terms-of-use.md` | Draft terms — needs counsel review |
| `docs/2026-12-02-privacy-policy.md` | Draft privacy notice, DPDP-focused — needs counsel review |
| `docs/2026-12-02-disclaimer.md` | Draft disclaimer — needs counsel review |
| `assets/synergetics_logo.png` | Logo for diagram pages and the editor header |

## Requirements

- The existing `louvre-virtual-walkthrough` repository, with Vercel Functions and Upstash Redis already deployed.
- Vercel CLI, a Vercel account, an Upstash Redis database and a Stripe account in test mode.
- Vercel Blob enabled for photo storage.
- One agent for approximately ten working days, starting 2026-12-03.
- Legal review running in parallel, starting no later than the billing task.

## The week

| Date | Work | Who |
| --- | --- | --- |
| 12-03 | Track A: repository, contract, helper stubs | One agent |
| 12-04 to 12-08 | Track B gallery guard and routes; Track C consent, billing and data rights | One agent |
| 12-08 to 12-12 | Track D editor, renderer and public view | One agent |
| 12-12 to 12-14 | Track E legal pages, walk-through, deploy | One agent |
| 12-15 to 12-17 | Buffer, strongest review, production promotion | Agent plus reviewer |
| From 12-08 | Legal review of the three drafted documents | Counsel |

## Building it

**By hand:** follow the tasks in the plan in order. Track A first. For each task: write the named test with the exact values, watch it fail, implement, watch it pass, commit with the given message. After the risky tasks (B2 and C3), have the strongest reviewer check the five review-focus rows before continuing.

**With Claude Code:** run one task per session.

First task:

> Read CLAUDE.md, the specification and the build plan in this folder. Implement Task A1 only, with its named test first. Use the exact file names and values from the plan. Commit with the given message. Stop when the test passes and the tree is clean.

Later task:

> Read CLAUDE.md, the specification and the build plan. Implement Task [ID] only, with its named test first. Use the exact file names, signatures and error codes from the plan. Do not change the frozen contract. Commit with the given message. Stop when the test passes and the tree is clean.

Review after the risky tasks:

> Read CLAUDE.md and the review-focus table in the build plan. Review the changes for Tasks B2 and C3 only. Report concrete failures against the named tests, with file and line. Do not edit code.

## Where questions go

Product questions go to the repository owner and are logged in the specification's decision log. Technical questions that the plan already answers are not product questions — read the contract first. Legal questions go to counsel; do not resolve them in code.

## Still unconfirmed

These are listed as "awaiting confirmation" in the specification and must be checked before they are treated as settled: one free gallery per account with paid extras; Stripe total billing by one item per gallery; disclosure-only US/India residency; downgrade and withdrawal never deleting data; the builder assumption; and all stub limits and milestone dates.
