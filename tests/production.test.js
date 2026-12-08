const fs = require('node:fs');
const path = require('node:path');
module.exports = async function run(h) {
  const cfg = JSON.parse(fs.readFileSync(path.join(h.ROOT, 'vercel.json'), 'utf8'));
  const headers = cfg.headers.reduce((m, x) => Object.assign(m, Object.fromEntries(x.headers.map((y) => [y.key, y.value]))), {});
  h.assert.equal(headers['Strict-Transport-Security'], 'max-age=31536000; includeSubDomains; preload');
  h.assert.ok(headers['Content-Security-Policy'].includes("default-src 'self'"));
  h.assert.ok(headers['Content-Security-Policy'].includes("frame-ancestors 'none'"));
  const auth = fs.readFileSync(path.join(h.ROOT, 'server/lib/auth.js'), 'utf8');
  h.assert.ok(auth.includes('HttpOnly') && auth.includes('SameSite=Lax'));
  h.assert.ok(auth.includes('Secure'), 'Secure cookie in production');
  const html = fs.readFileSync(path.join(h.ROOT, 'index.html'), 'utf8');
  h.assert.ok(html.includes('href="/css/styles.css"') && html.includes('src="/js/app.js"'), 'root-absolute assets');
  const apiFiles = fs.readdirSync(path.join(h.ROOT, 'api'), { recursive: true }).filter((f) => String(f).endsWith('.js'));
  h.assert.equal(apiFiles.length, 1, 'Hobby plan allows one Serverless Function');
  h.assert.ok(apiFiles[0].endsWith('[...path].js'), 'catch-all dispatcher matches nested API paths');

  /* The single function must dispatch nested paths, not just one segment. */
  const dispatcher = require(path.join(h.ROOT, 'api/[...path].js'));
  const a = await h.signup(h);
  let r = h.mkRes();
  await dispatcher(Object.assign(h.mkReq('GET', null, { query: { path: ['data', 'export'] }, cookie: h.cookie(a.token) }), { url: '/api/data/export' }), r);
  h.assert.equal(r.statusCode, 200, 'nested /api/data/export is routed');
  r = h.mkRes();
  await dispatcher(Object.assign(h.mkReq('POST', { published: true }, { query: { path: ['galleries', a.gallery.id, 'publish'] }, cookie: h.cookie(a.token) }), { url: '/api/galleries/' + a.gallery.id + '/publish' }), r);
  h.assert.ok([200, 402].includes(r.statusCode), 'three-segment /api/galleries/:id/publish is routed');
};
