import test from 'node:test';
import assert from 'node:assert/strict';
import { groupByCustomer, previewChange } from './creditMath.js';

const credit = {
  paid: 150,
  items: [
    { id: 1, price: 100, remaining_quantity: 2, cost: 120 },
    { id: 2, price: 0.1, remaining_quantity: 3, cost: 0 },
  ],
};

test('shows what is owed after a payment', () => {
  assert.deepEqual(previewChange(credit), { total: 200.3, balance: 50.3, moneyBack: 0, belowCost: false, result: 'open' });
  assert.equal(previewChange(credit, { payment: 50.3 }).result, 'closed');
});

test('shows money to give back and prices below cost', () => {
  const lower = previewChange(credit, { prices: { 1: 50 } });
  assert.equal(lower.moneyBack, 49.7);
  assert.equal(lower.belowCost, true);
  assert.equal(lower.result, 'closed');
  assert.deepEqual(
    previewChange(credit, { returns: { 1: 2, 2: 3 } }),
    { total: 0, balance: 0, moneyBack: 150, belowCost: false, result: 'cancelled' }
  );
});

test('groups the credits of one customer', () => {
  const groups = groupByCustomer([
    { customer_name: 'Sara', balance: 10 },
    { customer_name: 'Abebe', balance: 100.1 },
    { customer_name: ' abebe ', customer_contact: '0911', balance: 0.2 },
  ]);
  assert.deepEqual(groups.map((g) => [g.name, g.contact, g.balance, g.credits.length]), [['Abebe', '0911', 100.3, 2], ['Sara', '', 10, 1]]);
});
