module.exports = async function run(h) {
  const C = h.handlers.countryLib;

  /* Every curated collection is complete: four labels and a curator note. */
  for (const code of Object.keys(C.G20)) {
    const s = C.starterFor(code);
    h.assert.equal(s.works.length, 4, code + ' has four starter works');
    h.assert.ok(typeof s.curatorNote === 'string' && s.curatorNote.length > 20, code + ' curator note');
    for (const [title, artist] of s.works) {
      h.assert.ok(title && artist, code + ' has titled, attributed works');
    }
  }
  for (const s of C.EU_POOL) h.assert.equal(s.works.length, 4, 'EU pool set is complete');

  /* A seeded free gallery carries the curation metadata. */
  const a = await h.signup({ country: 'FR' });
  const c = h.cookie(a.token);
  const id = a.gallery.id;
  let res = h.mkRes();
  await h.handlers.galleryById(h.mkReq('GET', null, { cookie: c, _query: { id: id } }), res);
  let doc = h.body(res).gallery;
  h.assert.ok(doc.starter === true);
  h.assert.equal(doc.country, 'FR');
  h.assert.ok(doc.curatorNote.includes('France'));
  h.assert.equal(doc.floors[0].rooms[0].photos.length, 4);
  h.assert.ok(doc.floors[0].rooms[0].photos.every((p) => p.starter === true && p.assetId === null));

  /* The gallery list exposes starter state without a second fetch. */
  res = h.mkRes();
  await h.handlers.galleries(h.mkReq('GET', null, { cookie: c }), res);
  h.assert.equal(h.body(res).galleries[0].starter, true);
  h.assert.equal(h.body(res).galleries[0].country, 'FR');

  /* Removing one curated label claims the gallery for the visitor. */
  doc.floors[0].rooms[0].photos.splice(0, 1);
  res = h.mkRes();
  await h.handlers.galleryById(h.mkReq('PUT', { document: doc, expectedUpdatedAt: doc.updatedAt }, { cookie: c, _query: { id: id } }), res);
  h.assert.equal(res.statusCode, 200);
  h.assert.equal(h.body(res).gallery.starter, false);
  h.assert.equal(h.body(res).gallery.floors[0].rooms[0].photos.length, 3);

  /* The profile endpoint no longer rewrites a gallery the visitor has edited. */
  res = h.mkRes();
  await h.handlers.me(h.mkReq('POST', { country: 'JP' }, { cookie: c }), res);
  h.assert.equal(res.statusCode, 200);
  res = h.mkRes();
  await h.handlers.galleryById(h.mkReq('GET', null, { cookie: c, _query: { id: id } }), res);
  h.assert.equal(h.body(res).gallery.name, 'The French Collection');
  h.assert.equal(h.body(res).gallery.floors[0].rooms[0].photos.length, 3);

  /* Clearing every curated label leaves a clean room ready for uploads. */
  const b = await h.signup({ country: 'IT' });
  const bc = h.cookie(b.token);
  res = h.mkRes();
  await h.handlers.galleryById(h.mkReq('GET', null, { cookie: bc, _query: { id: b.gallery.id } }), res);
  doc = h.body(res).gallery;
  for (const floor of doc.floors) {
    for (const room of floor.rooms) room.photos = room.photos.filter((p) => !p.starter);
  }
  res = h.mkRes();
  await h.handlers.galleryById(h.mkReq('PUT', { document: doc, expectedUpdatedAt: doc.updatedAt }, { cookie: bc, _query: { id: b.gallery.id } }), res);
  h.assert.equal(res.statusCode, 200);
  h.assert.equal(h.body(res).gallery.floors[0].rooms[0].photos.length, 0);
  h.assert.equal(h.body(res).gallery.starter, false);

  const small = Buffer.from([0xFF, 0xD8, 0xFF, 0xD9]);
  res = h.mkRes();
  await h.handlers.assets(h.mkReq('POST', small, { cookie: bc, 'x-gallery-id': b.gallery.id, 'x-mime': 'image/jpeg' }), res);
  h.assert.equal(res.statusCode, 201);
  const assetId = h.body(res).asset.id;
  res = h.mkRes();
  await h.handlers.galleryById(h.mkReq('GET', null, { cookie: bc, _query: { id: b.gallery.id } }), res);
  h.assert.equal(h.body(res).gallery.floors[0].rooms[0].photos.length, 1);

  /* Removing an uploaded photo clears both the asset and its slot. */
  res = h.mkRes();
  await h.handlers.assetById(h.mkReq('DELETE', null, { cookie: bc, _query: { id: assetId } }), res);
  h.assert.equal(res.statusCode, 200);
  res = h.mkRes();
  await h.handlers.galleryById(h.mkReq('GET', null, { cookie: bc, _query: { id: b.gallery.id } }), res);
  h.assert.equal(h.body(res).gallery.floors[0].rooms[0].photos.length, 0);
};
