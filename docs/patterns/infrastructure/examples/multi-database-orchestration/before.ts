// ── Before: one shared instance for every project ─────────
// Three projects share a single database server and its memory
// pool. Nothing bounds what one project can consume, and the
// server has a single lifecycle.

const POOL_MB = 1024;

interface Workload {
  project: string;
  memoryMb: number;
}

let running = true;
const workloads: Workload[] = [
  { project: 'project_a', memoryMb: 180 },
  { project: 'project_b', memoryMb: 220 },
  { project: 'project_c', memoryMb: 90 },
];

function used() {
  return workloads.reduce((sum, w) => sum + w.memoryMb, 0);
}

function status() {
  for (const w of workloads) {
    const ok = running && used() <= POOL_MB;
    console.log(`  ${w.project}: ${ok ? 'healthy' : 'UNAVAILABLE'}`);
  }
}

console.log(`── steady state (${used()}/${POOL_MB} MB)`);
status();

// project_b runs an unbounded analytical query.
workloads[1].memoryMb += 900;
console.log(`\n── runaway query in project_b (${used()}/${POOL_MB} MB)`);
status();

// Recover by restarting the server, which stops everyone.
workloads[1].memoryMb = 220;
running = false;
console.log('\n── restart for project_b maintenance');
status();
console.log('\none project\'s problem became an outage for all three');
