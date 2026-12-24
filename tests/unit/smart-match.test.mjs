import assert from 'node:assert/strict';
import { test, mock } from 'node:test';
import { setup } from './route-helper.mjs';

// Avoid touching the persistent AI cache. This file runs in its own process.
setup({ 'lib/ai-cache': { getAICache: () => null, setAICache: () => {} } });
for (let n = 1; n <= 7; n++) {
  delete process.env['GEMINI_API_KEY' + (n === 1 ? '' : '_' + n)];
}
process.env.GEMINI_API_KEY = 'test-fixture';
let scores = [];
const api = mock.method(globalThis, 'fetch', async () => Response.json({
  candidates: [{ content: { parts: [{ text: JSON.stringify(scores) }] } }],
}));
const { evaluateSmartMatch } = await import('../../src/lib/gemini-ai.js');

const prefs = { budget: 15000000, primaryUse: 'Hardcore Gaming', brandPreference: 'Any' };
const a = { id: 'A', name: 'Alpha', brand: 'Demo', ram: '8GB', price: 15000000 };
const b = { id: 'B', name: 'Beta', brand: 'Other', ram: '8GB', price: 22000000 };

test('F10-01 empty catalog skips evaluation', async () => {
  const before = api.mock.callCount();
  const matches = await evaluateSmartMatch({ preferences: prefs, devices: [] });
  assert.deepEqual(matches, []);
  assert.equal(api.mock.callCount(), before);
});

test('F10-02 rank by score and join by id', async () => {
  scores = [{ id: 'A', matchScore: 78 }, { id: 'B', matchScore: 90 }];
  const devices = [a, { ...b, price: 13000000 }];
  const matches = await evaluateSmartMatch({ preferences: prefs, devices });
  assert.deepEqual(matches.map(d => [d.id, d.matchScore]), [['B', 90], ['A', 78]]);
  assert.equal(matches[0].isFallback, false);
});

test('F10-03 fallback compares 15 million and 22 million', async t => {
  scores = [];
  const matches = await evaluateSmartMatch({ preferences: prefs, devices: [b, a] });
  assert.equal(matches[0].id, 'A');
  assert.equal(matches[0].matchScore, 85);
  assert.ok(matches.every(d => d.isFallback));
  t.diagnostic('Over budget returned: ' + matches.filter(d => d.price > prefs.budget).length);
});

test('F10-04 equal prices favor the preferred brand', async () => {
  scores = [];
  const preferences = { ...prefs, brandPreference: 'demo' };
  const matches = await evaluateSmartMatch({ preferences, devices: [{ ...b, price: a.price }, a] });
  assert.deepEqual(matches.map(d => d.matchScore), [95, 60]);
  assert.equal(matches[0].brand, 'Demo');
});

test('F10-05 fallback rewards gaming hardware and caps score', async () => {
  scores = [];
  const device = { ...a, ram: '12GB', chipset: 'Snapdragon 8', price: 12000000 };
  const matches = await evaluateSmartMatch({ preferences: prefs, devices: [device] });
  assert.equal(matches[0].matchScore, 99);
  assert.equal(matches[0].isFallback, true);
});
