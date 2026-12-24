import assert from 'node:assert/strict';
import test from 'node:test';
import { splitTrackerItems } from './trackerItems.js';

const items = [
  { id: 1, name: '3/4', currentQuantity: 0 },
  { id: 2, name: 'CAT 6 UTP', currentQuantity: '305' },
  { id: 3, name: 'Socket', currentQuantity: 4 },
  { id: 4, name: 'Cat cable', currentQuantity: '0' },
];
const ids = (list) => list.map((item) => item.id);

test('items with quantity 0 are hidden and counted', () => {
  const result = splitTrackerItems(items);
  assert.deepEqual([ids(result.inStock), ids(result.empty), result.hiddenCount], [[2, 3], [], 2]);
});

test('hidden items can be shown', () => {
  const result = splitTrackerItems(items, { showHidden: true });
  assert.deepEqual([ids(result.inStock), ids(result.empty), result.hiddenCount], [[2, 3], [1, 4], 0]);
});

test('a search finds hidden items too', () => {
  const result = splitTrackerItems(items, { search: ' cat ' });
  assert.deepEqual([ids(result.inStock), ids(result.empty), result.hiddenCount], [[2], [4], 0]);
});

test('needs attention lists low stock and keeps empty items hidden', () => {
  const result = splitTrackerItems(items, { filter: 'attention' });
  assert.deepEqual([ids(result.inStock), ids(result.empty), result.hiddenCount], [[3], [], 2]);
});
