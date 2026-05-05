/**
 * Seeded Random Number Generator for Deterministic Synthetic Data
 * Ensures: Synthetic_Data(seed X) === Synthetic_Data(seed X)
 */

export class SeededRandom {
  private seed: number;
  
  constructor(seed: number) {
    this.seed = seed >>> 0; // Convert to unsigned 32-bit integer
  }
  
  /**
   * Mulberry32 PRNG - Fast, high-quality 32-bit generator
   * Returns a number between 0 (inclusive) and 1 (exclusive)
   */
  next(): number {
    let t = this.seed += 0x6D2B79F5;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  }
  
  /**
   * Generate a random number in range [min, max]
   */
  range(min: number, max: number): number {
    return min + this.next() * (max - min);
  }
  
  /**
   * Generate a random integer in range [min, max] (inclusive)
   */
  int(min: number, max: number): number {
    return Math.floor(this.range(min, max + 1));
  }
  
  /**
   * Generate a boolean with given probability of true
   */
  bool(probability: number = 0.5): boolean {
    return this.next() < probability;
  }
  
  /**
   * Pick a random item from an array
   */
  pick<T>(array: T[]): T {
    return array[Math.floor(this.next() * array.length)];
  }
  
  /**
   * Pick a random item based on weights
   */
  weightedPick<T>(items: T[], weights: number[]): T {
    const totalWeight = weights.reduce((sum, w) => sum + w, 0);
    let random = this.next() * totalWeight;
    
    for (let i = 0; i < items.length; i++) {
      random -= weights[i];
      if (random <= 0) {
        return items[i];
      }
    }
    
    return items[items.length - 1];
  }
  
  /**
   * Generate a normally distributed random number (Box-Muller transform)
   */
  gaussian(mean: number = 0, stdDev: number = 1): number {
    const u1 = this.next();
    const u2 = this.next();
    const z0 = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
    return z0 * stdDev + mean;
  }
  
  /**
   * Generate a clamped normally distributed number
   */
  clampedGaussian(mean: number, stdDev: number, min: number, max: number): number {
    const value = this.gaussian(mean, stdDev);
    return Math.max(min, Math.min(max, value));
  }
  
  /**
   * Generate a value that changes gradually from a previous value
   * Used for temporal evolution with smooth transitions
   */
  gradualChange(previousValue: number, maxChange: number, min: number, max: number): number {
    const change = this.range(-maxChange, maxChange);
    const newValue = previousValue + change;
    return Math.max(min, Math.min(max, newValue));
  }
  
  /**
   * Generate a UUID-like string deterministically
   */
  uuid(): string {
    const hex = () => Math.floor(this.next() * 16).toString(16);
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = Math.floor(this.next() * 16);
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }
  
  /**
   * Fork the RNG to create a child with a derived seed
   * Useful for generating independent but reproducible sub-sequences
   */
  fork(saltString: string = ''): SeededRandom {
    // Create a derived seed by hashing the current seed with the salt
    let derivedSeed = this.seed;
    for (let i = 0; i < saltString.length; i++) {
      derivedSeed = (derivedSeed * 31 + saltString.charCodeAt(i)) >>> 0;
    }
    derivedSeed = (derivedSeed + Math.floor(this.next() * 1000000)) >>> 0;
    return new SeededRandom(derivedSeed);
  }
}

/**
 * Create a seeded random generator
 */
export function createSeededRandom(seed: number): SeededRandom {
  return new SeededRandom(seed);
}
