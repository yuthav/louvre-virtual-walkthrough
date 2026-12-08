module.exports = async function run(h) {
  const A = require(h.ROOT + '/server/lib/assets.js');
  const tinyJpeg = Buffer.from([0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x04, 0x61, 0x62, 0xFF, 0xD9]);
  h.assert.deepEqual(A.stripMetadata(tinyJpeg, 'image/jpeg').subarray(0, 2), Buffer.from([0xFF, 0xD8]));

  const a = await h.signup(h);
  const c = h.cookie(a.token);
  let res = h.mkRes();
  await h.handlers.galleries(h.mkReq('POST', { plan: 'free', name: 'Photos' }, { cookie: c }), res);
  const id = h.body(res).gallery.id;

  res = h.mkRes();
  await h.handlers.assets(h.mkReq('POST', Buffer.alloc(4194304, 1), { cookie: c, 'x-gallery-id': id, 'x-mime': 'image/jpeg' }), res);
  h.assert.equal(res.statusCode, 201);
  res = h.mkRes();
  await h.handlers.assets(h.mkReq('POST', Buffer.alloc(4194305, 1), { cookie: c, 'x-gallery-id': id, 'x-mime': 'image/jpeg' }), res);
  h.assert.equal(res.statusCode, 413);
  h.assert.equal(h.body(res).error, 'BODY_TOO_LARGE');
  res = h.mkRes();
  await h.handlers.assets(h.mkReq('POST', tinyJpeg, { cookie: c, 'x-gallery-id': id, 'x-mime': 'image/gif' }), res);
  h.assert.equal(res.statusCode, 400);
  h.assert.equal(h.body(res).error, 'INVALID_ASSET');

  const small = Buffer.from([0xFF, 0xD8, 0xFF, 0xD9]);
  for (let i = 0; i < 4; i++) {
    res = h.mkRes();
    await h.handlers.assets(h.mkReq('POST', small, { cookie: c, 'x-gallery-id': id, 'x-mime': 'image/jpeg' }), res);
    h.assert.equal(res.statusCode, 201);
  }
  res = h.mkRes();
  await h.handlers.assets(h.mkReq('POST', small, { cookie: c, 'x-gallery-id': id, 'x-mime': 'image/jpeg' }), res);
  h.assert.equal(res.statusCode, 409);
  h.assert.equal(h.body(res).error, 'ASSET_LIMIT');

  const b = await h.signup(h);
  await h.handlers.galleries(h.mkReq('POST', { plan: 'free', name: 'Rate' }, { cookie: h.cookie(b.token) }), h.mkRes());
  const listRes = h.mkRes();
  await h.handlers.galleries(h.mkReq('GET', null, { cookie: h.cookie(b.token) }), listRes);
  res = h.mkRes();
  await h.handlers.assets(h.mkReq('POST', small, { cookie: h.cookie(b.token), 'x-gallery-id': h.body(listRes).galleries[0].id, 'x-mime': 'image/jpeg' }), res);
  h.assert.equal(res.statusCode, 201);
};
