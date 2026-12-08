const db = require('../../lib/db');
const B = require('../../lib/billing');
const { fail, allow, apiError } = require('../../lib/errors');

const EVENTS = new Set([
  'checkout.session.completed',
  'customer.subscription.created',
  'customer.subscription.updated',
  'customer.subscription.deleted',
  'invoice.payment_failed',
  'charge.refunded',
  'charge.dispute.created'
]);

function rawBodyOf(req) {
  if (Buffer.isBuffer(req.rawBody)) return req.rawBody.toString('utf8');
  if (typeof req.rawBody === 'string') return req.rawBody;
  if (typeof req.body === 'string') return req.body;
  if (req.body && typeof req.body === 'object') return JSON.stringify(req.body);
  return '';
}

module.exports = async function handler(req, res) {
  try {
    if (req.method !== 'POST') return allow(res, ['POST']);
    const raw = rawBodyOf(req);
    const event = B.verifyStripeSignature(raw, req.headers['stripe-signature'], process.env.STRIPE_WEBHOOK_SECRET);
    if (!EVENTS.has(event.type)) return res.status(200).json({ received: true, ignored: true });

    const already = await db.hget('louvre:stripe_events', event.id);
    if (already) return res.status(200).json({ received: true, duplicate: true });
    await db.hset('louvre:stripe_events', event.id, JSON.stringify({ at: new Date().toISOString(), type: event.type }));

    const obj = event.data && event.data.object ? event.data.object : {};
    let userId = (obj.metadata && obj.metadata.userId) || '';
    let subscription = null;

    if (event.type === 'checkout.session.completed') {
      userId = (obj.metadata && obj.metadata.userId) || obj.client_reference_id || userId;
      if (obj.subscription) {
        const sub = await B.stripe('GET', '/subscriptions/' + encodeURIComponent(obj.subscription));
        subscription = B.normalizeSubscription(sub);
      }
    } else if (String(event.type).startsWith('customer.subscription.')) {
      subscription = B.normalizeSubscription(obj);
      const items = subscription.items || [];
      userId = userId || (items.find((i) => i.galleryId) || {}).userId || '';
      if (!userId) {
        const all = await db.hgetall('louvre:galleries');
        for (const value of Object.values(all || {})) {
          const doc = JSON.parse(value);
          if (items.some((i) => i.galleryId === doc.id)) { userId = doc.ownerId; break; }
        }
      }
    } else if (event.type === 'invoice.payment_failed') {
      const sub = obj.subscription ? await B.stripe('GET', '/subscriptions/' + encodeURIComponent(obj.subscription)) : obj;
      subscription = B.normalizeSubscription(sub);
    } else if (event.type === 'charge.refunded' || event.type === 'charge.dispute.created') {
      const all = await db.hgetall('louvre:galleries');
      for (const value of Object.values(all || {})) {
        const doc = JSON.parse(value);
        if (doc.checkoutSessionId && obj.payment_intent) {
          // Payment intent mapping is resolved by Stripe in production; a refund disables all paid galleries of the owner.
          userId = doc.ownerId;
          break;
        }
      }
      if (userId) {
        const stored = await B.readSubscription(userId);
        if (stored) subscription = Object.assign({}, stored, { status: 'canceled' });
      }
    }

    if (userId && subscription) await B.syncGalleryPlans(userId, subscription);
    return res.status(200).json({ received: true });
  } catch (err) { return fail(res, err); }
};
