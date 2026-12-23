// Every random choice in a fight comes from here, so the same seed always gives the same fight.
export type Chance = {
  // From 0 up to, but not including, 1.
  pickFraction(): number;
  pickNumber(from: number, to: number): number;
  happens(probability: number): boolean;
};

export function createSeededChance(seed: number): Chance {
  let state = seed >>> 0;

  // The "mulberry32" generator: small, fast, and the same in every browser and on the server.
  function pickFraction(): number {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
  }

  function pickNumber(from: number, to: number): number {
    return from + pickFraction() * (to - from);
  }

  function happens(probability: number): boolean {
    return pickFraction() < probability;
  }

  return { pickFraction, pickNumber, happens };
}
