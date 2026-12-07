// ── After: declarative desired state ──────────────────────
// Resources are declared by stable address. A planner diffs
// desired state against actual state, and apply executes only
// the diff, so re-runs are idempotent and drift is surfaced.

type Props = Record<string, string | number>;

interface Resource {
  address: string;
  props: Props;
}

type Change =
  | { action: 'create'; address: string; props: Props }
  | { action: 'update'; address: string; from: Props; to: Props };

const desired: Resource[] = [
  { address: 'cluster.api', props: { name: 'production-api-cluster', insights: 'enabled' } },
  { address: 'service.api', props: { replicas: 3, port: 8080 } },
];

const actual = new Map<string, Props>();

function plan(): Change[] {
  const changes: Change[] = [];
  for (const { address, props } of desired) {
    const current = actual.get(address);
    if (!current) {
      changes.push({ action: 'create', address, props });
    } else if (JSON.stringify(current) !== JSON.stringify(props)) {
      changes.push({ action: 'update', address, from: current, to: props });
    }
  }
  return changes;
}

function apply(changes: Change[]) {
  if (changes.length === 0) {
    console.log('no changes: infrastructure matches desired state');
    return;
  }
  for (const change of changes) {
    if (change.action === 'create') {
      console.log(`+ create ${change.address} ${JSON.stringify(change.props)}`);
      actual.set(change.address, { ...change.props });
    } else {
      console.log(`~ update ${change.address} ${JSON.stringify(change.from)} -> ${JSON.stringify(change.to)}`);
      actual.set(change.address, { ...change.to });
    }
  }
}

console.log('── run 1');
apply(plan());

console.log('── run 2 (no edits)');
apply(plan());

// Someone scales the service down by hand during an incident.
actual.get('service.api')!.replicas = 1;

console.log('── run 3 (after manual change)');
apply(plan());

console.log(`\n${actual.size} resources in the account, matching ${desired.length} declared`);
