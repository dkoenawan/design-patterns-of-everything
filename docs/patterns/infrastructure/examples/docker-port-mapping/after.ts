// ── After: allocated host ports ───────────────────────────
// Internal ports stay on the service default. Host ports are
// allocated from a pool, skipping anything already assigned,
// so collisions are prevented instead of discovered at runtime.

interface ServiceSpec {
  name: string;
  image: string;
  internalPort: number;
}

interface BoundService extends ServiceSpec {
  hostPort: number;
}

class PortAllocator {
  private assigned = new Set<number>();

  constructor(private readonly rangeStart: number) {}

  allocate(): number {
    let candidate = this.rangeStart;
    while (this.assigned.has(candidate)) {
      candidate += 1;
    }
    this.assigned.add(candidate);
    return candidate;
  }
}

function bindService(spec: ServiceSpec, allocator: PortAllocator): BoundService {
  // Internal port never changes; host port comes from the allocator.
  return { ...spec, hostPort: allocator.allocate() };
}

const services: ServiceSpec[] = [
  { name: 'project_a_db', image: 'postgres:16', internalPort: 5432 },
  { name: 'project_b_db', image: 'postgres:15', internalPort: 5432 },
  { name: 'project_c_db', image: 'postgres:16', internalPort: 5432 },
];

const allocator = new PortAllocator(5432);
const bound = services.map((spec) => bindService(spec, allocator));

for (const service of bound) {
  console.log(`started ${service.name} (internal :${service.internalPort}) -> localhost:${service.hostPort}`);
}

console.log(`\n${bound.length}/${services.length} services started, zero conflicts`);
