// ── After: one instance per project ───────────────────────
// Each project gets its own container with a memory limit and
// a health check. Faults and lifecycle operations are scoped to
// a single instance.

type Health = 'healthy' | 'unhealthy' | 'stopped';

class DatabaseInstance {
  private usedMb: number;
  private running = true;

  constructor(
    readonly project: string,
    readonly port: number,
    readonly limitMb: number,
    baselineMb: number,
  ) {
    this.usedMb = baselineMb;
  }

  allocate(mb: number) {
    if (this.usedMb + mb > this.limitMb) {
      console.log(`  ${this.project}: query cancelled, ${mb} MB exceeds ${this.limitMb} MB limit`);
      return;
    }
    this.usedMb += mb;
  }

  stop() { this.running = false; }
  start() { this.running = true; }

  // Stands in for pg_isready: running is not the same as ready.
  health(): Health {
    if (!this.running) return 'stopped';
    return this.usedMb <= this.limitMb ? 'healthy' : 'unhealthy';
  }
}

const cluster = [
  new DatabaseInstance('project_a', 5432, 512, 180),
  new DatabaseInstance('project_b', 5433, 512, 220),
  new DatabaseInstance('project_c', 5434, 256, 90),
];

function status() {
  for (const db of cluster) {
    console.log(`  ${db.project} :${db.port} ${db.health()}`);
  }
}

console.log('── steady state');
status();

console.log('\n── runaway query in project_b');
cluster[1].allocate(900);
status();

console.log('\n── maintenance on project_b only');
cluster[1].stop();
status();
cluster[1].start();

const healthy = cluster.filter((db) => db.health() === 'healthy').length;
console.log(`\n${healthy}/${cluster.length} instances healthy; the fault never left project_b`);
