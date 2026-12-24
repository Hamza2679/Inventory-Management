import test from 'node:test';
import assert from 'node:assert/strict';
import { businessDay, ethiopianBusinessDay, ethiopianDayLabel } from './businessDate.js';

test('the shop day changes at midnight in Ethiopia', () => {
  const beforeMidnight = Date.parse('2026-12-09T20:59:00Z');
  const afterMidnight = Date.parse('2026-12-09T21:01:00Z');
  assert.equal(businessDay(0, beforeMidnight), '2026-12-09');
  assert.equal(businessDay(0, afterMidnight), '2026-12-10');
  assert.equal(ethiopianBusinessDay(0, afterMidnight), '2019-04-01');
  assert.equal(ethiopianBusinessDay(1, afterMidnight), '2019-03-30');
});

test('labels an Ethiopian day', () => {
  assert.equal(ethiopianDayLabel('2019-04-15'), '15 Tahsas 2019');
  assert.equal(ethiopianDayLabel(''), '');
});
