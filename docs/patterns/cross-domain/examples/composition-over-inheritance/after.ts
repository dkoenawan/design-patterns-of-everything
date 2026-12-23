// ── After: behavior composed from small collaborators ─────
// Each ability is its own class. An animal holds the abilities it
// needs and delegates to them.

class Swimming {
  swim(name: string, depth: number) {
    return `${name} swims at ${depth} m`;
  }
}

class Flying {
  // The altitude fix lives here once.
  fly(name: string, altitude: number) {
    return `${name} flies at ${Math.min(altitude, 50)} m`;
  }
}

interface CanSwim { name: string; swim(depth: number): string; }
interface CanFly  { name: string; fly(altitude: number): string; }

class Gull implements CanFly {
  constructor(readonly name: string, private flier: Flying) {}
  fly(altitude: number) { return this.flier.fly(this.name, altitude); }
}

class FlyingFish implements CanSwim, CanFly {
  constructor(
    readonly name: string,
    private swimmer: Swimming,
    private flier: Flying,
  ) {}
  swim(depth: number) { return this.swimmer.swim(this.name, depth); }
  fly(altitude: number) { return this.flier.fly(this.name, altitude); }
}

// No fly() to override: penguins simply don't compose Flying.
class Penguin implements CanSwim {
  constructor(readonly name: string, private swimmer: Swimming) {}
  swim(depth: number) { return this.swimmer.swim(this.name, depth); }
}

const swimming = new Swimming();
const flying = new Flying();

const gull = new Gull('gull', flying);
const exocoetus = new FlyingFish('flying fish', swimming, flying);
const penguin = new Penguin('penguin', swimming);

console.log('── altitude fix (requested 120 m)');
console.log(`  ${gull.fly(120)}`);
console.log(`  ${exocoetus.fly(120)}`);

console.log('\n── fly every CanFly');
// Adding penguin here is a compile error: it has no fly().
const fliers: CanFly[] = [gull, exocoetus];
for (const animal of fliers) console.log(`  ${animal.fly(30)}`);

console.log('\n── swim every CanSwim');
const swimmers: CanSwim[] = [exocoetus, penguin];
for (const animal of swimmers) console.log(`  ${animal.swim(5)}`);

console.log('\none Flying class carries the fix, and penguin is never asked to fly');
