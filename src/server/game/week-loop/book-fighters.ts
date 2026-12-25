import { countBookingTickets } from "@/shared-game-rules/publicity-rules";
import { pickByWeight } from "../chance";
import type { Fighter } from "../game-state";

const fewestFighters = 2;

// Fills the places left in a fight. Any living fighter can get one, but publicity gets a fighter
// booked. Whoever fights too shortly before or after rests: the fight is smaller when too few others
// are alive, and only when it could not be held at all do they fight without their rest.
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
  fillPlaces((fighter) => !resting.includes(fighter), fighterCount);
  fillPlaces(() => true, fewestFighters);
  return booked;

  function fillPlaces(canBeBooked: (fighter: Fighter) => boolean, wantedCount: number): void {
    let available = fighters.filter(
      (fighter) => !fighter.isDead && !booked.includes(fighter) && canBeBooked(fighter),
    );
    while (booked.length < wantedCount && available.length > 0) {
      const fighter = pickByWeight(available, ({ publicity }) => countBookingTickets(publicity));
      booked.push(fighter);
      available = available.filter((other) => other !== fighter);
    }
  }
}
