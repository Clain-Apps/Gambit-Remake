import { countBookingTickets } from "@/shared-game-rules/publicity-rules";
import { pickByWeight } from "../chance";
import type { Fighter } from "../game-state";

// Fills the places left in a fight. Any living fighter can get one, but publicity gets a fighter
// booked. Whoever fights the week before or after rests, unless too few others are alive.
export function bookFighters({
  fighters,
  alreadyBooked = [],
  resting,
  fighterCount,
}: {
  fighters: Fighter[];
  alreadyBooked?: Fighter[];
  resting: Fighter[];
  fighterCount: number;
}): Fighter[] {
  const booked = [...alreadyBooked];
  const free = fighters.filter((fighter) => !fighter.isDead && !booked.includes(fighter));
  const rested = free.filter((fighter) => !resting.includes(fighter));
  let available = booked.length + rested.length >= fighterCount ? rested : free;
  while (booked.length < fighterCount && available.length > 0) {
    const fighter = pickByWeight(available, ({ publicity }) => countBookingTickets(publicity));
    booked.push(fighter);
    available = available.filter((other) => other !== fighter);
  }
  return booked;
}
