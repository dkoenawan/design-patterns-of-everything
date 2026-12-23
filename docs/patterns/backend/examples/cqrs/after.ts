// ── After: CQRS with an outbox and an idempotent projection ──
// Commands change the write model and record events in the same
// step. A projector turns those events into read-only summaries
// with the total already computed. Queries only read summaries.

type Item = { name: string; qty: number; price: number };
type OrderEvent =
  | { type: 'OrderPlaced'; orderId: string; version: number; items: Item[] }
  | { type: 'OrderConfirmed'; orderId: string; version: number };
type CommandResult = { id: string; version: number };

// ─── Write side ────────────────────────────────────────────
class OrderWriteModel {
  private orders = new Map<string, { status: string; version: number }>();
  readonly outbox: OrderEvent[] = [];
  private nextId = 1;

  placeOrder(items: Item[]): CommandResult {
    const id = `ORD-${this.nextId++}`;
    // Aggregate and event are stored together: one transaction.
    this.orders.set(id, { status: 'pending', version: 1 });
    this.outbox.push({ type: 'OrderPlaced', orderId: id, version: 1, items });
    return { id, version: 1 }; // an acknowledgement, not a read DTO
  }

  confirmOrder(id: string): CommandResult {
    const order = this.orders.get(id)!;
    if (order.status !== 'pending') throw new Error(`cannot confirm ${id}`);
    order.status = 'confirmed';
    order.version += 1;
    this.outbox.push({ type: 'OrderConfirmed', orderId: id, version: order.version });
    return { id, version: order.version };
  }
}

// ─── Read side ─────────────────────────────────────────────
interface OrderSummary {
  readonly id: string;
  readonly status: string;
  readonly total: number;
  readonly itemCount: number;
  readonly version: number;
}

class OrderSummaryProjection {
  private summaries = new Map<string, OrderSummary>();

  apply(event: OrderEvent): void {
    const current = this.summaries.get(event.orderId);
    // Idempotent: a redelivered or older event changes nothing.
    if (current && current.version >= event.version) return;
    const next: OrderSummary =
      event.type === 'OrderPlaced'
        ? {
            id: event.orderId,
            status: 'pending',
            total: event.items.reduce((sum, i) => sum + i.qty * i.price, 0),
            itemCount: event.items.length,
            version: event.version,
          }
        : { ...current!, status: 'confirmed', version: event.version };
    this.summaries.set(event.orderId, Object.freeze(next));
  }

  get(id: string): OrderSummary | undefined {
    return this.summaries.get(id);
  }

  list(): readonly OrderSummary[] {
    return [...this.summaries.values()];
  }
}

// The relay delivers outbox events at least once, from a position.
function relay(write: OrderWriteModel, read: OrderSummaryProjection, from = 0): number {
  write.outbox.slice(from).forEach(e => read.apply(e));
  return write.outbox.length;
}

const write = new OrderWriteModel();
const read = new OrderSummaryProjection();

write.placeOrder([{ name: 'Laptop', qty: 1, price: 900 }, { name: 'Mouse', qty: 2, price: 25 }]);
write.placeOrder([{ name: 'Keyboard', qty: 1, price: 80 }]);
let position = relay(write, read);

console.log('── dashboard renders the order list');
for (const s of read.list()) {
  // Formatting builds new strings; the summaries are frozen.
  console.log(`  ${s.id}  ${s.status.toUpperCase()}  $${s.total}`);
}

console.log('\n── confirm ORD-1');
const ack = write.confirmOrder('ORD-1');
console.log(`  command acknowledged: ${ack.id} v${ack.version}`);
console.log(`  read model before relay: ${read.get('ORD-1')!.status} v${read.get('ORD-1')!.version}`);
position = relay(write, read, position);
console.log(`  read model after relay:  ${read.get('ORD-1')!.status} v${read.get('ORD-1')!.version}`);

console.log('\n── relay restarts from 0 and redelivers every event');
relay(write, read);
for (const s of read.list()) console.log(`  ${s.id}  ${s.status}  v${s.version}  $${s.total}`);

console.log('\nreads never touch the write model, and redelivery changed nothing');
