/* Session signing, password hashing, cookies and rate limiting. */
const crypto = require('node:crypto');
const db = require('./db');

const SECRET = process.env.AUTH_SECRET;
const COOKIE = 'louvre_session';
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

function assertConfigured() {
  db.assertConfigured();
  if (!SECRET) {
    const e = new Error('Authentication service is not configured. Add AUTH_SECRET to the Vercel project.');
    e.status = 503;
    throw e;
  }
}

function publicUser(user) {
  return {
    id: user.id, name: user.name, email: user.email, createdAt: user.createdAt,
    country: user.country || 'FR', countrySource: user.countrySource || 'default'
  };
}

function hashPassword(password, salt) {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function verifyPassword(password, salt, expected) {
  if (!salt || !expected) return false;
  const actual = Buffer.from(hashPassword(password, salt), 'hex');
  const wanted = Buffer.from(expected, 'hex');
  if (actual.length !== wanted.length) return false;
  return crypto.timingSafeEqual(actual, wanted);
}

function createToken(user) {
  const payload = Buffer.from(JSON.stringify({
    uid: user.id,
    em: user.email,
    exp: Math.floor(Date.now() / 1000) + MAX_AGE
  })).toString('base64url');
  const sig = crypto.createHmac('sha256', SECRET).update(payload).digest('base64url');
  return payload + '.' + sig;
}

function readToken(token) {
  if (!token || typeof token !== 'string' || !SECRET) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const expected = crypto.createHmac('sha256', SECRET).update(parts[0]).digest();
  let actual;
  try { actual = Buffer.from(parts[1], 'base64url'); } catch (err) { return null; }
  if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) return null;
  try {
    const payload = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
    if (!payload.uid || !payload.em || !payload.exp || payload.exp < Date.now() / 1000) return null;
    return payload;
  } catch (err) { return null; }
}

function cookies(req) {
  const out = {};
  (req.headers.cookie || '').split(';').forEach((part) => {
    const i = part.indexOf('=');
    if (i > -1) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  });
  return out;
}

function session(req) {
  return readToken(cookies(req)[COOKIE]);
}

function setSessionCookie(res, token) {
  const secure = process.env.VERCEL_ENV === 'production' || process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader('Set-Cookie', COOKIE + '=' + token + '; Path=/; HttpOnly; SameSite=Lax; Max-Age=' + MAX_AGE + secure);
}

function clearSessionCookie(res) {
  const secure = process.env.VERCEL_ENV === 'production' || process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader('Set-Cookie', COOKIE + '=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0' + secure);
}

async function rateLimit(req, label, limit) {
  const forwarded = String(req.headers['x-forwarded-for'] || '');
  const ip = forwarded.split(',')[0].trim() || 'unknown';
  const key = 'louvre:rl:' + label + ':' + ip;
  const count = await db.incr(key);
  if (count === 1) await db.expire(key, 900);
  if (count > (limit || 12)) {
    const e = new Error('Too many attempts. Please wait a few minutes and try again.');
    e.status = 429;
    throw e;
  }
}

function fail(res, err) {
  const status = err && err.status ? err.status : 500;
  const message = status === 500 ? 'The server had a problem. Please try again.' : (err && err.message) || 'Request failed.';
  return res.status(status).json({ error: message });
}

function methodNotAllowed(res) {
  res.setHeader('Allow', 'POST');
  return res.status(405).json({ error: 'Method not allowed.' });
}

module.exports = {
  assertConfigured, publicUser, hashPassword, verifyPassword,
  createToken, session, setSessionCookie, clearSessionCookie,
  rateLimit, fail, methodNotAllowed, COOKIE
};
