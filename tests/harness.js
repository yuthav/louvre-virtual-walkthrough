/* Shared mock runtime for the Louvre Studio contract suite.
   Starts in-memory Redis, Blob and Stripe servers, then loads handlers. */
const http = require('node:http');
const crypto = require('node:crypto');
const path = require('node:path');
const assert = require('node:assert/strict');
const ROOT = path.resolve(__dirname, '..');

const redis = new Map();
const blobs = new Map();
const subscriptions = new Map();

function writeJson(res, value, status) {
  res.writeHead(status || 200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(value));
}

const redisServer = http.createServer((req, res) => {
  let raw = '';
  req.on('data', (c) => { raw += c; });
  req.on('end', () => {
    let parsed = [];
    try { parsed = JSON.parse(raw || '[]'); } catch (e) { parsed = []; }
    const single = Array.isArray(parsed) && parsed.length > 0 && !Array.isArray(parsed[0]);
    const commands = single ? [parsed] : (Array.isArray(parsed) ? parsed : []);
    const results = commands.map(([cmd, key, field, value]) => {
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
    writeJson(res, single ? results[0] : results);
  });
});

const blobServer = http.createServer((req, res) => {
  const key = decodeURIComponent((req.url || '').replace(/^\//, ''));
  const chunks = [];
  req.on('data', (c) => chunks.push(c));
  req.on('end', () => {
    if (req.method === 'PUT') { blobs.set(key, Buffer.concat(chunks)); return writeJson(res, {}); }
    if (req.method === 'GET') {
      const b = blobs.get(key);
      if (!b) { res.writeHead(404); return res.end(); }
      res.writeHead(200); return res.end(b);
    }
    if (req.method === 'DELETE') { blobs.delete(key); return writeJson(res, {}); }
    res.writeHead(405); res.end();
  });
});

const stripeServer = http.createServer((req, res) => {
  let raw = '';
  req.on('data', (c) => { raw += c; });
  req.on('end', () => {
    const url = req.url || '';
    let body = { id: 'obj_1' };
    if (url === '/v1/customers') body = { id: 'cus_test_1' };
    else if (url === '/v1/checkout/sessions') body = { id: 'cs_test_1', url: 'http://localhost/checkout' };
    else if (url === '/v1/billing_portal/sessions') body = { url: 'http://localhost/portal' };
    else if (url.startsWith('/v1/subscriptions/')) body = subscriptions.get(url.split('/').pop()) || { id: 'sub_test', status: 'active', items: { data: [] } };
    else if (url.startsWith('/v1/subscription_items/')) body = { id: url.split('/').pop(), deleted: true };
    writeJson(res, body);
  });
});

function listen(server, port) { return new Promise((resolve) => server.listen(port, '127.0.0.1', resolve)); }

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
  return { method: method, body: body == null ? null : body, headers: headers || {}, query: (headers || {})._query || {} };
}
function body(res) { return res.body || JSON.parse(res.payload || '{}'); }
function cookie(token) { return 'louvre_session=' + token; }
function tokenFrom(res) { return String(res.headers['Set-Cookie'] || '').split(';')[0].replace('louvre_session=', ''); }

async function signup(h, overrides) {
  const o = overrides || {};
  const email = o.email || ('user_' + Date.now() + Math.random().toString(36).slice(2) + '@example.com');
  const res = mkRes();
  await h.handlers.signup(mkReq('POST', {
    name: o.name || 'Camille Dubois', email: email, password: o.password || 'Louvre2026',
    country: o.country,
    ageConfirmed: o.ageConfirmed !== false,
    version: o.version || '2026-12-02',
    consents: o.consents || { terms: true, privacy: true, processing: true, sharing: true }
  }, {
    'x-vercel-ip-country': o.ipCountry,
    'x-forwarded-for': '10.' + Math.floor(Math.random() * 255) + '.' + Math.floor(Math.random() * 255) + '.' + Math.floor(Math.random() * 255),
    'user-agent': 'contract-test'
  }), res);
  return { res: res, email: email, token: tokenFrom(res), userId: body(res).user && body(res).user.id, gallery: body(res).gallery };
}

async function activateSubscription(h, userId, galleryId, plan) {
  const price = plan === 'studio' ? 'price_studio' : 'price_creator';
  subscriptions.set('sub_' + userId, {
    id: 'sub_' + userId, status: 'active', customer: 'cus_test_1',
    items: { data: [{ id: 'si_' + userId, status: 'active', price: { id: price }, metadata: { galleryId: galleryId, userId: userId }, current_period_end: Math.floor(Date.now() / 1000) + 86400 }] }
  });
  const event = {
    id: 'evt_' + crypto.randomUUID(), type: 'customer.subscription.updated',
    data: { object: {
      id: 'sub_' + userId, status: 'active', customer: 'cus_test_1',
      items: { data: [{ id: 'si_' + userId, status: 'active', price: { id: price }, metadata: { galleryId: galleryId, userId: userId }, current_period_end: Math.floor(Date.now() / 1000) + 86400 }] }
    } }
  };
  const raw = JSON.stringify(event);
  const ts = Math.floor(Date.now() / 1000);
  const sig = crypto.createHmac('sha256', 'whsec_test').update(ts + '.' + raw).digest('hex');
  const res = mkRes();
  await h.handlers.webhook(mkReq('POST', raw, { 'stripe-signature': 't=' + ts + ',v1=' + sig }), res);
  return res;
}

async function clearStarter(h, cookie, id) {
  let res = mkRes();
  await h.handlers.galleryById(mkReq('GET', null, { cookie: cookie, _query: { id: id } }), res);
  const doc = body(res).gallery;
  if (!doc || !doc.floors || !doc.floors[0] || !doc.floors[0].rooms[0]) return;
  doc.floors[0].rooms[0].photos = [];
  res = mkRes();
  await h.handlers.galleryById(mkReq('PUT', { document: doc, expectedUpdatedAt: doc.updatedAt }, { cookie: cookie, _query: { id: id } }), res);
  return res;
}

async function start() {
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
  process.env.NODE_ENV = 'test';

  const handlers = {
    signup: require(path.join(ROOT, 'server/routes/signup.js')),
    signin: require(path.join(ROOT, 'server/routes/signin.js')),
    signout: require(path.join(ROOT, 'server/routes/signout.js')),
    me: require(path.join(ROOT, 'server/routes/me.js')),
    progress: require(path.join(ROOT, 'server/routes/progress.js')),
    galleries: require(path.join(ROOT, 'server/routes/galleries/index.js')),
    galleryById: require(path.join(ROOT, 'server/routes/galleries/[id].js')),
    publish: require(path.join(ROOT, 'server/routes/galleries/[id]/publish.js')),
    assets: require(path.join(ROOT, 'server/routes/assets/index.js')),
    assetById: require(path.join(ROOT, 'server/routes/assets/[id].js')),
    consent: require(path.join(ROOT, 'server/routes/consent/index.js')),
    withdraw: require(path.join(ROOT, 'server/routes/consent/withdraw.js')),
    dataExport: require(path.join(ROOT, 'server/routes/data/export.js')),
    dataErase: require(path.join(ROOT, 'server/routes/data/erase.js')),
    checkout: require(path.join(ROOT, 'server/routes/billing/checkout.js')),
    portal: require(path.join(ROOT, 'server/routes/billing/portal.js')),
    webhook: require(path.join(ROOT, 'server/routes/stripe/webhook.js')),
    public: require(path.join(ROOT, 'server/routes/public/[slug].js')),
    errors: require(path.join(ROOT, 'server/lib/errors.js')),
    entitlement: require(path.join(ROOT, 'server/lib/entitlement.js')),
    consentLib: require(path.join(ROOT, 'server/lib/consent.js')),
    galleryLib: require(path.join(ROOT, 'server/lib/gallery.js')),
    countryLib: require(path.join(ROOT, 'server/lib/country.js'))
  };

  return {
    ROOT: ROOT, handlers: handlers, redis: redis, blobs: blobs, subscriptions: subscriptions,
    mkRes: mkRes, mkReq: mkReq, body: body, cookie: cookie, tokenFrom: tokenFrom,
    signup: (o) => signup({ handlers: handlers }, o),
    clearStarter: (cookie, id) => clearStarter({ handlers: handlers }, cookie, id),
    activateSubscription: (userId, galleryId, plan) => activateSubscription({ handlers: handlers }, userId, galleryId, plan),
    assert: assert, crypto: crypto,
    stop: () => { redisServer.close(); blobServer.close(); stripeServer.close(); }
  };
}

module.exports = { start: start, mkRes: mkRes, mkReq: mkReq, body: body, cookie: cookie };
