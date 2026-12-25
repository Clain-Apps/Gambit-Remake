import { countBookingTickets } from "@/shared-game-rules/publicity-rules";
import { pickByWeight } from "../chance";
import type { Fighter, GameState } from "../game-state";

// Any living fighters, but publicity gets a fighter booked. Whoever fought last week rests, unless too few others are alive.
export function bookFighters(
  { fighters, weekFighters }: GameState,
  fighterCount: number,
): Fighter[] {
  const living = fighters.filter(({ isDead }) => !isDead);
  const rested = living.filter((fighter) => !weekFighters.includes(fighter));
  let available = rested.length >= fighterCount ? rested : living;
  const booked: Fighter[] = [];
  while (booked.length < fighterCount && available.length > 0) {
    const fighter = pickByWeight(available, ({ publicity }) => countBookingTickets(publicity));
    booked.push(fighter);
    available = available.filter((other) => other !== fighter);
  }
  return booked;
}
