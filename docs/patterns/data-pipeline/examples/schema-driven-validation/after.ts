// ── After: schema-driven, declarative contract ───────────
// One schema is the single source of truth for both the type
// and the validation rules. safeParse turns validation into a
// data transformation: bad records are routed to "rejected"
// with structured detail instead of a loose string.

// Minimal stand-in for the "zod" import used in the write-up —
// same z.object/z.string/z.number/z.enum API, just inlined so
// the playground runs with zero dependencies.
type Check<T> = { parse: (v: unknown) => { ok: true; value: T } | { ok: false; issue: string } };

const z = {
  string: (): Check<string> => ({
    parse: (v) => (typeof v === 'string' && v.length > 0 ? { ok: true, value: v } : { ok: false, issue: 'expected non-empty string' }),
  }),
  positiveNumber: (): Check<number> => ({
    parse: (v) => (typeof v === 'number' && v > 0 ? { ok: true, value: v } : { ok: false, issue: 'total must be positive' }),
  }),
  enum: <T extends string>(values: readonly T[]): Check<T> => ({
    parse: (v) => (values.includes(v as T) ? { ok: true, value: v as T } : { ok: false, issue: `status must be one of ${values.join(', ')}` }),
  }),
};

interface Order {
  orderId: string;
  total: number;
  status: 'pending' | 'complete' | 'cancelled';
}

const OrderSchema = {
  orderId: z.string(),
  total: z.positiveNumber(),
  status: z.enum(['pending', 'complete', 'cancelled'] as const),
};

interface ValidationResult {
  valid: Order[];
  rejected: { record: unknown; reason: string }[];
}

function safeParse(record: Record<string, unknown>): { success: true; data: Order } | { success: false; reason: string } {
  const orderId = OrderSchema.orderId.parse(record.orderId);
  if (!orderId.ok) return { success: false, reason: orderId.issue };

  const total = OrderSchema.total.parse(record.total);
  if (!total.ok) return { success: false, reason: total.issue };

  const status = OrderSchema.status.parse(record.status);
  if (!status.ok) return { success: false, reason: status.issue };

  return { success: true, data: { orderId: orderId.value, total: total.value, status: status.value } };
}

function validateBatch(records: Record<string, unknown>[]): ValidationResult {
  const valid: Order[] = [];
  const rejected: ValidationResult['rejected'] = [];

  for (const record of records) {
    const result = safeParse(record);
    if (result.success) {
      valid.push(result.data);
    } else {
      rejected.push({ record, reason: result.reason });
    }
  }

  return { valid, rejected };
}

const records = [
  { orderId: 'ORD-1', total: 120, status: 'complete' },
  { orderId: 'ORD-2', total: -5, status: 'pending' },
  { orderId: 'ORD-3', total: 40, status: 'unknown' },
];

const { valid, rejected } = validateBatch(records);
console.log('Valid:', valid);
console.log('Rejected:', rejected);
