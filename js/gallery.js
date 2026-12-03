/* ============================================================
   LE LOUVRE STUDIO — gallery API client
   ============================================================ */
(function () {
  'use strict';

  async function request(path, options) {
    const opts = Object.assign({ credentials: 'same-origin' }, options || {});
    if (opts.body && !(opts.body instanceof Blob) && !(opts.body instanceof ArrayBuffer) && typeof opts.body !== 'string') {
      opts.headers = Object.assign({ 'Content-Type': 'application/json' }, opts.headers || {});
      opts.body = JSON.stringify(opts.body);
    }
    const res = await fetch(path, opts);
    let data = null;
    try { data = await res.json(); } catch (e) { data = null; }
    if (!res.ok) {
      const err = new Error((data && data.message) || 'Request failed.');
      err.code = data && data.error;
      err.status = res.status;
      throw err;
    }
    return data;
  }

  const Studio = {
    list: () => request('/api/galleries'),
    create: (plan, name) => request('/api/galleries', { method: 'POST', body: { plan: plan, name: name } }),
    get: (id) => request('/api/galleries/' + encodeURIComponent(id)),
    save: (id, document, expectedUpdatedAt) => request('/api/galleries/' + encodeURIComponent(id), {
      method: 'PUT', body: { document: document, expectedUpdatedAt: expectedUpdatedAt }
    }),
    remove: (id) => request('/api/galleries/' + encodeURIComponent(id), { method: 'DELETE' }),
    publish: (id, published) => request('/api/galleries/' + encodeURIComponent(id) + '/publish', {
      method: 'POST', body: { published: published }
    }),
    upload: function (galleryId, file) {
      return request('/api/assets', {
        method: 'POST',
        headers: {
          'Content-Type': file.type || 'image/jpeg',
          'x-mime': file.type || 'image/jpeg',
          'x-gallery-id': galleryId
        },
        body: file
      });
    },
    deleteAsset: (id) => request('/api/assets/' + encodeURIComponent(id), { method: 'DELETE' }),
    consent: () => request('/api/consent'),
    recordConsent: (consents, version, ageConfirmed) => request('/api/consent', {
      method: 'POST', body: { consents: consents, version: version, ageConfirmed: ageConfirmed }
    }),
    withdraw: (purpose) => request('/api/consent/withdraw', { method: 'POST', body: { purpose: purpose } }),
    exportData: () => request('/api/data/export'),
    erase: () => request('/api/data/erase', { method: 'DELETE', body: { confirm: true } }),
    checkout: (galleryId, plan, origin) => request('/api/billing/checkout', {
      method: 'POST', body: { galleryId: galleryId, plan: plan, origin: origin }
    }),
    portal: (origin) => request('/api/billing/portal', { method: 'POST', body: { origin: origin } }),
    public: (slug) => request('/api/public/' + encodeURIComponent(slug))
  };

  window.LouvreStudio = Studio;
})();
