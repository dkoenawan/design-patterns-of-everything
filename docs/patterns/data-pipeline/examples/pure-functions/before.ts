// ── Before: impure transform ───────────────────────────────
// Reads from a "database," mutates a shared running total, and
// filters — all tangled in one function. Untestable without a
// fake DB, and calling it twice gives different results.

interface Order {
  id: string;
  total: number;
}

// Simulates an external data source
function readOrdersFromDb(): Order[] {
  return [
    { id: 'ORD-1', total: 120 },
    { id: 'ORD-2', total: 45 },
    { id: 'ORD-3', total: 210 },
  ];
}

let runningTotal = 0; // shared mutable state — a hidden dependency

function processHighValueOrders(threshold: number): Order[] {
  const orders = readOrdersFromDb(); // hidden I/O dependency
  const result: Order[] = [];
  for (const o of orders) {
    if (o.total > threshold) {
      runningTotal += o.total; // mutates external state as a side effect
      result.push(o);
    }
  }
  return result;
  // Problem: calling this twice doubles runningTotal. Unit-testing
  // requires mocking readOrdersFromDb. The result depends on when
  // and how many times this function has run before.
}

console.log('High-value orders:', processHighValueOrders(100));
console.log('Running total (hidden side effect):', runningTotal);
