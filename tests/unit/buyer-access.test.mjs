import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setup, request, origin } from './route-helper.mjs';
import { validateEmail } from '../../src/utils/validation.js';

const profile = { id: 'b1', role: 'buyer' };
const auth = {
  async signInWithPassword() {
    return { data: { user: { id: 'b1' }, session: { token_type: 'bearer' } } };
  },
  async resetPasswordForEmail() { return { error: null }; },
};
const db = {
  select() { return this; }, eq() { return this; },
  async single() { return { data: profile }; },
};
const captcha = { async verify() { return { success: true }; } };
setup({
  'lib/verifyTurnstile': {
    getRequestIp: () => '192.0.2.1', verifyTurnstileToken: () => captcha.verify(),
  },
  'lib/supabase/admin': { createAdminClient: () => ({ from: () => db }) },
  'lib/supabase/public': { createPublicClient: () => ({ auth }) },
});
const { POST: login } = await import('../../src/app/api/auth/login/route.js');
const { POST: reset } = await import('../../src/app/api/auth/reset-password/route.js');
const buyer = { email: ' Buyer@Example.test ', password: 'Buyer123', role: 'buyer' };

test('F01-01 login normalizes email and returns the buyer profile', async t => {
  const spy = t.mock.method(auth, 'signInWithPassword');
  const res = await login(request(buyer));
  assert.equal(res.status, 200);
  assert.deepEqual((await res.json()).profile, profile);
  assert.deepEqual(spy.mock.calls.map(c => c.arguments[0]),
    [{ email: 'buyer@example.test', password: buyer.password }]);
});

for (const [id, patch, message] of [
  ['02', { email: ' ' }, 'Email dan password wajib diisi.'],
  ['03', { password: 'abc12' }, 'Password minimal 6 karakter.'],
]) {
  test('F01-' + id + ' ' + message, async t => {
    const spy = t.mock.method(captcha, 'verify');
    const res = await login(request({ ...buyer, ...patch }));
    assert.equal(res.status, 400);
    assert.equal((await res.json()).error, message);
    assert.equal(spy.mock.callCount(), 0);
  });
}

test('F01-04 invalid CAPTCHA prevents login', async t => {
  t.mock.method(captcha, 'verify', async () => ({ success: false, error: 'CAPTCHA' }));
  const spy = t.mock.method(auth, 'signInWithPassword');
  const res = await login(request(buyer));
  assert.equal(res.status, 400);
  assert.equal((await res.json()).error, 'CAPTCHA');
  assert.equal(spy.mock.callCount(), 0);
});

test('F01-05 rejected credentials return 401', async t => {
  t.mock.method(auth, 'signInWithPassword', async () => ({ error: { message: 'Ditolak' } }));
  const res = await login(request({ ...buyer, password: 'Wrong123' }));
  assert.equal(res.status, 401);
  assert.deepEqual(await res.json(), { error: 'Ditolak' });
});

test('F01-06 account without a profile returns 404', async t => {
  t.mock.method(db, 'single', async () => ({ data: null }));
  const res = await login(request(buyer));
  assert.equal(res.status, 404);
  assert.equal((await res.json()).error, 'Profil akun tidak ditemukan.');
});


test('F01-07 six characters reach the login service at the API layer', async t => {
  const signIn = t.mock.method(auth, 'signInWithPassword');
  const res = await login(request({ ...buyer, password: 'Abc123' }));
  assert.equal(res.status, 200);
  assert.deepEqual(signIn.mock.calls.map(c => c.arguments[0].password), ['Abc123']);
});

test('F03-01 reset normalizes address and uses the reset URL', async t => {
  const spy = t.mock.method(auth, 'resetPasswordForEmail');
  const res = await reset(request({ email: buyer.email }));
  assert.equal(res.status, 200);
  assert.equal((await res.json()).success, true);
  assert.deepEqual(spy.mock.calls.map(c => c.arguments),
    [['buyer@example.test', { redirectTo: origin + '/reset-password' }]]);
});

test('F03-02 blank email blocks reset before CAPTCHA', async t => {
  const spy = t.mock.method(captcha, 'verify');
  const res = await reset(request({ email: '   ' }));
  assert.equal(res.status, 400);
  assert.equal((await res.json()).error, 'Alamat email wajib diisi.');
  assert.equal(spy.mock.callCount(), 0);
});

test('F03-03 invalid CAPTCHA blocks the email request', async t => {
  t.mock.method(captcha, 'verify', async () => ({ success: false, error: 'CAPTCHA' }));
  const spy = t.mock.method(auth, 'resetPasswordForEmail');
  const res = await reset(request({ email: buyer.email }));
  assert.equal(res.status, 400);
  assert.equal(spy.mock.callCount(), 0);
});

test('F03-04 service error does not reveal whether the account exists', async t => {
  t.mock.method(auth, 'resetPasswordForEmail', async () => ({ error: { message: 'absent' } }));
  const log = t.mock.method(console, 'warn', () => {});
  const res = await reset(request({ email: 'absent@example.test' }));
  assert.equal(res.status, 200);
  assert.match((await res.json()).message, /^Jika email absent@example\.test terdaftar,/);
  assert.equal(log.mock.callCount(), 1);
});

test('F03-05 email validator rejects an incomplete address', () => {
  const address = 'buyer@';
  const result = validateEmail(address);
  assert.equal(result.isValid, false);
  assert.match(result.error, /Format email tidak valid/);
});
