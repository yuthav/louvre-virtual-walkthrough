const db = require('../../lib/db');
const G = require('../../lib/gallery');
const { fail, allow, apiError } = require('../../lib/errors');

module.exports = async function handler(req, res) {
  try {
    if (req.method !== 'GET') return allow(res, ['GET']);
    const slug = String((req.query && req.query.slug) || '');
    const id = await db.hget('louvre:slugs', slug);
    if (!id) throw apiError('SLUG_NOT_FOUND', 'This gallery link is not available.');
    const doc = await G.getGallery(id);
    if (!doc.published || doc.slug !== slug) throw apiError('SLUG_NOT_FOUND', 'This gallery link is not available.');
    res.setHeader('Cache-Control', 'public, max-age=60');
    return res.status(200).json({ gallery: G.publicView(doc) });
  } catch (err) { return fail(res, err); }
};
