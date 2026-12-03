module.exports = async function run(h) {
  const E = h.handlers.entitlement;
  ['limitsForPlan', 'validPlan', 'planForGallery', 'requireActivePlan'].forEach((k) => h.assert.equal(typeof E[k], 'function', k));
  const G = h.handlers.galleryLib;
  ['requireSession', 'requireGalleryAccess', 'ownerIndex', 'getGallery', 'persist', 'validateGalleryDocument', 'newGalleryDocument', 'publicView'].forEach((k) => h.assert.equal(typeof G[k], 'function', k));
  const C = h.handlers.consentLib;
  ['recordConsent', 'requireConsent', 'withdrawConsent', 'currentVersion'].forEach((k) => h.assert.equal(typeof C[k], 'function', k));
  const err = h.handlers.errors.apiError('CONFIG_MISSING', 'not configured');
  h.assert.equal(err.status, 503);
  h.assert.equal(err.code, 'CONFIG_MISSING');
};
