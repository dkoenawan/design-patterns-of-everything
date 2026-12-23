// ── Before: tightly coupled ─────────────────────────────────
// OrderService hard-codes its database dependency.
// Swapping implementations or writing isolated tests requires
// modifying production code.

class PostgresDatabase {
  query(sql: string): string {
    return `[Postgres] ${sql}`;
  }
}

class OrderService {
  private db = new PostgresDatabase(); // concrete — not swappable

  getOrder(id: string): string {
    return this.db.query(`SELECT * FROM orders WHERE id = '${id}'`);
  }
}

const svc = new OrderService();
console.log(svc.getOrder("ORD-001"));
