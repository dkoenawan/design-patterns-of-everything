// ── After: watermark-aware classification ────────────────
// Event time, not arrival order, decides whether a record is
// on time or late. Late records are routed to a side-output
// instead of silently polluting whatever window is open.

interface DomainEvent {
  eventTime: number; // epoch millis, assigned by the producer
  payload: unknown;
}

const LATE_TOLERANCE_MS = 1_000;

class WatermarkGate {
  private maxEventTime = 0;

  classify(event: DomainEvent): 'onTime' | 'late' {
    this.maxEventTime = Math.max(this.maxEventTime, event.eventTime);
    const watermark = this.maxEventTime - LATE_TOLERANCE_MS;
    return event.eventTime < watermark ? 'late' : 'onTime';
  }
}

function partitionByWatermark(events: DomainEvent[]) {
  const gate = new WatermarkGate();
  const onTime: DomainEvent[] = [];
  const late: DomainEvent[] = [];

  for (const event of events) {
    (gate.classify(event) === 'onTime' ? onTime : late).push(event);
  }

  return { onTime, late };
}

const events: DomainEvent[] = [
  { eventTime: 1000, payload: 'a' },
  { eventTime: 2000, payload: 'b' },
  { eventTime: 3000, payload: 'c' },
  { eventTime: 4000, payload: 'd' },
  { eventTime: 1500, payload: 'late-a' }, // arrived after 'd' but happened before 'b'
];

const { onTime, late } = partitionByWatermark(events);
console.log('On time:', onTime.map((e) => e.payload));
console.log('Late (side-output):', late.map((e) => e.payload));
