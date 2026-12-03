module.exports = async function run(h) {
  const a = await h.signup(h);
  const c = h.cookie(a.token);
  let res = h.mkRes();
  await h.handlers.galleries(h.mkReq('POST', { plan: 'free', name: 'Billing' }, { cookie: c }), res);
  const id = h.body(res).gallery.id;

  res = h.mkRes();
  await h.handlers.checkout(h.mkReq('POST', { galleryId: id, plan: 'creator', origin: 'http://localhost' }, { cookie: c }), res);
  h.assert.equal(res.statusCode, 200);
  h.assert.ok(h.body(res).url);

  const raw = JSON.stringify({ id: 'evt_bad', type: 'checkout.session.completed', data: { object: {} } });
  res = h.mkRes();
  await h.handlers.webhook(h.mkReq('POST', raw, { 'stripe-signature': 't=' + Math.floor(Date.now() / 1000) + ',v1=deadbeef' }), res);
  h.assert.equal(res.statusCode, 400);
  h.assert.equal(h.body(res).error, 'BAD_SIGNATURE');

  const activated = await h.activateSubscription(a.userId, id, 'creator');
  h.assert.equal(activated.statusCode, 200);

  const event = {
    id: 'evt_dup_' + Date.now(), type: 'customer.subscription.updated',
    data: { object: { id: 'sub_' + a.userId, status: 'active', customer: 'cus_test_1', items: { data: [{ id: 'si_x', status: 'active', price: { id: 'price_creator' }, metadata: { galleryId: id }, current_period_end: Math.floor(Date.now() / 1000) + 100 }] } } }
  };
  const body = JSON.stringify(event);
  const ts = Math.floor(Date.now() / 1000);
  const sig = h.crypto.createHmac('sha256', 'whsec_test').update(ts + '.' + body).digest('hex');
  const sigHeader = 't=' + ts + ',v1=' + sig;
  res = h.mkRes();
  await h.handlers.webhook(h.mkReq('POST', body, { 'stripe-signature': sigHeader }), res);
  h.assert.equal(res.statusCode, 200);
  res = h.mkRes();
  await h.handlers.webhook(h.mkReq('POST', body, { 'stripe-signature': sigHeader }), res);
  h.assert.equal(h.body(res).duplicate, true);

  const refund = { id: 'evt_refund_' + Date.now(), type: 'charge.refunded', data: { object: { payment_intent: 'pi_1' } } };
  const rawRefund = JSON.stringify(refund);
  const ts2 = Math.floor(Date.now() / 1000);
  const sig2 = h.crypto.createHmac('sha256', 'whsec_test').update(ts2 + '.' + rawRefund).digest('hex');
  res = h.mkRes();
  await h.handlers.webhook(h.mkReq('POST', rawRefund, { 'stripe-signature': 't=' + ts2 + ',v1=' + sig2 }), res);
  h.assert.equal(res.statusCode, 200);
  res = h.mkRes();
  await h.handlers.galleryById(h.mkReq('GET', null, { cookie: c, _query: { id: id } }), res);
  h.assert.equal(h.body(res).gallery.status, 'past_due');
};
