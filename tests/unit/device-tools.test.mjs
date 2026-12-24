import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setup, request } from './route-helper.mjs';

const estimate = { estimatedPrice: 8000000, reasoning: 'Data uji', confidence: 91 };
const service = { async price() { return estimate; } };
setup({ 'lib/gemini-ai': { estimateDevicePrice: data => service.price(data) } });
const { POST: scan } = await import('../../src/app/api/imei-check/route.js');
const { POST: price } = await import('../../src/app/api/price-checker/route.js');

for (const [id, imei, status] of [
  ['01', '35567016000001', 400],
  ['02', '35567016000001X', 400],
  ['03', '355670160000014', 200],
]) {
  test('F08-' + id + ' invalid IMEI ' + imei, async t => {
    const api = t.mock.method(globalThis, 'fetch', async () => Response.json({}));
    const res = await scan(request({ imei }));
    const result = await res.json();
    assert.equal(res.status, status);
    assert.equal(result.status, 'INVALID');
    assert.match(result.message, id === '03' ? /Luhn/ : /15 digit/);
    assert.equal(api.mock.callCount(), 0);
  });
}

test('F08-04 unavailable lookup uses the local TAC table', async t => {
  const api = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 503 }));
  const res = await scan(request({ imei: '355670160000015' }));
  const result = await res.json();
  assert.equal(res.status, 200);
  assert.equal(result.status, 'VERIFIED');
  assert.equal(result.matchType, 'exact');
  assert.equal(result.device.model, 'iPhone 15');
  assert.equal(api.mock.callCount(), 1);
});

test('F08-05 a valid lookup uses the supplied model', async t => {
  const data = { result: { brand: 'Demo', model: 'Model Uji', year: 2023 } };
  const api = t.mock.method(globalThis, 'fetch', async () => Response.json(data));
  const res = await scan(request({ imei: '999999990000016' }));
  const result = await res.json();
  assert.equal(result.status, 'VERIFIED');
  assert.equal(result.matchType, 'api_live');
  assert.equal(result.device.model, 'Model Uji');
  assert.equal(api.mock.callCount(), 1);
});

const spec = { brand: 'Apple', storage: '256GB', ram: '8GB', condition: 'Good' };
for (const [id, device, pattern] of [
  ['01', '  ', /wajib diisi/],
  ['02', ' A ', /minimal 2/],
  ['03', 'A'.repeat(81), /maksimal 80/],
]) {
  test('F09-' + id + ' invalid model does not call estimation', async t => {
    const spy = t.mock.method(service, 'price');
    const res = await price(request({ ...spec, device }));
    assert.equal(res.status, 400);
    assert.match((await res.json()).error, pattern);
    assert.equal(spy.mock.callCount(), 0);
  });
}

for (const [id, model] of [['04', ' X1 '], ['05', 'A'.repeat(80)], ['06', 'iPhone 15 Pro']]) {
  test('F09-' + id + ' trimmed model length ' + model.trim().length, async t => {
    const spy = t.mock.method(service, 'price');
    const res = await price(request({ ...spec, model }));
    const result = await res.json();
    assert.equal(res.status, 200);
    assert.equal(result.price, estimate.estimatedPrice);
    assert.equal(result.reasoning, estimate.reasoning);
    assert.equal(spy.mock.callCount(), 1);
    assert.equal(spy.mock.calls[0].arguments[0].device, model.trim());
  });
}
