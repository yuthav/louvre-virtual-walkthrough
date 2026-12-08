const db = require('../lib/db');
const a = require('../lib/auth');

function requireUser(req) {
  a.assertConfigured();
  const session = a.session(req);
  if (!session) {
    const e = new Error('Your session has expired. Please sign in again.');
    e.status = 401;
    throw e;
  }
  return session;
}

module.exports = async function handler(req, res) {
  try {
    const session = requireUser(req);

    if (req.method === 'GET') {
      const raw = await db.hget('louvre:progress', session.uid);
      let ids = [];
      if (raw) { try { const p = JSON.parse(raw); if (Array.isArray(p)) ids = p; } catch (err) { ids = []; } }
      return res.status(200).json({ ids: ids });
    }

    if (req.method === 'PUT') {
      const ids = (req.body && req.body.ids) || [];
      if (!Array.isArray(ids) || ids.length > 100 || ids.some((id) => typeof id !== 'string' || id.length > 60)) {
        return res.status(400).json({ error: 'Invalid progress payload.' });
      }
      await db.hset('louvre:progress', session.uid, JSON.stringify(ids));
      return res.status(200).json({ ok: true });
    }

    res.setHeader('Allow', 'GET, PUT');
    return res.status(405).json({ error: 'Method not allowed.' });
  } catch (err) {
    return a.fail(res, err);
  }
};
