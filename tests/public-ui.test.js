const fs = require('node:fs');
const path = require('node:path');
module.exports = async function run(h) {
  const app = fs.readFileSync(path.join(h.ROOT, 'js/app.js'), 'utf8');
  const html = fs.readFileSync(path.join(h.ROOT, 'index.html'), 'utf8');
  h.assert.ok(app.includes('/^\\/g\\/([^/]+)\\/?$/'), 'public route matcher');
  h.assert.ok(app.includes('LouvreGalleryViewer.open(data.gallery, true'), 'read-only viewer');
  h.assert.ok(html.includes('id="public-view"') && html.includes('id="public-canvas"'));
  h.assert.ok(html.includes('read-only visit'), 'read-only label');
  h.assert.ok(app.includes('topbar.style.display = \'none\''), 'chrome hidden on public view');
};
