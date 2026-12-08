const db = require('../../lib/db');
const C = require('../../lib/consent');
const G = require('../../lib/gallery');
const A = require('../../lib/assets');
const B = require('../../lib/billing');
const auth = require('../../lib/auth');
const { fail, allow, apiError } = require('../../lib/errors');

module.exports = async function handler(req, res) {
  try {
    if (req.method !== 'DELETE') return allow(res, ['DELETE']);
    const { user } = G.requireSession(req);
    if (!(req.body && req.body.confirm)) throw apiError('FORBIDDEN', 'Erasure must be explicitly confirmed.');
    const token = 'erased_' + require('node:crypto').randomBytes(12).toString('hex');
    const ids = await G.ownerIndex(user.id);
    for (const id of ids) {
      const doc = await G.getGallery(id);
      for (const floor of doc.floors || []) for (const room of floor.rooms || []) for (const p of room.photos || []) {
        try { await A.deleteAsset(p.assetId); } catch (e) { /* gone */ }
      }
      await db.hdel(G.KEY, id);
      if (doc.slug) await db.hdel('louvre:slugs', doc.slug);
      try { await B.removeGalleryItem(user.id, id); } catch (e) { /* billing offline */ }
    }
    await db.hdel(G.OWNERS, user.id);
    await db.hdel('louvre:users', user.email);
    await db.hdel('louvre:progress', user.id);
    await db.hdel(B.KEY, user.id);
    const all = await db.hgetall(C.CONSENTS);
    for (const key of Object.keys(all || {})) {
      const r = JSON.parse(all[key]);
      if (r.userId === user.id) await db.hset(C.CONSENTS, key, JSON.stringify(Object.assign({}, r, { userId: token, email: token })));
    }
    auth.clearSessionCookie(res);
    return res.status(200).json({ erased: true });
  } catch (err) { return fail(res, err); }
};
