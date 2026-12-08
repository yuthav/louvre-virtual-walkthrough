module.exports = async function run(h) {
  const db = require(h.ROOT + '/server/lib/db.js');
  await db.hset('louvre:test', 'a', '1');
  h.assert.equal(await db.hget('louvre:test', 'a'), '1');
  h.assert.equal(await db.hget('louvre:test', 'missing'), null);
  await db.hset('louvre:test', 'b', '2');
  h.assert.deepEqual(Object.keys(await db.hgetall('louvre:test')).sort(), ['a', 'b']);
  await db.hdel('louvre:test', 'a');
  h.assert.equal(await db.hget('louvre:test', 'a'), null);
  h.assert.equal(await db.incr('louvre:rl:test'), 1);
  h.assert.equal(await db.incr('louvre:rl:test'), 2);
  h.assert.equal(await db.expire('louvre:rl:test', 900), 1);
};
