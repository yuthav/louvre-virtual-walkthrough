const fs = require('node:fs');
const path = require('node:path');
module.exports = async function run(h) {
  const src = fs.readFileSync(path.join(h.ROOT, 'js/gallery-viewer.js'), 'utf8');
  const data = fs.readFileSync(path.join(h.ROOT, 'js/data.js'), 'utf8');
  h.assert.ok(src.includes('LOUVRE_SLOT_COORDS'), 'uses slot coordinates');
  h.assert.ok(src.includes('fi * 4.2'), 'floor stack offset');
  h.assert.ok(src.includes('/api/assets/'), 'loads user photos');
  h.assert.ok(src.includes('MeshBasicMaterial'), 'photo planes');
  const slots = data.match(/\{ x: -?[\d.]+, y: [\d.]+ \}/g) || [];
  h.assert.equal(slots.length, 5);
  h.assert.ok(!src.includes('LOUVRE_ARTWORKS'), 'no curated art in user galleries');
};
