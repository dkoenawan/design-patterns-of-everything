// ── After: Medallion layers (Bronze → Silver → Gold) ──────────
// Each stage is pure and isolated. Bronze preserves raw input;
// Silver enforces quality; Gold aggregates for consumers. A
// failure in Gold never touches Bronze — rerun from Silver.

interface BronzeOrderEvent {
  raw: Record<string, unknown>;
  ingestedAt: Date;
}

function ingestToBronze(events: Record<string, unknown>[]): BronzeOrderEvent[] {
  // Preserve exactly as received — no validation, no shape assumptions
  return events.map((raw) => ({ raw, ingestedAt: new Date() }));
}

interface SilverOrder {
  orderId: string;
  total: number;
  placedAt: string;
}

function promoteToSilver(bronze: BronzeOrderEvent[]): SilverOrder[] {
  const seen = new Set<string>();
  return bronze
    .filter((b) => typeof b.raw.order_id === 'string' && typeof b.raw.total === 'number')
    .filter((b) => {
      const id = b.raw.order_id as string;
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    })
    .map((b) => ({
      orderId: b.raw.order_id as string,
      total: b.raw.total as number,
      placedAt: String(b.raw.placed_at).slice(0, 10),
    }));
}

interface GoldDailyRevenue {
  date: string;
  orderCount: number;
  totalRevenue: number;
}

function aggregateToGold(silver: SilverOrder[]): GoldDailyRevenue[] {
  const byDate = new Map<string, GoldDailyRevenue>();
  for (const order of silver) {
    const bucket = byDate.get(order.placedAt) ?? { date: order.placedAt, orderCount: 0, totalRevenue: 0 };
    bucket.orderCount += 1;
    bucket.totalRevenue += order.total;
    byDate.set(order.placedAt, bucket);
  }
  return [...byDate.values()];
}

const raw = [
  { order_id: 'ORD-1', customer_id: 'C-1', total: 42, placed_at: '2026-09-01T10:00:00Z' },
  { order_id: 'ORD-2', customer_id: 'C-2', total: 18, placed_at: '2026-09-01T14:00:00Z' },
  { order_id: 'ORD-1', customer_id: 'C-1', total: 42, placed_at: '2026-09-01T10:00:00Z' }, // dup — dropped in Silver
  { order_id: 'ORD-3', total: 'bad-data', placed_at: '2026-09-02T09:00:00Z' }, // malformed — dropped in Silver
];

const bronze = ingestToBronze(raw);
console.log('Bronze (raw, preserved):', bronze.length, 'records');

const silver = promoteToSilver(bronze);
console.log('Silver (cleansed, deduped):', silver);

const gold = aggregateToGold(silver);
console.log('Gold (business aggregate):', gold);
