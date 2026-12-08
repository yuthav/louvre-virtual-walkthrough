/* Single Vercel Function: routes every /api/* path to the server modules. */
const url = require('node:url');

const MAP = {
  signup: 'signup.js', signin: 'signin.js', signout: 'signout.js',
  me: 'me.js', progress: 'progress.js',
  'galleries': 'galleries/index.js',
  'galleries/item': 'galleries/[id].js',
  'galleries/publish': 'galleries/[id]/publish.js',
  'assets': 'assets/index.js',
  'assets/item': 'assets/[id].js',
  'consent': 'consent/index.js',
  'consent/withdraw': 'consent/withdraw.js',
  'data/export': 'data/export.js',
  'data/erase': 'data/erase.js',
  'billing/checkout': 'billing/checkout.js',
  'billing/portal': 'billing/portal.js',
  'stripe/webhook': 'stripe/webhook.js',
  'public': 'public/[slug].js'
};

function routeOf(parts) {
  if (!parts.length) return null;
  const first = parts[0];
  if (['signup', 'signin', 'signout', 'me', 'progress'].includes(first)) return { key: first, file: MAP[first] };
  if (first === 'galleries') {
    if (parts.length === 1) return { key: 'galleries', file: MAP.galleries };
    return { key: parts[2] === 'publish' ? 'galleries/publish' : 'galleries/item', file: parts[2] === 'publish' ? MAP['galleries/publish'] : MAP['galleries/item'], id: parts[1] };
  }
  if (first === 'assets') {
    return parts.length === 1
      ? { key: 'assets', file: MAP.assets }
      : { key: 'assets/item', file: MAP['assets/item'], id: parts[1] };
  }
  if (first === 'consent') {
    return parts[1] === 'withdraw' ? { key: 'consent/withdraw', file: MAP['consent/withdraw'] } : { key: 'consent', file: MAP.consent };
  }
  if (first === 'data') return { key: 'data/' + (parts[1] || 'export'), file: MAP['data/' + (parts[1] || 'export')] };
  if (first === 'billing') return { key: 'billing/' + (parts[1] || 'checkout'), file: MAP['billing/' + (parts[1] || 'checkout')] };
  if (first === 'stripe' && parts[1] === 'webhook') return { key: 'stripe/webhook', file: MAP['stripe/webhook'] };
  if (first === 'public') return { key: 'public', file: MAP.public, slug: parts[1] };
  return null;
}

module.exports = async function handler(req, res) {
  const parsed = url.parse(req.url || '', true);
  let parts = [];
  if (Array.isArray(req.query && req.query.path)) parts = req.query.path;
  else if (typeof (req.query && req.query.path) === 'string') parts = req.query.path.split('/').filter(Boolean);
  else parts = (parsed.pathname || '').replace(/^\/api\/?/, '').split('/').filter(Boolean);

  const route = routeOf(parts);
  if (!route || !route.file) {
    return res.status(404).json({ error: 'GALLERY_NOT_FOUND', message: 'Unknown API route.' });
  }
  if (route.id) req.query = Object.assign({}, req.query, { id: decodeURIComponent(route.id) });
  if (route.slug) req.query = Object.assign({}, req.query, { slug: decodeURIComponent(route.slug) });
  const target = require('../server/routes/' + route.file);
  return target(req, res);
};
