module.exports = async function run(h) {
  const a = await h.signup(h);
  const c = h.cookie(a.token);
  let res = h.mkRes();
  await h.handlers.galleries(h.mkReq('GET', null, { cookie: c }), res);
  h.assert.equal(res.statusCode, 200);
  h.assert.equal(h.body(res).galleries.length, 1, 'starter gallery seeded at signup');
  const id = h.body(res).galleries[0].id;

  res = h.mkRes();
  await h.handlers.galleries(h.mkReq('POST', { plan: 'free', name: 'Second' }, { cookie: c }), res);
  h.assert.equal(res.statusCode, 402);
  h.assert.equal(h.body(res).error, 'PAYMENT_REQUIRED');

  const b = await h.signup(h);
  res = h.mkRes();
  await h.handlers.galleryById(h.mkReq('GET', null, { cookie: h.cookie(b.token), _query: { id: id } }), res);
  h.assert.equal(res.statusCode, 403);
  h.assert.equal(h.body(res).error, 'FORBIDDEN');

  res = h.mkRes();
  await h.handlers.galleryById(h.mkReq('PUT', { document: { floors: [] }, expectedUpdatedAt: 'stale' }, { cookie: c, _query: { id: id } }), res);
  h.assert.equal(res.statusCode, 409);
  h.assert.equal(h.body(res).error, 'STALE_VERSION');

  res = h.mkRes();
  await h.handlers.publish(h.mkReq('POST', { published: true }, { cookie: c, _query: { id: id } }), res);
  h.assert.equal(res.statusCode, 402);

  await h.activateSubscription(a.userId, id, 'creator');
  res = h.mkRes();
  await h.handlers.publish(h.mkReq('POST', { published: true }, { cookie: c, _query: { id: id } }), res);
  h.assert.equal(res.statusCode, 200);
  const slug = h.body(res).slug;
  h.assert.ok(slug.length >= 8);

  res = h.mkRes();
  await h.handlers.publish(h.mkReq('POST', { published: false }, { cookie: c, _query: { id: id } }), res);
  h.assert.equal(res.statusCode, 200);
  res = h.mkRes();
  await h.handlers.public(h.mkReq('GET', null, { _query: { slug: slug } }), res);
  h.assert.equal(res.statusCode, 404);
};
