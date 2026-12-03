const fs = require('node:fs');
const path = require('node:path');
module.exports = async function run(h) {
  ['terms.html', 'privacy.html', 'disclaimer.html'].forEach((f) => {
    const s = fs.readFileSync(path.join(h.ROOT, f), 'utf8');
    ['[DATE]', '[EMAIL]', '[OPERATOR', 'LOGO_DATA_URI', '**', 'Draft for legal review'].forEach((token) => {
      h.assert.ok(!s.includes(token), f + ' still contains ' + token);
    });
    h.assert.ok(s.includes('Louvre Studio'), f + ' operator name');
  });
};
