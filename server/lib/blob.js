/* Vercel Blob client, no SDK dependency.
   Local/mock stores (http://...) use a simple PUT/GET/DELETE path API.
   Production uses Vercel Blob's REST API: PUT /?pathname=..., private CDN GET,
   and POST /delete with the stored URL. The interface stays mockable in tests. */
const { apiError } = require('./errors');
const BASE = process.env.BLOB_BASE_URL;
const TOKEN = process.env.BLOB_READ_WRITE_TOKEN;

const API = 'https://vercel.com/api/blob';
const API_VERSION = '13';
const STORE_ID = String(TOKEN || '').split('_')[3] || '';

function assertConfig() {
  if (!BASE || !TOKEN) throw apiError('CONFIG_MISSING', 'Blob storage is not configured.');
}

function local() { return /^http:\/\//.test(String(BASE || '')); }
function base() { return String(BASE).replace(/\/$/, ''); }
function objectUrl(path) { return base() + '/' + String(path).split('/').map(encodeURIComponent).join('/'); }

function headers(extra) {
  return Object.assign({ Authorization: 'Bearer ' + TOKEN }, extra || {});
}
function apiHeaders(extra) {
  return headers(Object.assign({
    'x-api-version': API_VERSION,
    'x-vercel-blob-store-id': STORE_ID
  }, extra || {}));
}

async function put(path, bytes, mime) {
  assertConfig();
  if (local()) {
    const res = await fetch(objectUrl(path), {
      method: 'PUT',
      headers: headers({ 'Content-Type': mime || 'application/octet-stream', 'x-blob-access': 'private' }),
      body: bytes,
      cache: 'no-store'
    });
    if (!res.ok) throw apiError('INVALID_ASSET', 'Could not store the photo.');
    return { pathname: path, url: objectUrl(path) };
  }
  const res = await fetch(API + '/?pathname=' + encodeURIComponent(path), {
    method: 'PUT',
    headers: apiHeaders({
      'x-vercel-blob-access': 'private',
      'x-content-type': mime || 'application/octet-stream',
      'x-add-random-suffix': '0',
      'x-allow-overwrite': '1'
    }),
    body: bytes,
    cache: 'no-store'
  });
  if (!res.ok) throw apiError('INVALID_ASSET', 'Could not store the photo.');
  let out = {};
  try { out = await res.json(); } catch (e) { /* keep the requested pathname */ }
  return { pathname: out.pathname || path, url: out.url || objectUrl(out.pathname || path) };
}

async function get(path) {
  assertConfig();
  const res = await fetch(objectUrl(path), { headers: local() ? headers() : apiHeaders(), cache: 'no-store' });
  if (!res.ok) throw apiError('GALLERY_NOT_FOUND', 'Photo not found.');
  return Buffer.from(await res.arrayBuffer());
}

async function del(path) {
  assertConfig();
  if (local()) {
    await fetch(objectUrl(path), { method: 'DELETE', headers: headers(), cache: 'no-store' });
    return;
  }
  await fetch(API + '/delete', {
    method: 'POST',
    headers: apiHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ urls: [objectUrl(path)] }),
    cache: 'no-store'
  });
}

module.exports = { assertConfig, put, get, del, objectUrl };
