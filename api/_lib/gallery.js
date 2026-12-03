/* Gallery documents: creation, validation and owner access. */
const db = require('./db');
const auth = require('./auth');
const { apiError } = require('./errors');
const { limitsForPlan } = require('./entitlement');

const KEY = 'louvre:galleries';
const OWNERS = 'louvre:owners';

function requireSession(req) {
  const s = auth.session(req);
  if (!s || !s.uid) throw apiError('AUTH_REQUIRED', 'Please sign in.');
  return { user: { id: s.uid, email: s.em } };
}

async function ownerIndex(userId) {
  const raw = await db.hget(OWNERS, userId);
  if (!raw) return [];
  try { const v = JSON.parse(raw); return Array.isArray(v) ? v : []; }
  catch (e) { return []; }
}

async function setOwnerIndex(userId, ids) {
  await db.hset(OWNERS, userId, JSON.stringify(ids));
}

async function getGallery(galleryId) {
  const raw = await db.hget(KEY, galleryId);
  if (!raw) throw apiError('GALLERY_NOT_FOUND', 'Gallery not found.');
  try { return JSON.parse(raw); } catch (e) { throw apiError('GALLERY_NOT_FOUND', 'Gallery not found.'); }
}

async function persist(doc) {
  doc.updatedAt = new Date().toISOString();
  await db.hset(KEY, doc.id, JSON.stringify(doc));
  return doc;
}

async function requireGalleryAccess(req, galleryId) {
  const { user } = requireSession(req);
  const doc = await getGallery(galleryId);
  if (doc.ownerId !== user.id) throw apiError('FORBIDDEN', 'You cannot access this gallery.');
  return { user, doc };
}

function countRooms(doc) {
  return (doc.floors || []).reduce((n, f) => n + ((f.rooms || []).length), 0);
}
function countPhotos(doc) {
  return (doc.floors || []).reduce((n, f) => n + (f.rooms || []).reduce((m, r) => m + ((r.photos || []).length), 0), 0);
}
function countFloors(doc) { return (doc.floors || []).length; }

function validateGalleryDocument(doc, limits) {
  limits = limits || limitsForPlan(doc.plan);
  const errors = [];
  if (!doc || typeof doc !== 'object') return { ok: false, errors: ['INVALID_DOCUMENT'] };
  if (!Array.isArray(doc.floors)) errors.push('INVALID_DOCUMENT');
  if (countFloors(doc) > limits.floors) errors.push('PLAN_LIMIT');
  if (countRooms(doc) > limits.rooms) errors.push('PLAN_LIMIT');
  if (countPhotos(doc) > limits.photos) errors.push('ASSET_LIMIT');
  for (const f of doc.floors || []) {
    if (!Array.isArray(f.rooms)) errors.push('INVALID_DOCUMENT');
    for (const r of f.rooms || []) {
      if (!Array.isArray(r.photos)) errors.push('INVALID_DOCUMENT');
      if (r.photos.length > 5) errors.push('INVALID_DOCUMENT');
    }
  }
  return { ok: errors.length === 0, errors: [...new Set(errors)] };
}

function newGalleryDocument(userId, plan, name) {
  const id = 'gal_' + require('node:crypto').randomUUID().replace(/-/g, '');
  return {
    id: id,
    ownerId: userId,
    name: String(name || 'My Gallery').slice(0, 80),
    slug: null,
    published: false,
    plan: plan || 'free',
    status: plan === 'free' ? 'active' : 'pending',
    template: 'themed-shell',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    floors: [{
      id: 'flr_1', index: 1, name: 'Ground Floor',
      rooms: [{ id: 'room_1', name: 'Main Room', wall: 'Linen', decor: 'None', photos: [] }]
    }]
  };
}

function publicView(doc) {
  return {
    id: doc.id, name: doc.name, slug: doc.slug, template: doc.template,
    floors: JSON.parse(JSON.stringify(doc.floors || []))
  };
}

module.exports = {
  KEY, OWNERS, requireSession, ownerIndex, setOwnerIndex,
  getGallery, persist, requireGalleryAccess,
  countRooms, countPhotos, countFloors, validateGalleryDocument,
  newGalleryDocument, publicView
};
