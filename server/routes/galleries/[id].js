const db = require('../../lib/db');
const G = require('../../lib/gallery');
const E = require('../../lib/entitlement');
const B = require('../../lib/billing');
const C = require('../../lib/consent');
const A = require('../../lib/assets');
const { fail, allow, apiError } = require('../../lib/errors');

module.exports = async function handler(req, res) {
  try {
    const id = req.query && req.query.id;
    const { user, doc } = await G.requireGalleryAccess(req, id);
    const sub = await B.readSubscription(user.id);
    const plan = E.planForGallery(sub, id);

    if (req.method === 'GET') return res.status(200).json({ gallery: doc, plan: plan });

    if (req.method === 'PUT') {
      const body = req.body || {};
      const incoming = body.document || body;
      await C.requireConsent(user.id, ['terms', 'privacy', 'processing']);
      if (body.expectedUpdatedAt && body.expectedUpdatedAt !== doc.updatedAt) {
        throw apiError('STALE_VERSION', 'This gallery changed in another tab.');
      }
      const limits = E.limitsForPlan(plan);
      const candidate = Object.assign({}, doc, {
        name: String(incoming.name || doc.name).slice(0, 80),
        floors: incoming.floors || doc.floors
      });
      const check = G.validateGalleryDocument(candidate, limits);
      if (!check.ok) throw apiError(check.errors[0], 'This gallery exceeds its plan limits.');
      const merged = Object.assign({}, candidate, { plan: doc.plan, status: doc.status, id: doc.id, ownerId: doc.ownerId });
      /* Once the visitor edits the curated document it belongs to them. */
      if (doc.starter && (candidate.name !== doc.name || JSON.stringify(candidate.floors) !== JSON.stringify(doc.floors))) {
        merged.starter = false;
      }
      await G.persist(merged);
      return res.status(200).json({ gallery: merged, plan: plan });
    }

    if (req.method === 'DELETE') {
      for (const floor of doc.floors || []) {
        for (const room of floor.rooms || []) {
          for (const photo of room.photos || []) {
            try { if (photo.assetId) await A.deleteAsset(photo.assetId); } catch (e) { /* already gone */ }
          }
        }
      }
      await db.hdel(G.KEY, id);
      const ids = await G.ownerIndex(user.id);
      await G.setOwnerIndex(user.id, ids.filter((x) => x !== id));
      try { await B.removeGalleryItem(user.id, id); } catch (e) { /* billing offline */ }
      return res.status(200).json({ ok: true });
    }
    return allow(res, ['GET', 'PUT', 'DELETE']);
  } catch (err) { return fail(res, err); }
};
