// The anti-pattern catalog's hazard register. anti-patterns.astro renders it,
// BlastRadiusViz plots it, pattern pages read `remedies` to link back to the
// anti-patterns they remedy, and domain pages list the entries in their domain.

import type { DomainId } from './atlas-data';

export interface AntiPattern {
  id: string;
  name: string;
  domain: string;
  domainLabel: string;
  severity: 1 | 2 | 3 | 4 | 5;
  symptom: string;
  consequence: string;
  mitigation: string;
  tint: string;
  /** Pattern ids (atlas-data) named in the mitigation, linked to their pages. */
  remedies: string[];
}

export const antiPatterns: AntiPattern[] = [
  {
    id: 'god-object',
    name: 'God Object',
    domain: 'BE',
    domainLabel: 'Backend',
    severity: 5,
    symptom:
      'A single class or service accumulates unrelated responsibilities — models, validation, persistence, formatting, and business logic all cohabit.',
    consequence:
      'Changes ripple unpredictably. Testing requires instantiating the universe. Onboarding becomes archaeology.',
    mitigation:
      'Apply Single Responsibility rigorously. Extract cohesive subsets into focused services. Use hexagonal boundaries to enforce dependency direction.',
    tint: 'var(--tint-backend)',
    remedies: ['single-responsibility', 'hexagonal-architecture'],
  },
  {
    id: 'premature-generalisation',
    name: 'Premature Generalisation',
    domain: 'XD',
    domainLabel: 'Cross-Domain',
    severity: 3,
    symptom:
      'Abstractions are introduced before the second concrete use case exists — base classes, plugin systems, and configuration-driven behaviour built for hypothetical callers.',
    consequence:
      'The abstraction hardens against the actual requirements that arrive later. You end up rewriting both the abstraction and its one real consumer.',
    mitigation:
      'Follow the Rule of Three: duplicate once, abstract on the third instance. Prefer composition over inheritance until the seam is proven stable.',
    tint: 'var(--gold)',
    remedies: ['composition-over-inheritance'],
  },
  {
    id: 'pipeline-fan-out-without-backpressure',
    name: 'Unbounded Fan-out',
    domain: 'DP',
    domainLabel: 'Data Pipeline',
    severity: 4,
    symptom:
      'A pipeline stage emits work faster than downstream stages can consume it — queues grow without bound, memory pressure climbs, and latency degrades silently.',
    consequence:
      'Under load the system collapses, not gracefully degrades. Recovery requires manual intervention and replay. Data may be lost or double-processed.',
    mitigation:
      'Design backpressure into every fan-out: bounded queues with blocking or drop-with-alert semantics. Monitor queue depth as a first-class SLI. Apply schema-driven validation at ingest to reduce downstream volume early.',
    tint: 'var(--tint-data)',
    remedies: ['schema-driven-validation'],
  },
  {
    id: 'snowflake-server',
    name: 'Snowflake Server',
    domain: 'INFRA',
    domainLabel: 'Infrastructure',
    severity: 4,
    symptom:
      'A production host has been patched, configured, and adjusted by hand over months or years. No two instances are identical. Nobody can reproduce the environment from source, and the runbook is tribal knowledge held by one engineer.',
    consequence:
      'Incident recovery is guesswork. Scaling horizontally creates invisible inconsistency. Rotating that engineer out means a production black box. Audits fail because the desired state is undocumented.',
    mitigation:
      'Treat infrastructure as code from day one. Encode every configuration change in IaC (Terraform, Pulumi, or equivalent). Use immutable image builds — provision, never patch in place. Enforce drift detection in CI so any manual change surfaces as a diff.',
    tint: 'var(--tint-infra)',
    remedies: ['infrastructure-as-code'],
  },
  {
    id: 'prop-drilling',
    name: 'Prop Drilling',
    domain: 'FE',
    domainLabel: 'Frontend',
    severity: 3,
    symptom:
      'Data that is consumed deep in a component tree is threaded through every intermediate layer as props — components that neither use nor care about the value become unwilling carriers of it.',
    consequence:
      'Refactoring is expensive: renaming or removing a prop requires touching every layer in the chain. Intermediate components become tightly coupled to their children\'s data needs, eroding reusability and making the component contract impossible to reason about at a glance.',
    mitigation:
      'Push state down to the lowest component that owns it; lift it only when genuinely shared. For cross-cutting state, use context or a dedicated state atom — but prefer co-location first. Compound component patterns can eliminate drilling within a bounded family of components without reaching for global state.',
    tint: 'var(--tint-frontend)',
    remedies: ['state-management-patterns', 'component-composition'],
  },
  {
    id: 'anemic-domain-model',
    name: 'Anemic Domain Model',
    domain: 'BE',
    domainLabel: 'Backend',
    severity: 3,
    symptom:
      'Domain objects are reduced to plain data bags — getters and setters with no behaviour. All business logic lives in separate "service" classes that pull data out, mutate it, and push it back.',
    consequence:
      'Invariants are enforced nowhere in particular, so they are enforced inconsistently everywhere. The same validation gets duplicated across services, or worse, skipped. The domain model stops communicating the rules of the domain — reading the code no longer tells you what is and isn\'t a valid state.',
    mitigation:
      'Move behaviour onto the objects that own the data it operates on. An order should know how to check itself out; a cart should know whether it can accept another item. Reserve services for orchestration across multiple aggregates, not for logic that belongs to a single one.',
    tint: 'var(--tint-backend)',
    remedies: [],
  },
  {
    id: 'unmemoized-rerender-cascade',
    name: 'Unmemoized Re-render Cascade',
    domain: 'FE',
    domainLabel: 'Frontend',
    severity: 2,
    symptom:
      'A component high in the tree holds state that changes frequently, and every descendant re-renders on each change because props are new object or function literals created inline on every render, defeating shallow-equality checks.',
    consequence:
      'The tree re-renders far more than the visible output requires. Interactions feel sluggish under load, profiling shows wide re-render fan-out from a single state update, and the fix is usually invisible until a profiler is attached — by then it is load-bearing behaviour nobody wants to touch.',
    mitigation:
      'Memoize expensive subtrees with the framework\'s memo primitive, and stabilise the props passed into them — hoist literals, memoize callbacks and derived objects. Push state down to the narrowest owner (pairs with Prop Drilling\'s fix) so updates only invalidate the subtree that actually needs them.',
    tint: 'var(--tint-frontend)',
    remedies: ['state-management-patterns'],
  },
  {
    id: 'silent-schema-drift',
    name: 'Silent Schema Drift',
    domain: 'DP',
    domainLabel: 'Data Pipeline',
    severity: 4,
    symptom:
      'An upstream producer adds, renames, or retypes a field without coordinating downstream. The pipeline has no schema contract enforced at the boundary, so the new shape is accepted, coerced, or silently dropped rather than rejected.',
    consequence:
      'Bad values propagate through every downstream stage before anyone notices — often surfacing weeks later as a subtly wrong aggregate or a dashboard nobody trusts anymore. Root-causing requires replaying history to find the exact commit where the shape changed, because no failure was ever raised at the point of ingest.',
    mitigation:
      'Enforce a schema contract at every trust boundary and fail closed on violation rather than coercing silently. Version schemas explicitly and require producers to bump the version on breaking changes. Pairs with Schema-Driven Validation: validate at ingest, not several stages downstream where the origin of a bad record is already lost.',
    tint: 'var(--tint-data)',
    remedies: ['schema-driven-validation'],
  },
  {
    id: 'tightly-coupled-service-dependencies',
    name: 'Tightly-Coupled Service Dependencies',
    domain: 'INFRA',
    domainLabel: 'Infrastructure',
    severity: 4,
    symptom:
      'Services are tightly woven together: direct internal client libraries passed between teams, synchronous chains of HTTP calls, shared internal schema changes that cascade through a dozen callers, or no clear API boundary between components.',
    consequence:
      'A patch to one service breaks callers with no warning. Deployments become globally coordinated bottlenecks. Scaling one service requires knowing which three others will melt. Incidents in a dependency pull down the entire stack. Teams cannot move independently.',
    mitigation:
      'Design explicit service boundaries with versioned APIs; clients pin versions and decouple deployment timing. Prefer asynchronous messaging over direct calls where the dependency can tolerate latency. Publish interface contracts as code and validate them in CI. Track service dependencies as a first-class asset for blast-radius analysis.',
    tint: 'var(--tint-infra)',
    remedies: [],
  },
  {
    id: 'shotgun-surgery',
    name: 'Shotgun Surgery',
    domain: 'XD',
    domainLabel: 'Cross-Domain',
    severity: 3,
    symptom:
      'A single logical change requires edits scattered across dozens of files — each client has its own copy of validation logic, each adapter re-implements the same translation, or a data shape change echoes through the entire codebase.',
    consequence:
      'The cost of a change becomes impossible to estimate. Edits are easily missed, leaving the system in an inconsistent state. The real dependencies and impact radius become invisible in the scatter. Regression tests miss cases because the coupling is implicit.',
    mitigation:
      'Extract the piece of knowledge that ought to be singular into one place: a shared validation library, a codec, a schema definition. Move related behaviour together to eliminate the scatter. Apply Composition Over Inheritance and Single Responsibility to reduce the surface area that a single change touches.',
    tint: 'var(--gold)',
    remedies: ['composition-over-inheritance', 'single-responsibility'],
  },
  {
    id: 'hard-wired-dependencies',
    name: 'Hard-Wired Dependencies',
    domain: 'BE',
    domainLabel: 'Backend',
    severity: 3,
    symptom:
      'Business classes construct their own collaborators: a service calls new PostgresOrderRepository() in its constructor, reaches for a global client, or asks a static service locator for whatever it needs. The dependency graph exists only inside method bodies.',
    consequence:
      'Nothing can be tested without the real database, mail server, or clock, so tests are slow, flaky, or skipped. Swapping an implementation (a new payment provider, an in-memory store for local runs) means editing every class that names the old one. What a class needs cannot be read from its signature.',
    mitigation:
      'Use Dependency Injection: declare collaborators as constructor parameters typed by interfaces, and build the object graph once in a composition root at the entry point. Hexagonal Architecture gives those interfaces a home — the core owns the ports, and only the outer adapters know which concrete technology sits behind them.',
    tint: 'var(--tint-backend)',
    remedies: ['dependency-injection', 'hexagonal-architecture'],
  },
  {
    id: 'non-idempotent-pipeline-runs',
    name: 'Non-Idempotent Pipeline Runs',
    domain: 'DP',
    domainLabel: 'Data Pipeline',
    severity: 4,
    symptom:
      'Running a job twice for the same date gives a different result from running it once. Loads append rather than replace their partition, transforms read the wall clock or the latest state of a mutable table, and a retried task writes its output a second time.',
    consequence:
      'Every retry, backfill, or late rerun is a data-quality incident. Totals double after an orchestrator retry, and nobody can rebuild last quarter\'s figures because the inputs the job read at the time no longer exist. Teams stop rerunning failed jobs and start patching tables by hand.',
    mitigation:
      'Make every run a function of its declared inputs. Write transforms as pure functions that take the run\'s logical date and parameters rather than reading the clock, and have each run overwrite exactly the partition it owns. Medallion Architecture keeps an append-only Bronze layer, so Silver and Gold can always be rebuilt deterministically from the raw data that was actually received.',
    tint: 'var(--tint-data)',
    remedies: ['pure-functions', 'medallion-architecture'],
  },
  {
    id: 'shared-database-instance',
    name: 'Shared Database Instance',
    domain: 'INFRA',
    domainLabel: 'Infrastructure',
    severity: 3,
    symptom:
      'Several applications share one database server, often one database, on the default port. Each team runs its migrations against the same instance, and a local stack only starts if nothing else is already bound to 5432.',
    consequence:
      'One application\'s heavy query or runaway migration degrades all the others. Upgrades, restores, and tuning have to be negotiated across every team at once, and cross-application joins become hidden dependencies that block any later split. On a developer machine, two projects cannot run side by side.',
    mitigation:
      'Give each application its own instance with its own credentials, volume, and resource limits, managed together through Multi-Database Orchestration so the operational cost stays low. Use Docker Port Mapping to publish each instance on a distinct host port bound to loopback, so instances coexist on one host without colliding.',
    tint: 'var(--tint-infra)',
    remedies: ['multi-database-orchestration', 'docker-port-mapping'],
  },
  {
    id: 'frontend-release-train',
    name: 'Frontend Release Train',
    domain: 'FE',
    domainLabel: 'Frontend',
    severity: 3,
    symptom:
      'Every team\'s UI ships in one bundle on one schedule. A change to the checkout page waits for the search team\'s regression fix, and a failing test anywhere in the repository blocks every release.',
    consequence:
      'Lead time is set by the slowest team rather than by the change. Releases grow larger and riskier because they batch weeks of unrelated work, and rollbacks undo features that were not at fault. Teams start working around the shared pipeline instead of improving it.',
    mitigation:
      'First make the monolith modular: build features from small parts with Component Composition and enforce module boundaries in the build. When independent release cadence is the real bottleneck, adopt Micro-Frontend Architecture along business capabilities, so each team owns a route end to end and deploys it on its own schedule.',
    tint: 'var(--tint-frontend)',
    remedies: ['component-composition', 'micro-frontend-architecture'],
  },
];

export const severityLabel = ['', 'Minor', 'Low', 'Moderate', 'High', 'Critical'] as const;

/** Catalogue reference shown in the register, e.g. AP.001 */
export function antiPatternRef(ap: AntiPattern): string {
  return `AP.${String(antiPatterns.indexOf(ap) + 1).padStart(3, '0')}`;
}

export function antiPatternsRemediedBy(patternId: string): AntiPattern[] {
  return antiPatterns.filter((ap) => ap.remedies.includes(patternId));
}

// Register domain codes for each atlas-data domain. Cross-Domain (XD) entries
// belong to no single domain page.
const DOMAIN_CODE: Record<DomainId, string> = {
  frontend: 'FE',
  backend: 'BE',
  data: 'DP',
  infra: 'INFRA',
};

export function antiPatternsInDomain(domain: DomainId): AntiPattern[] {
  return antiPatterns.filter((ap) => ap.domain === DOMAIN_CODE[domain]);
}
