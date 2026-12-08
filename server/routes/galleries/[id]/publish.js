const crypto = require('node:crypto');
const G = require('../../../lib/gallery');
const E = require('../../../lib/entitlement');
const B = require('../../../lib/billing');
const C = require('../../../lib/consent');
const db = require('../../../lib/db');
const { fail, allow, apiError } = require('../../../lib/errors');

module.exports = async function handler(req, res) {
  try {
    if (req.method !== 'POST') return allow(res, ['POST']);
    const id = req.query && req.query.id;
    const { user, doc } = await G.requireGalleryAccess(req, id);
    const sub = await B.readSubscription(user.id);
    const plan = E.planForGallery(sub, id);
    const publish = !!(req.body && req.body.published);

    if (!publish) {
      doc.published = false;
      doc.slug = null;
      await G.persist(doc);
      return res.status(200).json({ published: false, slug: null });
    }

    E.requireActivePlan(plan);
    await C.requireConsent(user.id, ['sharing']);
    const base = String(doc.name || 'gallery').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'gallery';
    doc.slug = base + '-' + crypto.randomBytes(3).toString('hex');
    doc.published = true;
    await db.hset('louvre:slugs', doc.slug, doc.id);
    await G.persist(doc);
    return res.status(200).json({ published: true, slug: doc.slug });
  } catch (err) { return fail(res, err); }
};
