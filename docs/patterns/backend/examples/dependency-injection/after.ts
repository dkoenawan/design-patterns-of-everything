// ── After: Dependency Injection ─────────────────────────────
// OrderService depends on an interface (Database), not a class.
// The concrete implementation is injected by the caller.

interface Database {
  query(sql: string): string;
}

// Production implementation
class PostgresDatabase implements Database {
  query(sql: string): string {
    return `[Postgres] ${sql}`;
  }
}

// Test / stub implementation — no real DB needed
class InMemoryDatabase implements Database {
  private store: Record<string, string> = {
    "ORD-001": "Widget × 2",
    "ORD-002": "Gadget × 1",
  };

  query(sql: string): string {
    const match = sql.match(/'([^']+)'/);
    const id = match?.[1] ?? "";
    return `[InMemory] ${this.store[id] ?? "not found"}`;
  }
}

class OrderService {
  constructor(private db: Database) {} // depends on abstraction

  getOrder(id: string): string {
    return this.db.query(`SELECT * FROM orders WHERE id = '${id}'`);
  }
}

// Wired with production DB:
const prodSvc = new OrderService(new PostgresDatabase());
console.log(prodSvc.getOrder("ORD-001"));

// Wired with in-memory stub — no infrastructure required:
const testSvc = new OrderService(new InMemoryDatabase());
console.log(testSvc.getOrder("ORD-001"));
console.log(testSvc.getOrder("ORD-002"));
