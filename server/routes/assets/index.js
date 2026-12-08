const db = require('../../lib/db');
const G = require('../../lib/gallery');
const E = require('../../lib/entitlement');
const B = require('../../lib/billing');
const A = require('../../lib/assets');
const { fail, allow, apiError } = require('../../lib/errors');

function readBytes(req) {
  if (Buffer.isBuffer(req.body)) return req.body;
  if (typeof req.body === 'string') {
    return (req.headers['x-encoding'] === 'base64') ? Buffer.from(req.body, 'base64') : Buffer.from(req.body, 'binary');
  }
  if (req.body && Buffer.isBuffer(req.body.data)) return req.body.data;
  if (req.body && typeof req.body.data === 'string') return Buffer.from(req.body.data, 'base64');
  return null;
}

module.exports = async function handler(req, res) {
  try {
    if (req.method !== 'POST') return allow(res, ['POST']);
    const { user } = G.requireSession(req);
    const galleryId = String(req.headers['x-gallery-id'] || (req.body && req.body.galleryId) || '');
    if (!galleryId) throw apiError('INVALID_DOCUMENT', 'Gallery id is required.');
    const { doc } = await G.requireGalleryAccess(req, galleryId);
    const sub = await B.readSubscription(user.id);
    const plan = E.planForGallery(sub, galleryId);
    const limits = E.limitsForPlan(plan);

    const mime = String(req.headers['x-mime'] || (req.body && req.body.mime) || 'image/jpeg');
    const bytes = readBytes(req);
    A.validate(bytes, mime);

    const count = await db.incr('louvre:rl:upload:' + user.id);
    if (count === 1) await db.expire('louvre:rl:upload:' + user.id, 3600);
    if (count > limits.uploadsPerHour) throw apiError('RATE_LIMITED', 'Upload limit reached for this hour.');

    if (G.countPhotos(doc) >= limits.photos) throw apiError('ASSET_LIMIT', 'Photo limit reached for this gallery.');

    const record = await A.storePhoto(user.id, galleryId, bytes, mime);

    let target = null;
    for (const floor of doc.floors || []) {
      for (const room of floor.rooms || []) {
        if (!target || (room.photos || []).length < (target.photos || []).length) target = room;
      }
    }
    if (!target || (target.photos || []).length >= 5) {
      await A.deleteAsset(record.id);
      throw apiError('INVALID_DOCUMENT', 'No free photo slot available.');
    }
    target.photos = target.photos || [];
    target.photos.push({ id: 'pho_' + record.id, assetId: record.id, slot: target.photos.length, caption: '' });
    await G.persist(doc);
    return res.status(201).json({ asset: record, gallery: doc });
  } catch (err) { return fail(res, err); }
};
