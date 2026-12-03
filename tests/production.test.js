const fs = require('node:fs');
const path = require('node:path');
module.exports = async function run(h) {
  const cfg = JSON.parse(fs.readFileSync(path.join(h.ROOT, 'vercel.json'), 'utf8'));
  const headers = cfg.headers.reduce((m, x) => Object.assign(m, Object.fromEntries(x.headers.map((y) => [y.key, y.value]))), {});
  h.assert.equal(headers['Strict-Transport-Security'], 'max-age=31536000; includeSubDomains; preload');
  h.assert.ok(headers['Content-Security-Policy'].includes("default-src 'self'"));
  h.assert.ok(headers['Content-Security-Policy'].includes("frame-ancestors 'none'"));
  const auth = fs.readFileSync(path.join(h.ROOT, 'api/_lib/auth.js'), 'utf8');
  h.assert.ok(auth.includes('HttpOnly') && auth.includes('SameSite=Lax'));
  h.assert.ok(auth.includes('Secure'), 'Secure cookie in production');
  const html = fs.readFileSync(path.join(h.ROOT, 'index.html'), 'utf8');
  h.assert.ok(html.includes('href="/css/styles.css"') && html.includes('src="/js/app.js"'), 'root-absolute assets');
};
