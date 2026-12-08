/* Versioned, evidenced consent. Records are append-only; the index points to the latest. */
const crypto = require('node:crypto');
const db = require('./db');
const { apiError } = require('./errors');
const auth = require('./auth');

const CONSENTS = 'louvre:consents';
const INDEX = 'louvre:consent_index';
const CONSENT_VERSIONS = {
  terms: '2026-12-02',
  privacy: '2026-12-02',
  processing: '2026-12-02',
  marketing: '2026-12-02',
  sharing: '2026-12-02'
};

function currentVersion(purpose) { return CONSENT_VERSIONS[purpose] || null; }

async function recordConsent(userId, purpose, version, req, accepted) {
  if (!currentVersion(purpose)) throw apiError('INVALID_DOCUMENT', 'Unknown consent purpose.');
  if (version !== currentVersion(purpose)) throw apiError('CONSENT_VERSION_STALE', 'The notice has changed. Please review it again.');
  if (accepted === false) throw apiError('CONSENT_REQUIRED', 'This consent is required.');
  const id = 'cons_' + crypto.randomUUID().replace(/-/g, '');
  const headers = (req && req.headers) || {};
  const record = {
    id, userId, purpose, version, accepted: true,
    at: new Date().toISOString(),
    ip: String(headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown',
    userAgent: String(headers['user-agent'] || '').slice(0, 300),
    source: (req && req.source) || 'signup'
  };
  await db.hset(CONSENTS, id, JSON.stringify(record));
  await db.hset(INDEX, userId + ':' + purpose, id);
  return record;
}

async function latestConsent(userId, purpose) {
  const id = await db.hget(INDEX, userId + ':' + purpose);
  if (!id) return null;
  const raw = await db.hget(CONSENTS, id);
  if (!raw) return null;
  try { return JSON.parse(raw); } catch (e) { return null; }
}

async function requireConsent(userId, purposes) {
  for (const purpose of purposes || []) {
    const record = await latestConsent(userId, purpose);
    if (!record || !record.accepted || record.withdrawn) {
      throw apiError('CONSENT_REQUIRED', 'Consent is required: ' + purpose);
    }
    if (record.version !== currentVersion(purpose)) {
      throw apiError('CONSENT_VERSION_STALE', 'The notice has changed. Please review it again.');
    }
  }
}

async function withdrawConsent(userId, purpose, req) {
  const existing = await latestConsent(userId, purpose);
  if (!existing) throw apiError('CONSENT_REQUIRED', 'No consent recorded.');
  const id = 'cons_' + crypto.randomUUID().replace(/-/g, '');
  const headers = (req && req.headers) || {};
  const record = {
    id, userId, purpose, version: existing.version, accepted: false, withdrawn: true,
    at: new Date().toISOString(),
    ip: String(headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown',
    userAgent: String(headers['user-agent'] || '').slice(0, 300),
    source: 'withdrawal'
  };
  await db.hset(CONSENTS, id, JSON.stringify(record));
  await db.hset(INDEX, userId + ':' + purpose, id);
  return record;
}

module.exports = {
  CONSENTS, INDEX, CONSENT_VERSIONS, currentVersion,
  recordConsent, latestConsent, requireConsent, withdrawConsent
};
