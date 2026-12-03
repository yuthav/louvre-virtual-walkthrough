module.exports = async function run(h) {
  const a = await h.signup(h);
  const c = h.cookie(a.token);
  let res = h.mkRes();
  await h.handlers.consent(h.mkReq('POST', {
    consents: { terms: true, privacy: true, processing: true, sharing: true }, version: '2026-12-02'
  }, { cookie: c }), res);
  h.assert.equal(res.statusCode, 200);

  res = h.mkRes();
  await h.handlers.consent(h.mkReq('POST', {
    consents: { terms: true }, version: '1999-01-01'
  }, { cookie: c }), res);
  h.assert.equal(res.statusCode, 409);
  h.assert.equal(h.body(res).error, 'CONSENT_VERSION_STALE');

  res = h.mkRes();
  await h.handlers.withdraw(h.mkReq('POST', { purpose: 'sharing' }, { cookie: c }), res);
  h.assert.equal(res.statusCode, 200);

  res = h.mkRes();
  await h.handlers.galleries(h.mkReq('POST', { plan: 'free', name: 'G' }, { cookie: c }), res);
  const id = h.body(res).gallery.id;
  await h.activateSubscription(a.userId, id, 'creator');
  res = h.mkRes();
  await h.handlers.publish(h.mkReq('POST', { published: true }, { cookie: c, _query: { id: id } }), res);
  h.assert.equal(res.statusCode, 403);
  h.assert.equal(h.body(res).error, 'CONSENT_REQUIRED');

  res = h.mkRes();
  await h.handlers.consent(h.mkReq('GET', null, { cookie: c }), res);
  h.assert.equal(res.statusCode, 200);
  h.assert.ok(h.body(res).consents.some((r) => r.purpose === 'sharing' && r.withdrawn === true));
};
