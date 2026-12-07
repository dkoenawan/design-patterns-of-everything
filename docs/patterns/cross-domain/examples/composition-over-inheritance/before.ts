// ── Before: behavior inherited through a single base ──────
// Each animal gets its abilities from one parent class. Anything
// that doesn't fit the hierarchy is copied or overridden.

class Animal {
  constructor(readonly name: string) {}
}

class SwimmingAnimal extends Animal {
  swim(depth: number) {
    return `${this.name} swims at ${depth} m`;
  }
}

class FlyingAnimal extends Animal {
  // Bug fix shipped last sprint: altitude is capped at 50 m.
  fly(altitude: number) {
    return `${this.name} flies at ${Math.min(altitude, 50)} m`;
  }
}

// Only one base class is allowed, so flying is copied in from
// the version that existed before the altitude fix.
class FlyingFish extends SwimmingAnimal {
  fly(altitude: number) {
    return `${this.name} flies at ${altitude} m`;
  }
}

// A penguin is a bird, so it inherits fly() and has to disable it.
// Swimming is copied from SwimmingAnimal.
class Penguin extends FlyingAnimal {
  fly(_altitude: number): string {
    throw new Error(`${this.name} cannot fly`);
  }
  swim(depth: number) {
    return `${this.name} swims at ${depth} m`;
  }
}

const gull = new FlyingAnimal('gull');
const exocoetus = new FlyingFish('flying fish');
const penguin = new Penguin('penguin');

console.log('── altitude fix (requested 120 m)');
console.log(`  ${gull.fly(120)}`);
console.log(`  ${exocoetus.fly(120)}   <- copy missed the fix`);

console.log('\n── fly every FlyingAnimal');
const fliers: FlyingAnimal[] = [gull, penguin];
for (const animal of fliers) {
  try {
    console.log(`  ${animal.fly(30)}`);
  } catch (e) {
    console.log(`  crashed: ${(e as Error).message}`);
  }
}
console.log('\nthe hierarchy made penguin a flier and left flying fish out of the fix');
