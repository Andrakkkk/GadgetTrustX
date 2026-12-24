// Run against a production build, e.g. node scripts/check-home-performance.mjs http://127.0.0.1:3000/
import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';

const target = new URL(process.argv[2] || 'http://127.0.0.1:3000/');
const browser = await chromium.launch(process.env.BROWSER_CHANNEL
  ? { channel: process.env.BROWSER_CHANNEL } : {});
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const failures = [];
  const assets = new Map();
  page.on('pageerror', error => failures.push(error.message));
  page.on('response', res => {
    const { origin, pathname } = new URL(res.url());
    const type = res.request().resourceType();
    if (!['document', 'stylesheet', 'script', 'image', 'font'].includes(type)) return;
    if (origin !== target.origin || !res.ok()) failures.push([res.status(), origin, pathname]);
    assets.set(res.url(), { pathname, type, headers: res.headers() });
  });
  await page.goto(target.href, {waitUntil:'load'});
  await page.locator('h1').first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => [...document.images].filter(img => img.getBoundingClientRect().top < innerHeight)
    .every(img => img.complete && img.naturalWidth > 0), null, { timeout: 10000 });
  assert.equal(await page.locator('link[rel="icon"]').count(), 1);
  assert.deepEqual(failures, []);
  const initial = Array.from(assets);
  const counts = { text: 0, gzip: 0, immutable: 0, expires: 0, assets: initial.length };
  const issues = [];
  for (const [url, { pathname, headers, type }] of initial) {
    const encoding = headers['content-encoding'];
    if (['script', 'stylesheet', 'document'].includes(type)) {
      counts.text++;
      const res = await fetch(url, { headers: { 'Accept-Encoding': 'gzip, deflate, br' } });
      const body = await res.arrayBuffer(); // Fetch also verifies that the stream decodes.
      assert.ok(res.ok && body.byteLength, pathname);
      if (res.headers.get('content-encoding') === 'gzip') counts.gzip++;
      else if (body.byteLength >= 1024) issues.push('No gzip: ' + pathname);
      const plain = await fetch(url, { headers: { 'Accept-Encoding': 'identity' } });
      if (type !== 'document') assert.deepEqual(new Uint8Array(body), new Uint8Array(await plain.arrayBuffer()), pathname);
      else await plain.body.cancel();
    }
    const localImage = pathname === '/_next/image' &&
      new URL(url).searchParams.get('url')?.startsWith('/_next/static/media/');
    if (pathname.startsWith('/_next/static/') || localImage) {
      if (headers['cache-control']?.includes('immutable')) counts.immutable++;
      else issues.push('Missing immutable cache: ' + pathname);
      if (Date.parse(headers.expires) > Date.now() + 30 * 86400000) counts.expires++;
      else issues.push('Missing or short expiration: ' + pathname);
    }
    console.log(type, pathname, encoding || '-', headers['cache-control'], headers.expires || '-');
  }
  console.log(counts);
  assert.ok(counts.text > 1 && counts.immutable > 0);
  assert.deepEqual(issues, []);
} finally {
  await browser.close();
}
