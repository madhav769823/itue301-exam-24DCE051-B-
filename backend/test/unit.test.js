// Offline tests: models are stubbed so no MongoDB is needed.
process.env.JWT_SECRET = 'testsecret';
const path = require('path');
const assert = require('assert');
const jwt = require('jsonwebtoken');

// ---- stub the three models before anything requires them ----
const stub = (name, obj) => { const p = require.resolve(path.join('..', 'models', name)); require.cache[p] = { id: p, filename: p, loaded: true, exports: obj }; };
const store = { hubs: { good: { _id: 'good', isOperational: true, save: async function () {} }, closed: { _id: 'closed', isOperational: false } }, parcels: {} };
let hubFindCount = 0;
stub('Hub', {
  findById: async (id) => store.hubs[id] || null,
  find: () => ({ lean: async () => { hubFindCount++; return Object.values(store.hubs); } }),
});
stub('Customer', { findById: async () => ({ email: 'a@b.com' }) });
stub('Parcel', {
  create: async (d) => { const p = { ...d, _id: 'p1', status: 'booked', save: async function () {} }; store.parcels.p1 = p; return p; },
  findById: async (id) => store.parcels[id] || null,
});

const app = require('../app');
require('../listeners/notificationListener');
const calculateCharge = require('../utils/charge');

const tok = (role, id = 'u1') => jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: '1h' });
let base;
const call = async (method, url, { token, body } = {}) => {
  const r = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) }, body: body && JSON.stringify(body) });
  return { status: r.status, headers: r.headers, json: await r.json() };
};
const ok = (name) => console.log('  PASS', name);

(async () => {
  const server = app.listen(0); base = `http://localhost:${server.address().port}`;

  assert.strictEqual(calculateCharge(2, 'express'), 135); ok('charge: 2kg express = 135');
  assert.strictEqual(calculateCharge(2, 'standard'), 90); ok('charge: 2kg standard = 90');
  assert.strictEqual(calculateCharge(0.5, 'express'), 90); ok('charge rounds to nearest rupee (0.5kg express = 90)');

  let r = await call('GET', '/api/v1/nope'); assert.strictEqual(r.status, 404); assert(!r.json.stack); ok('404 JSON, no stack');
  r = await call('GET', '/api/v1/parcels/my'); assert.strictEqual(r.status, 401); ok('401 no token');
  r = await call('GET', '/api/v1/parcels/my', { token: 'garbage' }); assert.strictEqual(r.status, 401); ok('401 bad token');
  const expired = jwt.sign({ id: 'u', role: 'customer' }, 'testsecret', { expiresIn: -10 });
  r = await call('GET', '/api/v1/parcels/my', { token: expired }); assert.strictEqual(r.status, 401); assert(/expired/i.test(r.json.message)); ok('401 expired token');
  r = await call('PATCH', '/api/v1/hubs/good', { token: tok('customer') }); assert.strictEqual(r.status, 403); ok('403 customer cannot toggle hub');
  r = await call('PATCH', '/api/v1/parcels/p1/status', { token: tok('customer') }); assert.strictEqual(r.status, 403); ok('403 customer cannot update status');
  r = await call('POST', '/api/v1/parcels', { token: tok('customer'), body: { originHubId: 'good', destinationCity: ' ', weightKg: 2, serviceType: 'standard' } }); assert.strictEqual(r.status, 400); ok('validateParcel 400 empty city');
  r = await call('POST', '/api/v1/parcels', { token: tok('customer'), body: { originHubId: 'good', destinationCity: 'Pune', weightKg: '2', serviceType: 'standard' } }); assert.strictEqual(r.status, 400); ok('validateParcel 400 weight not a number');
  r = await call('POST', '/api/v1/parcels', { token: tok('customer'), body: { originHubId: 'closed', destinationCity: 'Pune', weightKg: 2, serviceType: 'standard' } }); assert.strictEqual(r.status, 400); ok('400 closed hub');

  // Hubs cache: MISS -> HIT -> (toggle) -> MISS
  r = await call('GET', '/api/v1/hubs'); assert.strictEqual(r.headers.get('x-cache'), 'MISS'); ok('hubs first call MISS');
  r = await call('GET', '/api/v1/hubs'); assert.strictEqual(r.headers.get('x-cache'), 'HIT'); assert.strictEqual(hubFindCount, 1); ok('hubs second call HIT (DB queried once)');
  r = await call('PATCH', '/api/v1/hubs/good', { token: tok('agent') }); assert.strictEqual(r.status, 200); ok('agent toggles hub');
  r = await call('GET', '/api/v1/hubs'); assert.strictEqual(r.headers.get('x-cache'), 'MISS'); ok('after PATCH next GET is MISS');
  await call('PATCH', '/api/v1/hubs/good', { token: tok('agent') }); // toggle back to operational

  // Booking: client-sent charge ignored, 201 returned BEFORE [NOTIFY] done
  console.log('\n--- log evidence: POST log must appear before [NOTIFY] done ---');
  r = await call('POST', '/api/v1/parcels', { token: tok('customer'), body: { originHubId: 'good', destinationCity: 'Pune', weightKg: 2, serviceType: 'express', charge: 1 } });
  assert.strictEqual(r.status, 201); assert.strictEqual(r.json.parcel.charge, 135); assert(/^SP\d+/.test(r.json.parcel.trackingId)); ok('201, server charge 135 (client charge ignored)');

  // Cancel rules
  r = await call('PATCH', '/api/v1/parcels/p1/cancel', { token: tok('customer', 'someone-else') }); assert.strictEqual(r.status, 403); ok('403 cancel by non-owner');

  // Status flow
  r = await call('PATCH', '/api/v1/parcels/p1/status', { token: tok('agent'), body: { status: 'delivered' } }); assert.strictEqual(r.status, 400); ok('400 skipped move');
  r = await call('PATCH', '/api/v1/parcels/p1/status', { token: tok('agent'), body: { status: 'in-transit' } }); assert.strictEqual(r.status, 200); ok('200 booked -> in-transit');
  r = await call('PATCH', '/api/v1/parcels/p1/status', { token: tok('agent'), body: { status: 'booked' } }); assert.strictEqual(r.status, 400); ok('400 backward move');
  r = await call('PATCH', '/api/v1/parcels/p1/cancel', { token: tok('customer', 'u1') }); assert.strictEqual(r.status, 400); ok('400 cancel when not booked');

  // Error mapping
  const { errorHandler } = require('../middleware/errorHandlers');
  const fake = () => { const o = { s: 0, j: null, status(c) { o.s = c; return o; }, json(j) { o.j = j; return o; } }; return o; };
  let o = fake(); errorHandler({ code: 11000, keyValue: { email: 'x' } }, {}, o, () => {}); assert.strictEqual(o.s, 409); ok('duplicate key -> 409');
  o = fake(); errorHandler({ name: 'CastError', path: '_id', value: 'abc' }, {}, o, () => {}); assert.strictEqual(o.s, 400); ok('CastError -> 400');
  o = fake(); errorHandler({ name: 'ValidationError', errors: { a: { message: 'm1' }, b: { message: 'm2' } } }, {}, o, () => {}); assert.deepStrictEqual(o.j.errors, ['m1', 'm2']); ok('ValidationError -> 400 + message list');

  await new Promise((res) => setTimeout(res, 2300)); // let [NOTIFY] done print
  server.close(); console.log('\nAll tests passed');
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
