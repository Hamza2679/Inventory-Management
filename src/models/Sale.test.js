import test from 'node:test';
import assert from 'node:assert/strict';
import { Sale } from './Sale.js';

const row = { id: 1, quantity: 5, unit_price: 100, total_price: 500, cost_price: '300.00', sale_date: '2026-12-10T09:00:00.000Z' };

test('reads a part refund from the server fields', () => {
  const sale = Sale.fromJson({ ...row, refunded_quantity: 2, refund_reason: 'damaged', refunded_at: '2026-12-11T09:00:00.000Z', refunded_by_name: 'Owner' });
  assert.equal(sale.isRefunded, true);
  assert.equal(sale.isFullyRefunded, false);
  assert.equal(sale.remainingQuantity, 3);
  assert.equal(sale.costPrice, 300);
  assert.equal(sale.refundedBy, 'Owner');
  assert.ok(sale.refundDate instanceof Date);
});

test('knows full refunds, and sales without refund or cost', () => {
  assert.equal(Sale.fromJson({ ...row, refunded_quantity: 5 }).isFullyRefunded, true);
  const plain = Sale.fromJson({ ...row, cost_price: null, refunded_quantity: 0 });
  assert.equal(plain.isRefunded, false);
  assert.equal(plain.isFullyRefunded, false);
  assert.equal(plain.costPrice, null);
});
