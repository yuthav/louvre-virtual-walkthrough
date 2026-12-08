const A = require('../../lib/assets');
const G = require('../../lib/gallery');
const blob = require('../../lib/blob');
const auth = require('../../lib/auth');
const { fail, allow, apiError } = require('../../lib/errors');

module.exports = async function handler(req, res) {
  try {
    const id = req.query && req.query.id;
    const asset = await A.getAsset(id);
    const session = auth.session(req);
    const isOwner = session && session.uid === asset.ownerId;
    let published = false;
    if (!isOwner) {
      const doc = await G.getGallery(asset.galleryId);
      published = !!doc.published;
    }
    if (!isOwner && !published) throw apiError('FORBIDDEN', 'This photo is not public.');

    if (req.method === 'GET') {
      const bytes = await blob.get(asset.path);
      res.setHeader('Content-Type', asset.mime);
      res.setHeader('Cache-Control', published ? 'public, max-age=3600' : 'no-store');
      res.status(200);
      if (typeof res.end === 'function') return res.end(bytes);
      return res.send(bytes);
    }
    if (req.method === 'DELETE') {
      if (!isOwner) throw apiError('FORBIDDEN', 'Only the owner can delete a photo.');
      const doc = await G.getGallery(asset.galleryId);
      for (const floor of doc.floors || []) {
        for (const room of floor.rooms || []) {
          room.photos = (room.photos || []).filter((p) => p.assetId !== id);
        }
      }
      await G.persist(doc);
      await A.deleteAsset(id);
      return res.status(200).json({ ok: true });
    }
    return allow(res, ['GET', 'DELETE']);
  } catch (err) { return fail(res, err); }
};
