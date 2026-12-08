const db = require('../lib/db');
const a = require('../lib/auth');

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed.' });
  }
  try {
    a.assertConfigured();
    const session = a.session(req);
    if (!session) return res.status(200).json({ user: null });

    const raw = await db.hget('louvre:users', session.em);
    if (!raw) return res.status(200).json({ user: null });
    let user;
    try { user = JSON.parse(raw); } catch (err) { return res.status(200).json({ user: null }); }
    if (!user || user.id !== session.uid) return res.status(200).json({ user: null });

    return res.status(200).json({ user: a.publicUser(user) });
  } catch (err) {
    return a.fail(res, err);
  }
};
