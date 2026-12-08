/* Louvre Studio contract suite. Run with: npm test */
const path = require('node:path');
const harness = require('./harness.js');

const FILES = [
  'config.test.js',
  'contract.test.js',
  'stubs.test.js',
  'db.test.js',
  'entitlement.test.js',
  'signup-consent.test.js',
  'country.test.js',
  'starter-curation.test.js',
  'consent.test.js',
  'galleries.test.js',
  'public.test.js',
  'billing.test.js',
  'assets.test.js',
  'data-rights.test.js',
  'editor-ui.test.js',
  'renderer.test.js',
  'public-ui.test.js',
  'legal.test.js',
  'production.test.js'
];

async function main() {
  const h = await harness.start();
  let passed = 0;
  try {
    for (const file of FILES) {
      const run = require(path.join(__dirname, file));
      await run(h);
      passed++;
      console.log('ok - ' + file);
    }
    console.log('\n' + passed + ' named test files passed');
  } finally {
    h.stop();
  }
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
