/* Louvre Studio API test suite. Run with: node tests/run.js */
const http = require('http');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..');

/* ---------- in-memory mocks ---------- */
const redis = new Map();
const redisServer = http.createServer((req, res) => {
  let raw = '';
  req.on('data', (c) => raw += c);
  req.on('end', () => {
    let commands;
    try { commands = JSON.parse(raw); } catch (e) { commands = []; }
    const out = commands.map(([cmd, key, field, value]) => {
      if (cmd === 'HGET') {
        const h = redis.get(key) || {};
        return { result: Object.prototype.hasOwnProperty.call(h, field) ? h[field] : null };
      }
      if (cmd === 'HSET') { const h = redis.get(key) || {}; h[field] = value; redis.set(key, h); return { result: 1 }; }
      if (cmd === 'HGETALL') return { result: redis.get(key) || {} };
      if (cmd === 'HDEL') { const h = redis.get(key) || {}; delete h[field]; redis.set(key, h); return { result: 1 }; }
      if (cmd === 'INCR') { const n = (redis.get(key) || 0) + 1; redis.set(key, n); return { result: n }; }
      if (cmd === 'EXPIRE') return { result: 1 };
      return { result: null };
    });
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(out));
  });
});

const blobs = new Map();
const blobServer = http.createServer((req, res) => {
  const key = decodeURIComponent(req.url.replace(/^\//, ''));
  let chunks = [];
  req.on('data', (c) => chunks.push(c));
  req.on('end', () => {
    if (req.method === 'PUT') { blobs.set(key, Buffer.concat(chunks)); res.writeHead(200); return res.end('{}'); }
    if (req.method === 'GET') {
      const b = blobs.get(key);
      if (!b) { res.writeHead(404); return res.end(); }
      res.writeHead(200); return res.end(b);
    }
    if (req.method === 'DELETE') { blobs.delete(key); res.writeHead(200); return res.end('{}'); }
    res.writeHead(405); res.end();
  });
});

const subscriptions = new Map();
let subscriptionCounter = 0;
const stripeServer = http.createServer((req, res) => {
  let raw = '';
  req.on('data', (c) => raw += c);
  req.on('end', () => {
    const form = new URLSearchParams(raw);
    const url = req.url || '';
    let body = {};
    if (req.method === 'POST' && url === '/v1/customers') body = { id: 'cus_test_1' };
    else if (req.method === 'POST' && url === '/v1/checkout/sessions') body = { id: 'cs_test_1', url: 'http://localhost/checkout' };
    else if (req.method === 'POST' && url === '/v1/billing_portal/sessions') body = { url: 'http://localhost/portal' };
    else if (req.method === 'GET' && url.startsWith('/v1/subscriptions/')) body = subscriptions.get(url.split('/').pop()) || { id: 'sub_test', status: 'active', items: { data: [] } };
    else if (req.method === 'DELETE' && url.startsWith('/v1/subscription_items/')) body = { id: url.split('/').pop(), deleted: true };
    else if (req.method === 'POST' && url.startsWith('/v1/subscriptions/')) body = { id: url.split('/').pop(), status: 'canceled' };
    else body = { id: 'obj_' + (++subscriptionCounter) };
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(body));
  });
});

/* ---------- helpers ---------- */
function mkRes() {
  return {
    statusCode: 200, headers: {}, payload: null,
    status(c) { this.statusCode = c; return this; },
    json(o) { this.headers['Content-Type'] = 'application/json'; this.payload = JSON.stringify(o); this.body = o; return this; },
    setHeader(k, v) { this.headers[k] = v; return this; },
    end(b) { this.payload = Buffer.isBuffer(b) ? b.toString('base64') : String(b); this.binary = Buffer.isBuffer(b) ? b : null; return this; },
    send(b) { return this.end(b); }
  };
}
function mkReq(method, body, headers) {
  return { method, body: body == null ? null : body, headers: headers || {}, query: (headers || {})._query || {} };
}
function body(res) { return res.body || JSON.parse(res.payload || '{}'); }
function signedCookie(token) { return 'louvre_session=' + token; }

async function listen(server, port) { return new Promise((r) => server.listen(port, '127.0.0.1', r)); }

/* ---------- tests ---------- */
async function main() {
  await Promise.all([listen(redisServer, 7899), listen(blobServer, 7900), listen(stripeServer, 7901)]);
  process.env.UPSTASH_REDIS_REST_URL = 'http://127.0.0.1:7899';
  process.env.UPSTASH_REDIS_REST_TOKEN = 't';
  process.env.BLOB_BASE_URL = 'http://127.0.0.1:7900';
  process.env.BLOB_READ_WRITE_TOKEN = 't';
  process.env.AUTH_SECRET = 'test-secret-'.repeat(5);
  process.env.STRIPE_SECRET_KEY = 'sk_test';
  process.env.STRIPE_WEBHOOK_SECRET = 'whsec_test';
  process.env.STRIPE_API_BASE = 'http://127.0.0.1:7901/v1';
  process.env.STRIPE_PRICE_CREATOR = 'price_creator';
  process.env.STRIPE_PRICE_STUDIO = 'price_studio';

  const signup = require(path.join(ROOT, 'api/signup.js'));
  const galleries = require(path.join(ROOT, 'api/galleries/index.js'));
  const galleryById = require(path.join(ROOT, 'api/galleries/[id].js'));
  const publish = require(path.join(ROOT, 'api/galleries/[id]/publish.js'));
  const assets = require(path.join(ROOT, 'api/assets/index.js'));
  const assetById = require(path.join(ROOT, 'api/assets/[id].js'));
  const consent = require(path.join(ROOT, 'api/consent/index.js'));
  const withdraw = require(path.join(ROOT, 'api/consent/withdraw.js'));
  const dataExport = require(path.join(ROOT, 'api/data/export.js'));
  const checkout = require(path.join(ROOT, 'api/billing/checkout.js'));
  const webhook = require(path.join(ROOT, 'api/stripe/webhook.js'));
  const publicRoute = require(path.join(ROOT, 'api/public/[slug].js'));

  let passed = 0;
  const ok = (name) => { passed++; console.log('ok - ' + name); };

  /* signup with consent */
  let r = mkRes();
  await signup(mkReq('POST', {
    name: 'Camille Dubois', email: 'camille@example.com', password: 'Louvre2026',
    ageConfirmed: true, version: '2026-12-02',
    consents: { terms: true, privacy: true, processing: true }
  }, { 'x-forwarded-for': '1.2.3.4' }), r);
  assert.equal(r.statusCode, 200);
  const cookie = r.headers['Set-Cookie'].split(';')[0];
  const userId = body(r).user.id;
  ok('signup with required consents');

  r = mkRes();
  await signup(mkReq('POST', {
    name: 'No Consent', email: 'no@example.com', password: 'Louvre2026', ageConfirmed: true,
    consents: { terms: true, privacy: false, processing: true }
  }), r);
  assert.equal(r.statusCode, 403);
  assert.equal(body(r).error, 'CONSENT_REQUIRED');
  ok('signup rejected without privacy consent');

  /* one free gallery */
  r = mkRes();
  await galleries(mkReq('POST', { plan: 'free', name: 'My First' }, { cookie: signedCookie(cookie.replace('louvre_session=', '')) }), r);
  assert.equal(r.statusCode, 201);
  const freeGallery = body(r).gallery;
  ok('free gallery created');

  r = mkRes();
  await galleries(mkReq('POST', { plan: 'free', name: 'Second Free' }, { cookie: signedCookie(cookie.replace('louvre_session=', '')) }), r);
  assert.equal(r.statusCode, 402);
  assert.equal(body(r).error, 'PAYMENT_REQUIRED');
  ok('second free gallery rejected');

  /* publish blocked on free */
  r = mkRes();
  await publish(mkReq('POST', { published: true }, { cookie: signedCookie(cookie.replace('louvre_session=', '')), _query: { id: freeGallery.id } }), r);
  assert.equal(r.statusCode, 402);
  ok('free gallery cannot publish');

  /* 6 photos on free rejected */
  const tinyJpeg = Buffer.from([0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x04, 'ab'.charCodeAt(0), 'cd'.charCodeAt(0), 0xFF, 0xD9]);
  for (let i = 0; i < 5; i++) {
    r = mkRes();
    await assets(mkReq('POST', tinyJpeg, { cookie: signedCookie(cookie.replace('louvre_session=', '')), 'x-gallery-id': freeGallery.id, 'x-mime': 'image/jpeg' }), r);
    assert.equal(r.statusCode, 201);
  }
  r = mkRes();
  await assets(mkReq('POST', tinyJpeg, { cookie: signedCookie(cookie.replace('louvre_session=', '')), 'x-gallery-id': freeGallery.id, 'x-mime': 'image/jpeg' }), r);
  assert.equal(r.statusCode, 409);
  assert.equal(body(r).error, 'ASSET_LIMIT');
  ok('sixth free photo rejected');

  /* oversized upload */
  r = mkRes();
  await assets(mkReq('POST', Buffer.alloc(4194305, 1), { cookie: signedCookie(cookie.replace('louvre_session=', '')), 'x-gallery-id': freeGallery.id, 'x-mime': 'image/jpeg' }), r);
  assert.equal(r.statusCode, 413);
  ok('oversized photo rejected');

  /* paid gallery via checkout */
  r = mkRes();
  await checkout(mkReq('POST', { galleryId: freeGallery.id, plan: 'creator', origin: 'http://localhost' }, { cookie: signedCookie(cookie.replace('louvre_session=', '')) }), r);
  assert.equal(r.statusCode, 200);
  const subId = 'sub_' + userId;
  subscriptions.set(subId, {
    id: subId, status: 'active', customer: 'cus_test_1',
    items: { data: [{ id: 'si_1', status: 'active', price: { id: 'price_creator' }, metadata: { galleryId: freeGallery.id, userId: userId }, current_period_end: Math.floor(Date.now() / 1000) + 86400 }] }
  });

  /* webhook signature + idempotency */
  const event = {
    id: 'evt_1', type: 'checkout.session.completed',
    data: { object: { metadata: { galleryId: freeGallery.id, userId: userId }, subscription: subId, customer: 'cus_test_1' } }
  };
  const raw = JSON.stringify(event);
  const ts = Math.floor(Date.now() / 1000);
  const sig = crypto.createHmac('sha256', 'whsec_test').update(ts + '.' + raw).digest('hex');
  const sigHeader = 't=' + ts + ',v1=' + sig;
  r = mkRes();
  await webhook(mkReq('POST', raw, { 'stripe-signature': sigHeader }), r);
  assert.equal(r.statusCode, 200);
  r = mkRes();
  await webhook(mkReq('POST', raw, { 'stripe-signature': sigHeader }), r);
  assert.equal(body(r).duplicate, true);
  ok('webhook verified and replay ignored');

  r = mkRes();
  await webhook(mkReq('POST', raw, { 'stripe-signature': 't=' + ts + ',v1=deadbeef' }), r);
  assert.equal(r.statusCode, 400);
  assert.equal(body(r).error, 'BAD_SIGNATURE');
  ok('bad webhook signature rejected');

  /* publish with sharing consent */
  r = mkRes();
  await consent(mkReq('POST', {
    consents: { terms: true, privacy: true, processing: true, sharing: true }, version: '2026-12-02'
  }, { cookie: signedCookie(cookie.replace('louvre_session=', '')) }), r);
  assert.equal(r.statusCode, 200);
  r = mkRes();
  await publish(mkReq('POST', { published: true }, { cookie: signedCookie(cookie.replace('louvre_session=', '')), _query: { id: freeGallery.id } }), r);
  assert.equal(r.statusCode, 200);
  const slug = body(r).slug;
  assert.ok(slug && slug.length > 8);
  ok('paid gallery published with sharing consent');

  r = mkRes();
  await publicRoute(mkReq('GET', null, { _query: { slug: slug } }), r);
  assert.equal(r.statusCode, 200);
  assert.equal(body(r).gallery.ownerId, undefined);
  assert.equal(body(r).gallery.plan, undefined);
  ok('public view hides private fields');

  /* asset lookup */
  const cookiesOnly = signedCookie(cookie.replace('louvre_session=', ''));
  r = mkRes();
  await assetById(mkReq('GET', null, { _query: { id: 'ast_missing' } }), r);
  assert.equal(r.statusCode, 404);
  ok('missing asset rejected');

  /* stale version */
  r = mkRes();
  await galleryById(mkReq('PUT', { document: { floors: [] }, expectedUpdatedAt: 'stale' }, { cookie: cookiesOnly, _query: { id: freeGallery.id } }), r);
  assert.equal(r.statusCode, 409);
  assert.equal(body(r).error, 'STALE_VERSION');
  ok('stale write rejected');

  /* consent withdrawal */
  r = mkRes();
  await withdraw(mkReq('POST', { purpose: 'sharing' }, { cookie: cookiesOnly }), r);
  assert.equal(r.statusCode, 200);
  r = mkRes();
  await publish(mkReq('POST', { published: true }, { cookie: cookiesOnly, _query: { id: freeGallery.id } }), r);
  assert.equal(r.statusCode, 403);
  assert.equal(body(r).error, 'CONSENT_REQUIRED');
  ok('withdrawn sharing consent blocks publish');

  /* export */
  r = mkRes();
  await dataExport(mkReq('GET', null, { cookie: cookiesOnly }), r);
  assert.equal(r.statusCode, 200);
  const exp = body(r);
  assert.ok(exp.account && exp.galleries && exp.assets && exp.consents && exp.subscription !== undefined);
  ok('data export has all five sections');

  console.log('\n' + passed + ' API tests passed');
  redisServer.close(); blobServer.close(); stripeServer.close();
}

main().catch((e) => { console.error(e); process.exitCode = 1; redisServer.close(); blobServer.close(); stripeServer.close(); });
