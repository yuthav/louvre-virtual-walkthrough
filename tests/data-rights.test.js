module.exports = async function run(h) {
  const a = await h.signup(h);
  const c = h.cookie(a.token);
  let res = h.mkRes();
  await h.handlers.galleries(h.mkReq('POST', { plan: 'free', name: 'Rights' }, { cookie: c }), res);
  const id = h.body(res).gallery.id;

  res = h.mkRes();
  await h.handlers.dataExport(h.mkReq('GET', null, { cookie: c }), res);
  h.assert.equal(res.statusCode, 200);
  const e = h.body(res);
  h.assert.ok(e.account);
  h.assert.ok(Array.isArray(e.galleries) && e.galleries.length === 1);
  h.assert.ok(Array.isArray(e.assets));
  h.assert.ok(Array.isArray(e.consents) && e.consents.length >= 3);
  h.assert.ok(Object.prototype.hasOwnProperty.call(e, 'subscription'));

  res = h.mkRes();
  await h.handlers.dataErase(h.mkReq('DELETE', {}, { cookie: c }), res);
  h.assert.equal(res.statusCode, 403);
  h.assert.equal(h.body(res).error, 'FORBIDDEN');

  res = h.mkRes();
  await h.handlers.dataErase(h.mkReq('DELETE', { confirm: true }, { cookie: c }), res);
  h.assert.equal(res.statusCode, 200);
  res = h.mkRes();
  await h.handlers.galleryById(h.mkReq('GET', null, { cookie: c, _query: { id: id } }), res);
  h.assert.equal(res.statusCode, 404);
  const consents = Object.values(h.redis.get('louvre:consents') || {}).map((v) => JSON.parse(v));
  h.assert.ok(consents.length >= 3);
  h.assert.ok(consents.every((r) => r.userId !== a.userId));
};
