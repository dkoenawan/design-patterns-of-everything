// ── Before: one model for commands and queries ────────────────
// OrderService stores orders and serves the dashboard from the
// same objects. Every list read recomputes totals from line items,
// and the objects it hands out are the write model itself.

interface Order {
  id: string;
  status: 'pending' | 'confirmed';
  items: Array<{ name: string; qty: number; price: number }>;
}

class OrderService {
  private orders = new Map<string, Order>();
  private nextId = 1;
  lineItemsRead = 0;

  placeOrder(items: Order['items']): Order {
    const order: Order = { id: `ORD-${this.nextId++}`, status: 'pending', items };
    this.orders.set(order.id, order);
    return order; // the caller now holds the live write model
  }

  confirmOrder(id: string): void {
    const order = this.orders.get(id)!;
    if (order.status !== 'pending') {
      throw new Error(`cannot confirm ${id}: status is ${order.status}`);
    }
    order.status = 'confirmed';
  }

  // The query reuses the write model and computes on every read.
  listOrders() {
    return [...this.orders.values()].map(order => {
      this.lineItemsRead += order.items.length;
      const total = order.items.reduce((sum, i) => sum + i.qty * i.price, 0);
      return { order, total };
    });
  }
}

const svc = new OrderService();
svc.placeOrder([{ name: 'Laptop', qty: 1, price: 900 }, { name: 'Mouse', qty: 2, price: 25 }]);
svc.placeOrder([{ name: 'Keyboard', qty: 1, price: 80 }]);

console.log('── dashboard renders the order list');
for (const { order, total } of svc.listOrders()) {
  // A display tweak on the shared object writes into the write model.
  order.status = order.status.toUpperCase() as Order['status'];
  console.log(`  ${order.id}  ${order.status}  $${total}`);
}
svc.listOrders(); // a second render, same work again
console.log(`  two list reads summed ${svc.lineItemsRead} line items`);

console.log('\n── confirm ORD-1');
try {
  svc.confirmOrder('ORD-1');
  console.log('  confirmed');
} catch (e) {
  console.log(`  ${(e as Error).message}`);
}

console.log('\na read path changed the write model, and the command now fails');
