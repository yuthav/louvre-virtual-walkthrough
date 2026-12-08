module.exports = async function run(h) {
  const C = h.handlers.countryLib;

  /* Normalisation: G20 keeps its own gallery, other EU members join the EU bloc,
     unknown countries use the French control. */
  h.assert.equal(C.normalize('JP'), 'JP');
  h.assert.equal(C.normalize('ie'), 'EU');
  h.assert.equal(C.normalize('EU'), 'EU');
  h.assert.equal(C.normalize('SG'), 'FR');
  h.assert.equal(C.normalize('not-a-code'), null);

  const fromIp = C.fromRequest({ headers: { 'x-vercel-ip-country': 'us' } }, '');
  h.assert.deepEqual(fromIp, { country: 'US', source: 'ip' });
  const fromProfile = C.fromRequest({ headers: { 'x-vercel-ip-country': 'US' } }, 'JP');
  h.assert.deepEqual(fromProfile, { country: 'JP', source: 'profile' });
  const fallback = C.fromRequest({ headers: {} }, '');
  h.assert.deepEqual(fallback, { country: 'FR', source: 'default' });

  /* Explicit country at signup seeds a matching starter gallery. */
  const jp = await h.signup({ country: 'JP' });
  h.assert.equal(jp.res.statusCode, 200);
  h.assert.equal(h.body(jp.res).user.country, 'JP');
  h.assert.equal(h.body(jp.res).gallery.country, 'JP');
  let res = h.mkRes();
  await h.handlers.galleryById(h.mkReq('GET', null, { cookie: h.cookie(jp.token), _query: { id: jp.gallery.id } }), res);
  const doc = h.body(res).gallery;
  h.assert.equal(doc.name, 'Japanese Masters');
  h.assert.ok(doc.starter === true);
  h.assert.ok(doc.floors[0].rooms[0].photos.some((p) => p.title.indexOf('Great Wave') !== -1));
  h.assert.ok(doc.floors[0].rooms[0].photos.every((p) => p.starter === true && p.assetId === null));

  /* IP header alone determines the country when no field is supplied. */
  const us = await h.signup({ ipCountry: 'US' });
  h.assert.equal(h.body(us.res).user.country, 'US');
  h.assert.equal(h.body(us.res).user.countrySource, 'ip');
  h.assert.equal(h.body(us.res).gallery.name, 'American Icons');

  /* EU member gets a random European starter, not its own country. */
  const eu = await h.signup({ country: 'IE' });
  h.assert.equal(h.body(eu.res).user.country, 'EU');
  res = h.mkRes();
  await h.handlers.galleryById(h.mkReq('GET', null, { cookie: h.cookie(eu.token), _query: { id: eu.gallery.id } }), res);
  h.assert.ok(C.EU_POOL.some((s) => s.name === h.body(res).gallery.name), 'EU starter comes from the European pool');

  /* Profile field can be changed later and refreshes an untouched starter. */
  res = h.mkRes();
  await h.handlers.me(h.mkReq('POST', { country: 'FR' }, { cookie: h.cookie(jp.token) }), res);
  h.assert.equal(res.statusCode, 200);
  h.assert.equal(h.body(res).user.country, 'FR');
  res = h.mkRes();
  await h.handlers.galleryById(h.mkReq('GET', null, { cookie: h.cookie(jp.token), _query: { id: jp.gallery.id } }), res);
  h.assert.equal(h.body(res).gallery.name, 'The French Collection');

  /* /api/me continues to expose the country field. */
  res = h.mkRes();
  await h.handlers.me(h.mkReq('GET', null, { cookie: h.cookie(us.token) }), res);
  h.assert.equal(h.body(res).user.country, 'US');
};
