// ── Before: imperative provisioning ───────────────────────
// A setup script issues create calls in order. It has no notion
// of what already exists, so running it twice doubles the fleet,
// and a manual change made in the console is invisible.

interface Resource {
  id: string;
  type: string;
  name: string;
  props: Record<string, string | number>;
}

const cloud: Resource[] = [];
let nextId = 1;

function create(type: string, name: string, props: Record<string, string | number>) {
  const resource = { id: `${type}-${nextId++}`, type, name, props };
  cloud.push(resource);
  console.log(`created ${resource.id} (${name})`);
}

function setupEnvironment() {
  create('cluster', 'production-api-cluster', { insights: 'enabled' });
  create('service', 'api', { replicas: 3, port: 8080 });
}

console.log('── run 1');
setupEnvironment();

// Someone scales the service down by hand during an incident.
cloud[1].props.replicas = 1;

console.log('── run 2 (re-applying after an incident)');
setupEnvironment();

console.log(`\n${cloud.length} resources in the account:`);
for (const r of cloud) {
  console.log(`  ${r.id} ${r.name} ${JSON.stringify(r.props)}`);
}
console.log('duplicated cluster + service, and the manual scale-down was never reported');
