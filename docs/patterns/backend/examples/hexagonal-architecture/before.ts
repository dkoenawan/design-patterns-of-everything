// ── Before: core coupled to infrastructure ──────────────────
// PlaceOrderUseCase constructs and calls Postgres directly.
// Testing the use case means standing up a real database.

class PostgresOrderRepository {
  private rows: Record<string, any> = {};

  save(order: { id: string; items: string[] }): void {
    console.log(`[Postgres] INSERT INTO orders VALUES ('${order.id}')`);
    this.rows[order.id] = order;
  }

  findById(id: string) {
    console.log(`[Postgres] SELECT * FROM orders WHERE id = '${id}'`);
    return this.rows[id] ?? null;
  }
}

class PlaceOrderUseCase {
  private orders = new PostgresOrderRepository(); // concrete — not swappable

  execute(id: string, items: string[]): void {
    this.orders.save({ id, items });
  }

  lookup(id: string) {
    return this.orders.findById(id);
  }
}

const useCase = new PlaceOrderUseCase();
useCase.execute("ORD-001", ["Widget"]);
console.log(useCase.lookup("ORD-001"));
