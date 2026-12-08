/* Minimal object-store client. Vercel Blob REST is used through env config.
   No SDK dependency; the same interface is mockable in tests. */
const { apiError } = require('./errors');
const BASE = process.env.BLOB_BASE_URL;
const TOKEN = process.env.BLOB_READ_WRITE_TOKEN;

function assertConfig() {
  if (!BASE || !TOKEN) throw apiError('CONFIG_MISSING', 'Blob storage is not configured.');
}

function headers(extra) {
  return Object.assign({ Authorization: 'Bearer ' + TOKEN }, extra || {});
}

async function put(path, bytes, mime) {
  assertConfig();
  const res = await fetch(BASE.replace(/\/$/, '') + '/' + path, {
    method: 'PUT',
    headers: headers({ 'Content-Type': mime || 'application/octet-stream', 'x-blob-access': 'private' }),
    body: bytes,
    cache: 'no-store'
  });
  if (!res.ok) throw apiError('INVALID_ASSET', 'Could not store the photo.');
  return BASE.replace(/\/$/, '') + '/' + path;
}

async function get(path) {
  assertConfig();
  const res = await fetch(BASE.replace(/\/$/, '') + '/' + path, { headers: headers(), cache: 'no-store' });
  if (!res.ok) throw apiError('GALLERY_NOT_FOUND', 'Photo not found.');
  return Buffer.from(await res.arrayBuffer());
}

async function del(path) {
  assertConfig();
  await fetch(BASE.replace(/\/$/, '') + '/' + path, { method: 'DELETE', headers: headers(), cache: 'no-store' });
}

module.exports = { assertConfig, put, get, del };
