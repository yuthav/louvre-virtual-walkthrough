const G = require('../../lib/gallery');
const E = require('../../lib/entitlement');
const B = require('../../lib/billing');
const auth = require('../../lib/auth');
const db = require('../../lib/db');
const { fail, allow, apiError } = require('../../lib/errors');

module.exports = async function handler(req, res) {
  try {
    if (req.method !== 'POST') return allow(res, ['POST']);
    const { user } = G.requireSession(req);
    const body = req.body || {};
    const galleryId = String(body.galleryId || '');
    const plan = String(body.plan || '');
    if (!E.validPlan(plan) || plan === 'free') throw apiError('INVALID_DOCUMENT', 'Choose Creator or Studio.');
    const { doc } = await G.requireGalleryAccess(req, galleryId);
    const origin = String(body.origin || req.headers.origin || 'http://localhost:3000');
    const session = await B.createCheckoutSession(user.email || (auth.session(req) || {}).em, galleryId, plan, origin, user.id);
    doc.plan = plan;
    doc.status = 'pending';
    doc.checkoutSessionId = session.id;
    await db.hset(G.KEY, doc.id, JSON.stringify(doc));
    return res.status(200).json({ url: session.url, id: session.id });
  } catch (err) { return fail(res, err); }
};
