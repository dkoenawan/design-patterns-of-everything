// ── Before: imperative, scattered checks ──────────────────
// Each field is validated by hand. Checks are easy to forget,
// hard to audit as a whole, and the failure reason is a loose
// string with no structure — nothing enforces that every field
// actually got checked.

interface RawRecord {
  orderId?: string;
  total?: number;
  status?: string;
}

function validateOrder(record: RawRecord): { valid: boolean; error?: string } {
  if (!record.orderId) {
    return { valid: false, error: 'missing orderId' };
  }
  if (record.total === undefined || record.total <= 0) {
    return { valid: false, error: 'total must be positive' };
  }
  if (!['pending', 'complete', 'cancelled'].includes(record.status ?? '')) {
    return { valid: false, error: 'invalid status' };
  }
  // Nothing stops a new field being added upstream without a
  // matching check being added here — silent coverage gaps.
  return { valid: true };
}

const records: RawRecord[] = [
  { orderId: 'ORD-1', total: 120, status: 'complete' },
  { orderId: 'ORD-2', total: -5, status: 'pending' },
  { orderId: 'ORD-3', total: 40, status: 'unknown' },
];

for (const r of records) {
  console.log(r.orderId, '->', validateOrder(r));
}
