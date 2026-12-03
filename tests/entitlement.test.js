module.exports = async function run(h) {
  const E = h.handlers.entitlement;
  h.assert.deepEqual(
    { r: E.limitsForPlan('free').rooms, f: E.limitsForPlan('free').floors, p: E.limitsForPlan('free').photos },
    { r: 1, f: 1, p: 5 }
  );
  h.assert.deepEqual(
    { r: E.limitsForPlan('creator').rooms, f: E.limitsForPlan('creator').floors, p: E.limitsForPlan('creator').photos },
    { r: 4, f: 1, p: 100 }
  );
  h.assert.deepEqual(
    { r: E.limitsForPlan('studio').rooms, f: E.limitsForPlan('studio').floors, p: E.limitsForPlan('studio').photos },
    { r: 8, f: 2, p: 300 }
  );
  const active = {
    status: 'active', currentPeriodEnd: Math.floor(Date.now() / 1000) + 100,
    items: [{ galleryId: 'g1', priceId: 'price_creator', status: 'active' }]
  };
  h.assert.equal(E.planForGallery(active, 'g1'), 'creator');
  h.assert.equal(E.planForGallery(active, 'g2'), 'free');
  h.assert.equal(E.planForGallery({ status: 'canceled', currentPeriodEnd: 0, items: [] }, 'g1'), 'free');
  h.assert.throws(() => E.requireActivePlan('free'), (e) => e.code === 'PAYMENT_REQUIRED');
};
