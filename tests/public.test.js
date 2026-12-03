module.exports = async function run(h) {
  const a = await h.signup(h);
  const c = h.cookie(a.token);
  let res = h.mkRes();
  await h.handlers.galleries(h.mkReq('POST', { plan: 'free', name: 'Public View' }, { cookie: c }), res);
  const id = h.body(res).gallery.id;
  await h.activateSubscription(a.userId, id, 'creator');

  res = h.mkRes();
  await h.handlers.publish(h.mkReq('POST', { published: true }, { cookie: c, _query: { id: id } }), res);
  const slug = h.body(res).slug;
  res = h.mkRes();
  await h.handlers.public(h.mkReq('GET', null, { _query: { slug: slug } }), res);
  h.assert.equal(res.statusCode, 200);
  const doc = h.body(res).gallery;
  h.assert.equal(doc.ownerId, undefined);
  h.assert.equal(doc.plan, undefined);
  h.assert.equal(doc.published, undefined);
  h.assert.ok(Array.isArray(doc.floors));

  res = h.mkRes();
  await h.handlers.public(h.mkReq('GET', null, { _query: { slug: 'not-a-real-slug' } }), res);
  h.assert.equal(res.statusCode, 404);
  h.assert.equal(h.body(res).error, 'SLUG_NOT_FOUND');

  res = h.mkRes();
  await h.handlers.assetById(h.mkReq('GET', null, { _query: { id: 'ast_missing' } }), res);
  h.assert.equal(res.statusCode, 404);
};
