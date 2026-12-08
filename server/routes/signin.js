const db = require('../lib/db');
const a = require('../lib/auth');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return a.methodNotAllowed(res);
  try {
    a.assertConfigured();
    await a.rateLimit(req, 'signin', 10);

    const body = req.body || {};
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    if (!email || !password) return res.status(400).json({ error: 'Enter your email and password.' });

    const raw = await db.hget('louvre:users', email);
    let user = null;
    if (raw) { try { user = JSON.parse(raw); } catch (err) { user = null; } }
    if (!user || !a.verifyPassword(password, user.salt, user.passwordHash)) {
      return res.status(401).json({ error: 'Incorrect email or password.' });
    }

    a.setSessionCookie(res, a.createToken(user));
    return res.status(200).json({ user: a.publicUser(user) });
  } catch (err) {
    return a.fail(res, err);
  }
};
