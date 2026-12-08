/* Photo intake: validation, metadata stripping and storage. */
const crypto = require('node:crypto');
const db = require('./db');
const blob = require('./blob');
const { apiError } = require('./errors');

const KEY = 'louvre:assets';
const MAX_PHOTO_BYTES = 4194304;
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];

/* Remove JPEG APP segments and PNG text chunks before storage. */
function stripMetadata(bytes, mime) {
  const b = Buffer.from(bytes);
  if (mime === 'image/jpeg' && b.length > 4 && b[0] === 0xFF && b[1] === 0xD8) {
    const out = [Buffer.from([0xFF, 0xD8])];
    let i = 2;
    while (i + 4 <= b.length) {
      if (b[i] !== 0xFF) { out.push(b.slice(i)); break; }
      const marker = b[i + 1];
      if (marker === 0xDA || marker === 0xD9) { out.push(b.slice(i)); break; }
      if (marker >= 0xE0 && marker <= 0xEF) {
        const len = b.readUInt16BE(i + 2);
        i += 2 + len;
        continue;
      }
      out.push(b.slice(i, i + 2));
      i += 2;
    }
    return Buffer.concat(out);
  }
  if (mime === 'image/png' && b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) {
    const chunks = [b.subarray(0, 8)];
    let i = 8;
    while (i + 8 <= b.length) {
      const len = b.readUInt32BE(i);
      const type = b.subarray(i + 4, i + 8).toString('ascii');
      const end = Math.min(b.length, i + 12 + len);
      if (!['tEXt', 'iTXt', 'zTXt', 'eXIf'].includes(type)) chunks.push(b.subarray(i, end));
      i = end;
      if (type === 'IEND') break;
    }
    return Buffer.concat(chunks);
  }
  return b;
}

function validate(bytes, mime) {
  if (!bytes || !Buffer.isBuffer(bytes) || bytes.length === 0) throw apiError('INVALID_ASSET', 'Empty upload.');
  if (bytes.length > MAX_PHOTO_BYTES) throw apiError('BODY_TOO_LARGE', 'Photos must be 4 MB or smaller.');
  if (!ALLOWED.includes(mime)) throw apiError('INVALID_ASSET', 'Use JPEG, PNG or WebP.');
}

async function storePhoto(userId, galleryId, bytes, mime) {
  validate(bytes, mime);
  const cleaned = stripMetadata(bytes, mime);
  const id = 'ast_' + crypto.randomUUID().replace(/-/g, '');
  const path = 'galleries/' + userId + '/' + galleryId + '/' + id;
  const stored = await blob.put(path, cleaned, mime);
  /* Vercel Blob may append a suffix; always store the path it returned. */
  const storedPath = (stored && stored.pathname) || path;
  const record = {
    id, ownerId: userId, galleryId, path: storedPath,
    bytes: cleaned.length, mime, createdAt: new Date().toISOString()
  };
  await db.hset(KEY, id, JSON.stringify(record));
  return record;
}

async function getAsset(id) {
  const raw = await db.hget(KEY, id);
  if (!raw) throw apiError('GALLERY_NOT_FOUND', 'Photo not found.');
  try { return JSON.parse(raw); } catch (e) { throw apiError('GALLERY_NOT_FOUND', 'Photo not found.'); }
}

async function deleteAsset(id) {
  const record = await getAsset(id);
  try { await blob.del(record.path); } catch (e) { /* storage may already be gone */ }
  await db.hdel(KEY, id);
  return record;
}

module.exports = { KEY, MAX_PHOTO_BYTES, ALLOWED, validate, stripMetadata, storePhoto, getAsset, deleteAsset };
