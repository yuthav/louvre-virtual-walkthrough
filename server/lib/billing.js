/* Stripe via REST (no SDK dependency) and per-gallery item synchronisation. */
const crypto = require('node:crypto');
const db = require('./db');
const { apiError } = require('./errors');
const { PLAN_BY_PRICE } = require('./entitlement');
const G = require('./gallery');

const KEY = 'louvre:subscriptions';
const SECRET = process.env.STRIPE_SECRET_KEY;
const HOOK = process.env.STRIPE_WEBHOOK_SECRET;
const API = process.env.STRIPE_API_BASE || 'https://api.stripe.com/v1';

function assertConfig() {
  if (!SECRET) throw apiError('CONFIG_MISSING', 'Stripe is not configured.');
}

async function stripe(method, path, form) {
  assertConfig();
  const res = await fetch(API + path, {
    method,
    headers: {
      Authorization: 'Bearer ' + SECRET,
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: form ? new URLSearchParams(form).toString() : undefined,
    cache: 'no-store'
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw apiError('BILLING_UNAVAILABLE', (data.error && data.error.message) || 'Billing request failed.');
  return data;
}

async function getOrCreateCustomer(email) {
  const existing = await db.hget('louvre:customers', email);
  if (existing) return JSON.parse(existing);
  const customer = await stripe('POST', '/customers', { email: email, metadata: { source: 'louvre-studio' } });
  await db.hset('louvre:customers', email, JSON.stringify({ id: customer.id }));
  return { id: customer.id };
}

async function createCheckoutSession(email, galleryId, plan, origin, userId) {
  const priceId = process.env['STRIPE_PRICE_' + plan.toUpperCase()];
  if (!priceId) throw apiError('CONFIG_MISSING', 'No price configured for ' + plan + '.');
  const customer = await getOrCreateCustomer(email);
  const session = await stripe('POST', '/checkout/sessions', {
    mode: 'subscription',
    customer: customer.id,
    'line_items[0][price]': priceId,
    'line_items[0][quantity]': '1',
    success_url: origin + '/studio?checkout=success',
    cancel_url: origin + '/studio?checkout=cancel',
    'metadata[galleryId]': galleryId,
    'metadata[userId]': userId || '',
    'subscription_data[metadata][galleryId]': galleryId,
    'subscription_data[metadata][userId]': userId || ''
  });
  return { id: session.id, url: session.url, customerId: customer.id };
}

async function createPortalSession(email, origin) {
  const customer = await db.hget('louvre:customers', email);
  if (!customer) throw apiError('BILLING_UNAVAILABLE', 'No billing account yet.');
  const session = await stripe('POST', '/billing_portal/sessions', {
    customer: JSON.parse(customer).id,
    return_url: origin + '/studio'
  });
  return { url: session.url };
}

function verifyStripeSignature(rawBody, header, secret) {
  if (!secret) throw apiError('CONFIG_MISSING', 'Webhook secret is not configured.');
  if (!header) throw apiError('BAD_SIGNATURE', 'Missing signature.');
  const parts = {};
  header.split(',').forEach((p) => { const i = p.indexOf('='); if (i > -1) parts[p.slice(0, i).trim()] = p.slice(i + 1).trim(); });
  const ts = Number(parts.t);
  if (!ts || Math.abs(Date.now() / 1000 - ts) > 300) throw apiError('BAD_SIGNATURE', 'Stale signature.');
  const expected = crypto.createHmac('sha256', secret).update(ts + '.' + rawBody).digest('hex');
  const actual = parts.v1 || '';
  const a = Buffer.from(expected, 'hex');
  const b = Buffer.from(actual, 'hex');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) throw apiError('BAD_SIGNATURE', 'Invalid signature.');
  try { return JSON.parse(rawBody); } catch (e) { throw apiError('INVALID_DOCUMENT', 'Invalid webhook payload.'); }
}

function normalizeSubscription(sub) {
  const items = (sub.items && sub.items.data ? sub.items.data : []).map((it) => ({
    galleryId: (it.metadata && it.metadata.galleryId) || '',
    priceId: it.price && it.price.id ? it.price.id : '',
    status: it.status || 'active',
    stripeItemId: it.id || ''
  }));
  return {
    customerId: typeof sub.customer === 'string' ? sub.customer : (sub.customer && sub.customer.id) || '',
    subscriptionId: sub.id,
    status: sub.status || 'inactive',
    currentPeriodEnd: Number((sub.items && sub.items.data && sub.items.data[0] && sub.items.data[0].current_period_end) || 0),
    items: items
  };
}

async function syncGalleryPlans(userId, subscription) {
  await db.hset(KEY, userId, JSON.stringify(subscription));
  const ids = await G.ownerIndex(userId);
  for (const id of ids) {
    let doc;
    try { doc = await G.getGallery(id); } catch (e) { continue; }
    const item = subscription.items.find((i) => i.galleryId === id && i.status === 'active');
    const active = subscription.status === 'active' && item && PLAN_BY_PRICE[item.priceId];
    doc.status = active ? 'active' : 'past_due';
    if (active) doc.plan = PLAN_BY_PRICE[item.priceId];
    await G.persist(doc);
  }
}

async function readSubscription(userId) {
  const raw = await db.hget(KEY, userId);
  if (!raw) return null;
  try { return JSON.parse(raw); } catch (e) { return null; }
}

async function removeGalleryItem(userId, galleryId) {
  const sub = await readSubscription(userId);
  if (!sub || !sub.subscriptionId) return;
  const item = sub.items.find((i) => i.galleryId === galleryId);
  if (!item) return;
  const itemId = item.stripeItemId || (await findItemId(sub.subscriptionId, galleryId));
  if (itemId) await stripe('DELETE', '/subscription_items/' + encodeURIComponent(itemId));
  sub.items = sub.items.filter((i) => i.galleryId !== galleryId);
  if (sub.items.length === 0) {
    await stripe('POST', '/subscriptions/' + encodeURIComponent(sub.subscriptionId), { cancel_at_period_end: 'true' });
    sub.status = 'canceled';
  }
  await db.hset(KEY, userId, JSON.stringify(sub));
}

async function findItemId(subscriptionId, galleryId) {
  const sub = await stripe('GET', '/subscriptions/' + encodeURIComponent(subscriptionId));
  const items = (sub.items && sub.items.data) || [];
  const match = items.find((i) => i.metadata && i.metadata.galleryId === galleryId);
  return match ? match.id : null;
}

module.exports = {
  KEY, assertConfig, stripe, getOrCreateCustomer, createCheckoutSession,
  createPortalSession, verifyStripeSignature, normalizeSubscription,
  syncGalleryPlans, readSubscription, removeGalleryItem
};
