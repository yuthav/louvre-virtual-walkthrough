const db = require('../lib/db');
const a = require('../lib/auth');
const G = require('../lib/gallery');
const COUNTRY = require('../lib/country');

async function currentUser(req) {
  const session = a.session(req);
  if (!session) return null;
  const raw = await db.hget('louvre:users', session.em);
  if (!raw) return null;
  let user;
  try { user = JSON.parse(raw); } catch (err) { return null; }
  if (!user || user.id !== session.uid) return null;
  return { session: session, user: user };
}

module.exports = async function handler(req, res) {
  try {
    a.assertConfigured();

    if (req.method === 'GET') {
      const found = await currentUser(req);
      if (!found) return res.status(200).json({ user: null });
      if (!found.user.country) {
        const detected = COUNTRY.fromRequest(req, null);
        found.user.country = detected.country;
        found.user.countrySource = detected.source;
        await db.hset('louvre:users', found.session.em, JSON.stringify(found.user));
      }
      return res.status(200).json({ user: a.publicUser(found.user) });
    }

    if (req.method === 'POST') {
      const found = await currentUser(req);
      if (!found) return res.status(401).json({ error: 'Please sign in.' });
      const detected = COUNTRY.fromRequest(req, (req.body || {}).country);
      found.user.country = detected.country;
      found.user.countrySource = detected.source;
      await db.hset('louvre:users', found.session.em, JSON.stringify(found.user));

      /* Refresh the starter gallery only while it is still untouched. */
      for (const id of await G.ownerIndex(found.user.id)) {
        try {
          const doc = await G.getGallery(id);
          if (doc.starter && doc.updatedAt === doc.createdAt) {
            COUNTRY.seedGallery(doc, detected.country);
            await G.persist(doc);
          }
        } catch (err) { /* a deleted gallery is skipped */ }
      }
      return res.status(200).json({ user: a.publicUser(found.user) });
    }

    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  } catch (err) {
    return a.fail(res, err);
  }
};
