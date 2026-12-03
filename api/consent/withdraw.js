const C = require('../_lib/consent');
const G = require('../_lib/gallery');
const { fail, allow, apiError } = require('../_lib/errors');

module.exports = async function handler(req, res) {
  try {
    if (req.method !== 'POST') return allow(res, ['POST']);
    const { user } = G.requireSession(req);
    const purpose = String((req.body || {}).purpose || '');
    if (!C.currentVersion(purpose)) throw apiError('INVALID_DOCUMENT', 'Unknown consent purpose.');
    const record = await C.withdrawConsent(user.id, purpose, req);
    return res.status(200).json({ withdrawn: purpose, record: record });
  } catch (err) { return fail(res, err); }
};
