module.exports = async function run(h) {
  let a = await h.signup({ consents: { terms: true, privacy: false, processing: true } });
  h.assert.equal(a.res.statusCode, 403);
  h.assert.equal(h.body(a.res).error, 'CONSENT_REQUIRED');

  a = await h.signup({ ageConfirmed: false });
  h.assert.equal(a.res.statusCode, 403);

  a = await h.signup(h);
  h.assert.equal(a.res.statusCode, 200);
  h.assert.ok(a.token);
  const res = h.mkRes();
  await h.handlers.me(h.mkReq('GET', null, { cookie: h.cookie(a.token) }), res);
  h.assert.equal(h.body(res).user.id, a.userId);
};
