import { test } from 'node:test';
import assert from 'node:assert/strict';
import { filterAndSortDevices } from '../../src/utils/catalog.js';

const devices = [
  { id: 'A', name: 'iPhone 15', brand: 'Apple', ram: '8GB', storage: '128GB', price: 15000000 },
  { id: 'B', name: 'Galaxy S', brand: 'Samsung', ram: '8GB', storage: '256GB', price: 5000000 },
  { id: 'C', name: 'iPhone 16', brand: 'Apple', ram: '12GB', storage: '256GB', price: 22000000 },
  { id: 'D', name: 'iPhone bekas', isTradeIn: true, price: 2000000 },
];
const blank = { ram: '', storage: '', brand: '', minPrice: '', maxPrice: '' };

for (const [name, query, filters, order, expected] of [
  ['F04-01 empty query excludes trade-in', '', {}, '', ['C', 'B', 'A']],
  ['F04-02 partial mixed-case name', 'iPhOn', {}, '', ['C', 'A']],
  ['F04-03 unknown name', 'TidakAda', {}, '', []],
  ['F04-04 specific model', 'Phone 15', {}, '', ['A']],
  ['F05-01 both price limits inclusive', '', { minPrice: '5000000', maxPrice: '15000000' }, 'price-low', ['B', 'A']],
  ['F05-02 RAM and storage together', '', { ram: '8GB', storage: '256GB' }, '', ['B']],
  ['F05-03 search and brand conflict', 'Galaxy', { brand: 'Apple' }, '', []],
  ['F05-04 lower bound only', '', { minPrice: '15000000' }, 'price-high', ['C', 'A']],
  ['F05-05 upper bound only', '', { maxPrice: '5000000' }, '', ['B']],
  ['F05-06 zero is an active maximum', '', { maxPrice: '0' }, '', []],
]) {
  test(name, () => {
    // Arrange the same filter shape as MarketplacePage.
    const state = { ...blank, ...filters };
    const result = filterAndSortDevices(devices, query, state, order);
    assert.deepEqual(result.map(d => d.id), expected);
  });
}
