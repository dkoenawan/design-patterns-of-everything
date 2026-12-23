// ── Before: single-pass transform ─────────────────────────
// Raw events are cleaned and aggregated in one function. No
// intermediate state is kept — a bug in aggregation forces
// re-ingestion from the source, and nothing is auditable.

interface RawEvent {
  order_id?: unknown;
  customer_id?: unknown;
  total?: unknown;
  placed_at?: unknown;
}

function processEvents(raw: RawEvent[]): { date: string; orderCount: number; totalRevenue: number }[] {
  const seen = new Set<string>();
  const byDate = new Map<string, { date: string; orderCount: number; totalRevenue: number }>();

  for (const r of raw) {
    // Validation, dedup, typing, and aggregation all tangled together
    if (typeof r.order_id !== 'string' || typeof r.total !== 'number') continue;
    if (seen.has(r.order_id)) continue;
    seen.add(r.order_id);

    const date = String(r.placed_at).slice(0, 10);
    const bucket = byDate.get(date) ?? { date, orderCount: 0, totalRevenue: 0 };
    bucket.orderCount += 1;
    bucket.totalRevenue += r.total;
    byDate.set(date, bucket);
  }

  return [...byDate.values()];
  // Problem: if this throws halfway through, raw events are lost —
  // there's no Bronze snapshot to retry from.
}

const raw: RawEvent[] = [
  { order_id: 'ORD-1', customer_id: 'C-1', total: 42, placed_at: '2026-09-01T10:00:00Z' },
  { order_id: 'ORD-2', customer_id: 'C-2', total: 18, placed_at: '2026-09-01T14:00:00Z' },
  { order_id: 'ORD-1', customer_id: 'C-1', total: 42, placed_at: '2026-09-01T10:00:00Z' }, // dup
  { order_id: 'ORD-3', total: 'bad-data', placed_at: '2026-09-02T09:00:00Z' }, // malformed
];

console.log('Gold output:', processEvents(raw));
