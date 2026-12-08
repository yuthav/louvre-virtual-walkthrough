const db = require('../../lib/db');
const G = require('../../lib/gallery');
const E = require('../../lib/entitlement');
const B = require('../../lib/billing');
const { fail, allow, apiError } = require('../../lib/errors');
const auth = require('../../lib/auth');

module.exports = async function handler(req, res) {
  try {
    const { user } = G.requireSession(req);
    if (req.method === 'GET') {
      const ids = await G.ownerIndex(user.id);
      const list = [];
      for (const id of ids) {
        try {
          const doc = await G.getGallery(id);
          const sub = await B.readSubscription(user.id);
          list.push({
            id: doc.id, name: doc.name, plan: E.planForGallery(sub, doc.id),
            status: doc.status, published: !!doc.published, slug: doc.slug,
            starter: !!doc.starter, country: doc.country || null, curatorNote: doc.curatorNote || null,
            rooms: G.countRooms(doc), floors: G.countFloors(doc), photos: G.countPhotos(doc),
            updatedAt: doc.updatedAt
          });
        } catch (e) { /* a deleted id is skipped */ }
      }
      return res.status(200).json({ galleries: list });
    }
    if (req.method === 'POST') {
      const body = req.body || {};
      const plan = String(body.plan || 'free');
      if (!E.validPlan(plan)) throw apiError('INVALID_DOCUMENT', 'Unknown plan.');
      const ids = await G.ownerIndex(user.id);
      if (plan === 'free') {
        const sub = await B.readSubscription(user.id);
        for (const id of ids) {
          let plan;
          try { plan = E.planForGallery(sub, id); } catch (e) { continue; }
          if (plan === 'free') {
            throw apiError('PAYMENT_REQUIRED', 'One free gallery per account. Additional galleries need a plan.');
          }
        }
      }
      const doc = G.newGalleryDocument(user.id, plan, body.name);
      await db.hset(G.KEY, doc.id, JSON.stringify(doc));
      await G.setOwnerIndex(user.id, ids.concat([doc.id]));
      let checkout = null;
      if (plan !== 'free') {
        const session = auth.session(req);
        const origin = String(req.headers.origin || req.headers.referer || '').split('/').slice(0, 3).join('/') || 'http://localhost:3000';
        checkout = await B.createCheckoutSession(session.em || 'unknown@example.com', doc.id, plan, origin, user.id);
        doc.checkoutSessionId = checkout.id;
        await G.persist(doc);
      }
      return res.status(201).json({ gallery: doc, checkoutUrl: checkout && checkout.url });
    }
    return allow(res, ['GET', 'POST']);
  } catch (err) { return fail(res, err); }
};
