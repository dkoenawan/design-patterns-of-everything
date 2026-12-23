// ── Before: fixed-interval batch, arrival-order only ──────
// Events are grouped purely by when they showed up at the
// consumer, not by when they actually happened (event time).
// A network hiccup or retry can put a late event in the wrong
// batch with no way to tell after the fact.

interface DomainEvent {
  eventTime: number; // epoch millis, assigned by the producer
  payload: unknown;
}

const BATCH_SIZE = 3;

function batchByArrival(events: DomainEvent[]): DomainEvent[][] {
  const batches: DomainEvent[][] = [];
  for (let i = 0; i < events.length; i += BATCH_SIZE) {
    batches.push(events.slice(i, i + BATCH_SIZE));
  }
  // Nothing here checks whether an event's eventTime actually
  // belongs in the batch it landed in — a late-arriving event
  // is aggregated as if it were on time.
  return batches;
}

const events: DomainEvent[] = [
  { eventTime: 1000, payload: 'a' },
  { eventTime: 2000, payload: 'b' },
  { eventTime: 3000, payload: 'c' },
  { eventTime: 4000, payload: 'd' },
  { eventTime: 1500, payload: 'late-a' }, // arrived after 'd' but happened before 'b'
];

batchByArrival(events).forEach((batch, i) => {
  console.log(`Batch ${i}:`, batch.map((e) => e.payload));
});
