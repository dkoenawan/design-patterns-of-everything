// ── Before: hardcoded host ports ──────────────────────────
// Every service definition copies the same internal port straight
// through to the host. Two instances of the same image collide,
// and the failure only shows up when Docker tries to bind.

interface ServiceSpec {
  name: string;
  image: string;
  internalPort: number;
}

interface BoundService extends ServiceSpec {
  hostPort: number;
}

function bindService(spec: ServiceSpec): BoundService {
  // Naively reuses the internal port as the host port.
  return { ...spec, hostPort: spec.internalPort };
}

const services: ServiceSpec[] = [
  { name: 'project_a_db', image: 'postgres:16', internalPort: 5432 },
  { name: 'project_b_db', image: 'postgres:15', internalPort: 5432 },
  { name: 'project_c_db', image: 'postgres:16', internalPort: 5432 },
];

const bound: BoundService[] = [];
const hostPortsInUse = new Set<number>();

for (const spec of services) {
  const service = bindService(spec);
  if (hostPortsInUse.has(service.hostPort)) {
    console.log(`FAILED to start ${service.name}: host port ${service.hostPort} already bound by another container`);
    continue;
  }
  hostPortsInUse.add(service.hostPort);
  bound.push(service);
  console.log(`started ${service.name} -> localhost:${service.hostPort}`);
}

console.log(`\n${bound.length}/${services.length} services started`);
