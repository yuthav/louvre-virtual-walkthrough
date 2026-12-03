const fs = require('node:fs');
const path = require('node:path');
module.exports = async function run(h) {
  const root = h.ROOT;
  const data = fs.readFileSync(path.join(root, 'js/data.js'), 'utf8');
  h.assert.ok(data.includes('rooms: 1, floors: 1, photos: 5'), 'Free limits');
  h.assert.ok(data.includes('rooms: 4, floors: 1, photos: 100'), 'Creator limits');
  h.assert.ok(data.includes('rooms: 8, floors: 2, photos: 300'), 'Studio limits');
  h.assert.ok(data.includes('storageBytes: 209715200'), 'Free storage');
  h.assert.ok(data.includes('uploadsPerHour: 30'), 'upload cap');
  const slots = data.match(/\{ x: -?[\d.]+, y: [\d.]+ \}/g) || [];
  h.assert.equal(slots.length, 5, 'five wall slots');
  const STATUS = h.handlers.errors.STATUS;
  const expected = {
    AUTH_REQUIRED: 401, FORBIDDEN: 403, GALLERY_NOT_FOUND: 404, SLUG_NOT_FOUND: 404,
    PLAN_LIMIT: 409, STALE_VERSION: 409, CONSENT_REQUIRED: 403, CONSENT_VERSION_STALE: 409,
    PAYMENT_REQUIRED: 402, INVALID_DOCUMENT: 400, INVALID_ASSET: 400, ASSET_LIMIT: 409,
    RATE_LIMITED: 429, BAD_SIGNATURE: 400, BODY_TOO_LARGE: 413, BILLING_UNAVAILABLE: 503, CONFIG_MISSING: 503
  };
  h.assert.deepEqual(STATUS, expected);
};
