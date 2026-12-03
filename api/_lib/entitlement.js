/* Per-gallery plan limits. FREE is the fail-closed default. */
const { apiError } = require('./errors');

const PLANS = {
  free: { id: 'free', price: 0, rooms: 1, floors: 1, photos: 5, storageBytes: 209715200, uploadsPerHour: 30 },
  creator: { id: 'creator', price: 10, rooms: 4, floors: 1, photos: 100, storageBytes: 2147483648, uploadsPerHour: 30 },
  studio: { id: 'studio', price: 25, rooms: 8, floors: 2, photos: 300, storageBytes: 10737418240, uploadsPerHour: 30 }
};

const PLAN_BY_PRICE = {};
['creator', 'studio'].forEach((p) => {
  const id = process.env['STRIPE_PRICE_' + p.toUpperCase()];
  if (id) PLAN_BY_PRICE[id] = p;
});

function limitsForPlan(plan) {
  return PLANS[plan] || PLANS.free;
}

function validPlan(plan) { return Object.prototype.hasOwnProperty.call(PLANS, plan); }

/* Read the plan for one gallery from a stored subscription state. */
function planForGallery(subscription, galleryId) {
  if (!subscription || subscription.status !== 'active') return 'free';
  const end = Number(subscription.currentPeriodEnd || 0);
  if (!end || end * 1000 < Date.now()) return 'free';
  const items = Array.isArray(subscription.items) ? subscription.items : [];
  const item = items.find((i) => i.galleryId === galleryId);
  if (!item || item.status !== 'active') return 'free';
  return PLAN_BY_PRICE[item.priceId] || 'free';
}

function requireActivePlan(plan) {
  if (plan === 'free') throw apiError('PAYMENT_REQUIRED', 'This gallery needs a paid plan.');
  return plan;
}

module.exports = { PLANS, PLAN_BY_PRICE, limitsForPlan, validPlan, planForGallery, requireActivePlan };
