const db = require('../../lib/db');
const C = require('../../lib/consent');
const G = require('../../lib/gallery');
const { fail, allow, apiError } = require('../../lib/errors');

module.exports = async function handler(req, res) {
  try {
    const { user } = G.requireSession(req);
    if (req.method === 'GET') {
      const all = await db.hgetall(C.CONSENTS);
      const records = Object.values(all || {}).map((v) => { try { return JSON.parse(v); } catch (e) { return null; } })
        .filter((r) => r && r.userId === user.id);
      return res.status(200).json({ consents: records, versions: C.CONSENT_VERSIONS });
    }
    if (req.method === 'POST') {
      const body = req.body || {};
      const incoming = body.consents || {};
      if (body.ageConfirmed === false) throw apiError('FORBIDDEN', 'You must be 18 or older.');
      const required = ['terms', 'privacy', 'processing'];
      for (const purpose of required) {
        if (!incoming[purpose]) throw apiError('CONSENT_REQUIRED', 'Consent is required: ' + purpose);
        await C.recordConsent(user.id, purpose, body.version || C.currentVersion(purpose), req, true);
      }
      for (const purpose of ['marketing', 'sharing']) {
        if (incoming[purpose]) await C.recordConsent(user.id, purpose, body.version || C.currentVersion(purpose), req, true);
      }
      return res.status(200).json({ ok: true, versions: C.CONSENT_VERSIONS });
    }
    return allow(res, ['GET', 'POST']);
  } catch (err) { return fail(res, err); }
};
