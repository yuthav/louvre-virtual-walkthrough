const crypto = require('node:crypto');
const db = require('../lib/db');
const a = require('../lib/auth');
const C = require('../lib/consent');
const G = require('../lib/gallery');
const COUNTRY = require('../lib/country');
const { apiError, fail } = require('../lib/errors');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return a.methodNotAllowed(res);
  try {
    a.assertConfigured();
    await a.rateLimit(req, 'signup', 10);

    const body = req.body || {};
    const name = typeof body.name === 'string' ? body.name.trim().replace(/\s+/g, ' ') : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (name.length < 2 || name.length > 80 || !/^[\p{L}\s'’.-]+$/u.test(name)) {
      return res.status(400).json({ error: 'Please enter a valid full name.' });
    }
    if (email.length > 254 || !EMAIL_RE.test(email)) {
      return res.status(400).json({ error: 'Enter a valid email address.' });
    }
    if (password.length < 8 || password.length > 128 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      return res.status(400).json({ error: 'Use 8–128 characters, including a letter and a number.' });
    }

    if (await db.hget('louvre:users', email)) {
      return res.status(409).json({ error: 'An account with this email already exists. Try signing in.' });
    }

    const detected = COUNTRY.fromRequest(req, body.country);
    const salt = crypto.randomBytes(16).toString('hex');
    const user = {
      id: 'visitor_' + crypto.randomUUID().replace(/-/g, ''),
      name: name,
      email: email,
      country: detected.country,
      countrySource: detected.source,
      salt: salt,
      passwordHash: a.hashPassword(password, salt),
      createdAt: new Date().toISOString()
    };
    const consents = body.consents || {};
    if (body.ageConfirmed === false) throw apiError('FORBIDDEN', 'You must be 18 or older.');
    for (const purpose of ['terms', 'privacy', 'processing']) {
      if (!consents[purpose]) throw apiError('CONSENT_REQUIRED', 'Consent is required: ' + purpose);
    }
    await db.hset('louvre:users', email, JSON.stringify(user));
    for (const purpose of ['terms', 'privacy', 'processing']) {
      await C.recordConsent(user.id, purpose, C.currentVersion(purpose), req, true);
    }
    for (const purpose of ['marketing', 'sharing']) {
      if (consents[purpose]) await C.recordConsent(user.id, purpose, C.currentVersion(purpose), req, true);
    }
    a.setSessionCookie(res, a.createToken(user));
    /* Free accounts start with their country-specific starter gallery. */
    const doc = G.newGalleryDocument(user.id, 'free', 'My Gallery');
    COUNTRY.seedGallery(doc, detected.country);
    await db.hset(G.KEY, doc.id, JSON.stringify(doc));
    await G.setOwnerIndex(user.id, [doc.id]);
    return res.status(200).json({
      user: a.publicUser(user),
      gallery: { id: doc.id, name: doc.name, country: doc.country }
    });
  } catch (err) {
    return fail(res, err);
  }
};
