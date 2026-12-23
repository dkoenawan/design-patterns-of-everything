// ── After: Strategy Pattern ───────────────────────────────
// Each shipping method implements a shared interface. OrderService
// delegates to whichever strategy is injected and never branches
// on method name. New strategies plug in without touching this class.

interface Order {
  subtotal: number;
  weight: number;
}

interface ShippingStrategy {
  name: string;
  calculateCost(order: Order): number;
}

class StandardShipping implements ShippingStrategy {
  name = 'standard';
  calculateCost(order: Order) { return order.weight * 2.5; }
}

class ExpressShipping implements ShippingStrategy {
  name = 'express';
  calculateCost(order: Order) { return order.weight * 5.0 + 10; }
}

class OvernightShipping implements ShippingStrategy {
  name = 'overnight';
  calculateCost(order: Order) { return order.weight * 8.0 + 25; }
}

class EconomyShipping implements ShippingStrategy {
  name = 'economy';
  calculateCost(order: Order) { return order.weight * 1.5; }
}

class OrderService {
  constructor(private shipping: ShippingStrategy) {}

  getTotal(order: Order): number {
    return order.subtotal + this.shipping.calculateCost(order);
  }
}

const order: Order = { subtotal: 100, weight: 4 };
const strategies: ShippingStrategy[] = [
  new StandardShipping(),
  new ExpressShipping(),
  new OvernightShipping(),
  new EconomyShipping(),
];

// Swap strategies at runtime — OrderService is never modified
for (const strategy of strategies) {
  const svc = new OrderService(strategy);
  console.log(`${strategy.name}: $${svc.getTotal(order).toFixed(2)}`);
}
