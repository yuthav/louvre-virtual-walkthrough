const fs = require('node:fs');
const path = require('node:path');
module.exports = async function run(h) {
  const editor = fs.readFileSync(path.join(h.ROOT, 'js/editor.js'), 'utf8');
  const html = fs.readFileSync(path.join(h.ROOT, 'index.html'), 'utf8');
  ['studio-gallery-list', 'studio-stats', 'studio-rooms', 'studio-detail', 'studio-publish-btn', 'studio-share-consent', 'studio-file', 'studio-add-room', 'studio-add-floor', 'studio-export', 'studio-erase', 'studio-consent'].forEach((id) => h.assert.ok(html.includes('id="' + id + '"'), 'missing element ' + id));
  h.assert.ok(editor.includes('PAYMENT_REQUIRED') || editor.includes('Room limit reached'), 'room limit message');
  h.assert.ok(editor.includes('Public sharing consent is required'), 'sharing consent gate');
  const client = fs.readFileSync(path.join(h.ROOT, 'js/gallery.js'), 'utf8');
  h.assert.ok(client.includes('expectedUpdatedAt'), 'stale write guard');
  h.assert.ok(html.includes('18 years of age or older'), 'age confirmation');
  h.assert.ok(html.includes('FRENCH') === false, 'no stray label');
};
