const fs = require('node:fs');
const path = require('node:path');
module.exports = async function run(h) {
  const root = h.ROOT;
  const cfg = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
  h.assert.deepEqual(cfg.rewrites, [
    { source: '/api/(.*)', destination: '/api/[...path]?...path=$1' },
    { source: '/g/:slug', destination: '/index.html' },
    { source: '/studio', destination: '/index.html' }
  ]);
  const keys = cfg.headers.reduce((m, x) => m.concat(x.headers.map((y) => y.key)), []);
  ['X-Content-Type-Options', 'X-Frame-Options', 'Referrer-Policy', 'Permissions-Policy', 'Cross-Origin-Opener-Policy', 'Strict-Transport-Security', 'Content-Security-Policy'].forEach((k) => h.assert.ok(keys.includes(k), 'missing header ' + k));
  const apiCache = cfg.headers.find((x) => x.source === '/api/(.*)');
  h.assert.equal(apiCache.headers[0].key, 'Cache-Control');
  h.assert.equal(apiCache.headers[0].value, 'no-store');
  const env = fs.readFileSync(path.join(root, '.env.example'), 'utf8');
  ['UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN', 'BLOB_BASE_URL', 'BLOB_READ_WRITE_TOKEN', 'AUTH_SECRET', 'STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET', 'STRIPE_PRICE_CREATOR', 'STRIPE_PRICE_STUDIO'].forEach((k) => h.assert.ok(env.includes(k), 'missing env ' + k));
};
