# Le Louvre — Virtual Walkthrough

An immersive, browser-based 3D walkthrough of the Musée du Louvre. Visitors create an email account to enter five galleries, walk the halls with the keyboard, and discover 15 masterpieces. Auth runs on Vercel serverless functions with a hosted Redis database — there is no client-side bypass.

## Architecture

| Layer | Technology |
| --- | --- |
| Front end | Plain HTML / CSS / JavaScript, vendored Three.js r160 (no npm build) |
| Auth + progress | Vercel Functions in `/api` (Node runtime, zero dependencies) |
| Database | Upstash Redis (REST API) |
| Sessions | Signed, HttpOnly, `SameSite=Lax` cookies (HMAC-SHA256 via `AUTH_SECRET`) |
| Passwords | `scrypt` with a per-user random salt, compared in constant time |

Redis hashes: `louvre:users` (email → user record), `louvre:progress` (user id → discovery ids), `louvre:rl:*` (rate-limit counters).

## Files

```
index.html              Auth gate + experience UI
css/styles.css          Museum-inspired responsive theme
js/data.js              Galleries and artwork content
js/auth.js              Sign-up / sign-in forms (calls the API)
js/museum.js            Three.js scene, procedural textures, navigation
js/app.js               UI wiring, progress, minimap, modals
js/three.min.js         Vendored Three.js r160 (MIT)
api/signup.js           POST /api/signup
api/signin.js           POST /api/signin
api/signout.js          POST /api/signout
api/me.js               GET  /api/me
api/progress.js         GET/PUT /api/progress
api/_lib/               Shared db / auth helpers (not routed)
vercel.json             Security headers and cache policy
.env.example            Environment variable template
archive/                Previous unrelated app (preserved)
```

## Run locally

A plain static server can't run `/api` functions. Use the Vercel CLI:

```bash
npm i -g vercel
cp .env.example .env.local   # fill in the three values below
vercel dev
# visit http://localhost:3000
```

## Deploy to Vercel (production)

1. **Create the database.** In [Upstash Console](https://console.upstash.com), create a Redis database (the free tier is enough). Copy `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` from its **REST API** section.
2. **Generate a session secret.**
   ```bash
   openssl rand -hex 32
   ```
3. **Import the repo.** In [Vercel](https://vercel.com/new), choose **Add New → Project → Import** the GitHub repository. No build command, framework preset or output directory is needed — Vercel detects `/api` functions automatically.
4. **Add environment variables** under Project Settings → Environment Variables, for **Production, Preview and Development**:
   - `UPSTASH_REDIS_REST_URL`
   - `UPSTASH_REDIS_REST_TOKEN`
   - `AUTH_SECRET` — the value from step 2
5. **Deploy.** Click Deploy. Every push to `main` deploys automatically.
6. **Verify.** Open the deployment URL, create an account, reload the page (session should persist), walk into a gallery and confirm a discovery appears after refresh.

### Production checklist

- Use a custom domain with HTTPS (Vercel provisions the certificate automatically).
- Keep `AUTH_SECRET` stable — rotating it signs everyone out.
- `Secure` cookies are enabled automatically when `VERCEL_ENV=production`.
- Sign-up and sign-in are rate-limited to 10 attempts per IP per 15 minutes.
- `vercel.json` sets CSP, HSTS, `X-Content-Type-Options`, `X-Frame-Options` and `no-store` on API responses.
- Sign-ups are open to everyone by design. Add email verification / invite codes if you want a private beta.

## Controls

| Key | Action |
| --- | --- |
| `W` `A` `S` `D` or `↑` `↓` | Walk / strafe |
| Mouse (click the scene to capture) | Look around |
| `Q` `E` or `←` `→` | Turn left / right |
| `Shift` | Walk faster |
| `1`–`5` | Teleport to a gallery |
| `M` / `G` / `H` | Map / Gallery guide / Help |
| `Esc` | Release the mouse / close panels |

> This is an independent, stylised interpretation created for demonstration purposes. It is not affiliated with the Musée du Louvre.
