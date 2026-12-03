/* Shared error contract for the gallery platform. */
const STATUS = {
  AUTH_REQUIRED: 401,
  FORBIDDEN: 403,
  GALLERY_NOT_FOUND: 404,
  SLUG_NOT_FOUND: 404,
  PLAN_LIMIT: 409,
  STALE_VERSION: 409,
  CONSENT_REQUIRED: 403,
  CONSENT_VERSION_STALE: 409,
  PAYMENT_REQUIRED: 402,
  INVALID_DOCUMENT: 400,
  INVALID_ASSET: 400,
  ASSET_LIMIT: 409,
  RATE_LIMITED: 429,
  BAD_SIGNATURE: 400,
  BODY_TOO_LARGE: 413,
  BILLING_UNAVAILABLE: 503,
  CONFIG_MISSING: 503
};

function apiError(code, message) {
  const err = new Error(message || code);
  err.code = code;
  err.status = STATUS[code] || 500;
  return err;
}

function fail(res, err) {
  const status = err && err.status ? err.status : 500;
  return res.status(status).json({
    error: (err && err.code) || 'SERVER_ERROR',
    message: status === 500 ? 'The server had a problem. Please try again.' : ((err && err.message) || 'Request failed.')
  });
}

function allow(res, methods) {
  res.setHeader('Allow', methods.join(', '));
  return res.status(405).json({ error: 'METHOD_NOT_ALLOWED', message: 'Method not allowed.' });
}

module.exports = { STATUS, apiError, fail, allow };
