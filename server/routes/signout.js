const a = require('../lib/auth');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return a.methodNotAllowed(res);
  a.clearSessionCookie(res);
  return res.status(200).json({ ok: true });
};
