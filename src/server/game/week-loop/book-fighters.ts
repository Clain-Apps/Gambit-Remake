import { pickByWeight } from "../chance";
import type { Fighter, GameState } from "../game-state";

const fightersPerWeek = 2;

// Any two living fighters, but publicity gets a fighter booked: each point adds as much chance as an
// unknown fighter has to begin with. Whoever fought last week rests, unless too few others are alive.
export function bookFighters({ fighters, weekFighters }: GameState): Fighter[] {
  const living = fighters.filter(({ isDead }) => !isDead);
  const rested = living.filter((fighter) => !weekFighters.includes(fighter));
  let available = rested.length >= fightersPerWeek ? rested : living;
  const booked: Fighter[] = [];
  while (booked.length < fightersPerWeek && available.length > 0) {
    const fighter = pickByWeight(available, ({ publicity }) => 1 + publicity);
    booked.push(fighter);
    available = available.filter((other) => other !== fighter);
  }
  return booked;
}
