// Money is added up in cents, because 0.1 + 0.2 is not 0.3 in JavaScript
const toCents = (value) => Math.round(Number(value || 0) * 100);

export const formatBirr = (value) => `Br ${Number(value || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/**
 * What a change would do to a credit, shown to the person before saving.
 * @param {Object} credit - { items: [{ id, price, remaining_quantity, cost }], paid }
 * @param {Object} change - { payment, prices: { [itemId]: price }, returns: { [itemId]: quantity } }
 */
export function previewChange(credit, { payment = 0, prices = {}, returns = {} } = {}) {
  let total = 0;
  let remainingQuantity = 0;
  let belowCost = false;
  for (const item of credit.items) {
    const quantity = item.remaining_quantity - Number(returns[item.id] || 0);
    const price = toCents(prices[item.id] ?? item.price);
    total += quantity * price;
    remainingQuantity += quantity;
    if (item.id in prices && price * item.remaining_quantity < toCents(item.cost)) belowCost = true;
  }
  const paid = toCents(credit.paid) + toCents(payment);
  const moneyBack = Math.max(0, paid - total);
  return {
    total: total / 100,
    balance: Math.max(0, total - paid) / 100,
    moneyBack: moneyBack / 100,
    belowCost,
    result: remainingQuantity === 0 ? 'cancelled' : paid >= total ? 'closed' : 'open',
  };
}

/** Credits of the same customer together, the biggest debt first. */
export function groupByCustomer(credits) {
  const groups = new Map();
  for (const credit of credits) {
    const key = credit.customer_name.trim().toLowerCase();
    if (!groups.has(key)) groups.set(key, { key, name: credit.customer_name, contact: '', balance: 0, credits: [] });
    const group = groups.get(key);
    group.contact ||= credit.customer_contact || '';
    group.balance += toCents(credit.balance);
    group.credits.push(credit);
  }
  return [...groups.values()]
    .sort((a, b) => b.balance - a.balance)
    .map((group) => ({ ...group, balance: group.balance / 100 }));
}
