/* Upstash Redis REST client — no npm dependencies.
   All account data lives in two Redis hashes:
   louvre:users     field = lowercase email, value = JSON user record
   louvre:progress  field = user id,         value = JSON array of artwork ids
   louvre:rl:*      short-lived rate-limit counters                       */
const URL = process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;

function notConfigured() {
  const e = new Error('Authentication service is not configured. Add UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN to the Vercel project.');
  e.status = 503;
  return e;
}

async function command(args) {
  if (!URL || !TOKEN) throw notConfigured();
  let res;
  try {
    res = await fetch(URL, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'application/json' },
      body: JSON.stringify([args]),
      cache: 'no-store'
    });
  } catch (err) {
    const e = new Error('Could not reach the database. Please try again shortly.');
    e.status = 503;
    throw e;
  }
  let payload;
  try { payload = await res.json(); } catch (err) { payload = null; }
  const first = Array.isArray(payload) ? payload[0] : payload;
  if (!res.ok || !first || first.error) {
    const e = new Error((first && first.error) || 'Database request failed.');
    e.status = 502;
    throw e;
  }
  return first.result;
}

module.exports = {
  configured: () => !!(URL && TOKEN),
  assertConfigured: () => { if (!URL || !TOKEN) throw notConfigured(); },
  hget: (key, field) => command(['HGET', key, field]),
  hset: (key, field, value) => command(['HSET', key, field, value]),
  hgetall: (key) => command(['HGETALL', key]),
  hdel: (key, field) => command(['HDEL', key, field]),
  incr: (key) => command(['INCR', key]),
  expire: (key, seconds) => command(['EXPIRE', key, seconds])
};
