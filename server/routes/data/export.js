const db = require('../../lib/db');
const C = require('../../lib/consent');
const G = require('../../lib/gallery');
const B = require('../../lib/billing');
const A = require('../../lib/assets');
const { fail, allow } = require('../../lib/errors');

module.exports = async function handler(req, res) {
  try {
    if (req.method !== 'GET') return allow(res, ['GET']);
    const { user } = G.requireSession(req);
    const ids = await G.ownerIndex(user.id);
    const galleries = [];
    for (const id of ids) { try { galleries.push(await G.getGallery(id)); } catch (e) { /* skip */ } }
    const allConsents = await db.hgetall(C.CONSENTS);
    const consents = Object.values(allConsents || {}).map((v) => { try { return JSON.parse(v); } catch (e) { return null; } })
      .filter((r) => r && r.userId === user.id);
    const allAssets = await db.hgetall(A.KEY);
    const assets = Object.values(allAssets || {}).map((v) => { try { return JSON.parse(v); } catch (e) { return null; } })
      .filter((r) => r && r.ownerId === user.id);
    const progress = await db.hget('louvre:progress', user.id);
    return res.status(200).json({
      account: user,
      galleries: galleries,
      assets: assets,
      consents: consents,
      subscription: await B.readSubscription(user.id),
      curatedProgress: progress ? JSON.parse(progress) : []
    });
  } catch (err) { return fail(res, err); }
};
