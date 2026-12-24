import { registerHooks } from 'node:module';
import { mock, after } from 'node:test';

const src = new URL('../../src/', import.meta.url);
export const origin = 'https://shop.example.test';

export function request(body) {
  return new Request(origin, {
    method: 'POST', headers: { origin, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

// Resolve Next aliases for the isolated Node test process.
export function setup(stubs = {}) {
  const hooks = registerHooks({
    resolve(id, context, next) {
      if (id === 'next/server') return next('next/server.js', context);
      if (id.startsWith('@/')) return next(new URL(id.slice(2) + '.js', src).href, context);
      return next(id, context);
    },
  });
  after(() => { mock.reset(); hooks.deregister(); });
  for (const [path, exports] of Object.entries(stubs)) {
    mock.module(new URL(path + '.js', src), { exports });
  }
}
