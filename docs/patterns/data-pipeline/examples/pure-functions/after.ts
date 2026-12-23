// ── After: pure transform, I/O pushed to the boundary ─────
// The transformation takes plain data and returns plain data.
// No hidden reads, no mutation of external state — every call
// with the same input gives the same output.

interface Order {
  id: string;
  total: number;
}

// I/O lives at the boundary, separate from the transformation
function readOrdersFromDb(): Order[] {
  return [
    { id: 'ORD-1', total: 120 },
    { id: 'ORD-2', total: 45 },
    { id: 'ORD-3', total: 210 },
  ];
}

// Pure — just the transformation. Deterministic, no side effects.
function filterHighValue(orders: Order[], threshold: number): Order[] {
  return orders.filter((o) => o.total > threshold);
}

// Pure — derives a total without mutating anything
function sumTotals(orders: Order[]): number {
  return orders.reduce((sum, o) => sum + o.total, 0);
}

const orders = readOrdersFromDb();
const highValue = filterHighValue(orders, 100);
const total = sumTotals(highValue);

console.log('High-value orders:', highValue);
console.log('Total (derived, not mutated):', total);

// Calling the same pure functions again with the same input
// yields the exact same result — no hidden state to worry about.
console.log('Re-run is identical:', filterHighValue(orders, 100).length === highValue.length);
