// ── Before: conditional branching ─────────────────────────
// OrderService owns every shipping rule. Adding a new shipping
// method means editing this method and risking the existing branches.

interface Order {
  subtotal: number;
  weight: number;
}

class OrderService {
  getTotal(order: Order, shippingMethod: string): number {
    let shippingCost: number;

    if (shippingMethod === 'standard') {
      shippingCost = order.weight * 2.5;
    } else if (shippingMethod === 'express') {
      shippingCost = order.weight * 5.0 + 10;
    } else if (shippingMethod === 'overnight') {
      shippingCost = order.weight * 8.0 + 25;
    } else if (shippingMethod === 'economy') {
      shippingCost = order.weight * 1.5;
    } else {
      throw new Error(`Unknown shipping method: ${shippingMethod}`);
    }

    return order.subtotal + shippingCost;
  }
}

const svc = new OrderService();
const order: Order = { subtotal: 100, weight: 4 };

for (const method of ['standard', 'express', 'overnight', 'economy']) {
  console.log(`${method}: $${svc.getTotal(order, method).toFixed(2)}`);
}
