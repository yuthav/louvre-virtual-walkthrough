const G = require('../../lib/gallery');
const B = require('../../lib/billing');
const auth = require('../../lib/auth');
const { fail, allow } = require('../../lib/errors');

module.exports = async function handler(req, res) {
  try {
    if (req.method !== 'POST') return allow(res, ['POST']);
    const { user } = G.requireSession(req);
    const origin = String((req.body || {}).origin || req.headers.origin || 'http://localhost:3000');
    const result = await B.createPortalSession(user.email || (auth.session(req) || {}).em, origin);
    return res.status(200).json(result);
  } catch (err) { return fail(res, err); }
};
