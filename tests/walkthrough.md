# Launch walk-through script

Run this against a Vercel Preview deployment with Stripe test mode and a real Upstash/Blob instance. Record pass or fail for each step. This is the manual companion to `tests/run.js`.

| # | Step | Expected | Pass / Fail |
| --- | --- | --- | --- |
| 1 | Open the site and read the notice | Terms, Privacy and Disclaimer links open; age and three required consents are separate | |
| 2 | Submit signup with a required consent unchecked | Inline consent error, no account created | |
| 3 | Sign up with all required consents | Account created; session cookie set; auto-enters the tour | |
| 4 | Reload the page | Session persists; no sign-in prompt | |
| 5 | Walk the curated tour with W/A/S/D and Q/E | Camera moves and turns; minimap updates; no console errors | |
| 6 | Open Studio (✦) | Empty gallery list, create buttons visible | |
| 7 | Create a free gallery | One room, one floor, five photo slots | |
| 8 | Try to add a second room | Blocked with a plan-limit message | |
| 9 | Change a wall colour and decor | Saved after reload | |
| 10 | Upload five photos | Five placed; a sixth is rejected by the server | |
| 11 | Try to publish the free gallery | Blocked; no link issued | |
| 12 | Create a Creator gallery | Checkout opens with the $10 price | |
| 13 | Complete test Checkout | Webhook activates the gallery; Studio shows Creator and active | |
| 14 | Rename the gallery, add rooms to four, add decor | All changes persist after reload | |
| 15 | Tick sharing consent and publish | `/g/<slug>` link issued | |
| 16 | Open the link in a fresh signed-out browser | Read-only 3D gallery, no edit controls, no account data | |
| 17 | Unpublish | Old link returns not found | |
| 18 | Withdraw sharing consent, try to publish again | Blocked with consent error | |
| 19 | Change plan to Studio in the billing portal | Webhook updates the gallery to eight rooms and two floors | |
| 20 | Export data | JSON includes account, galleries, assets, consents and subscription | |
| 21 | Erase data with confirmation | Account and galleries removed; append-only logs pseudonymised | |
| 22 | Sign out | Session cleared; protected routes return auth error | |

Notes: replace the checkout price with the configured Stripe test price. Verify the webhook signature setting in Stripe Dashboard matches `STRIPE_WEBHOOK_SECRET`.
