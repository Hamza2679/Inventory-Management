import test from 'node:test';
import assert from 'node:assert/strict';
import { getReturnPath } from './returnPath.js';

test('returns to the page the person was on', () => {
  assert.equal(getReturnPath({ search: '', state: { from: '/categories?category=5' } }), '/categories?category=5');
  assert.equal(getReturnPath({ search: '?from=%2Fstock', state: null }), '/stock');
});

test('never leaves the site or loops on login', () => {
  for (const from of ['https://evil.example', '//evil.example', '/\\evil.example', '/login', '']) {
    assert.equal(getReturnPath({ search: `?from=${encodeURIComponent(from)}`, state: null }), '/dashboard');
  }
});
