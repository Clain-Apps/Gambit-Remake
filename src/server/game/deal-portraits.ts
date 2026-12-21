import type { Professional, Profession } from "@/shared-types/game/employee";
import {
  fighterPortraits,
  managerPortraits,
  professionalPortraits,
  type ManagerPortrait,
  type PortraitName,
  type ProfessionalPortrait,
} from "@/shared-types/game/portrait";
import { pickOne } from "./chance";
import type { Fighter, GameState } from "./game-state";
import { shuffle } from "./shuffle";

// Who looks the part, out of the pool that all professionals share.
const suitablePortraits: Record<Profession, ProfessionalPortrait[]> = {
  Lawyer: ["lawyer"],
  Thug: ["bodyguard", "enforcer"],
  "Drug Dealer": ["pharmacist", "medic"],
  "Talent Scout": ["scout"],
  "Private Agent": ["detective"],
  Hitman: ["enforcer", "detective"],
  Promoter: ["promoter"],
  Trainer: ["trainer", "coach"],
};

// Fighters and professionals get a face the first time anyone sees them, and keep it for the whole
// game. Dealing only to those who are seen means no face appears twice until its pool has run out.
export function dealFighterPortrait({ fighters }: GameState, fighter: Fighter): void {
  fighter.portrait ??= pickLeastUsedPortrait(fighterPortraits, fighters);
}

export function dealProfessionalPortrait(gameState: GameState, professional: Professional): void {
  professional.portrait ??= pickLeastUsedPortrait(
    professionalPortraits,
    listProfessionals(gameState),
    suitablePortraits[professional.profession],
  );
}

export function dealManagerPortraits(numberOfManagers: number): ManagerPortrait[] {
  const portraits = shuffle(managerPortraits);
  return Array.from(
    { length: numberOfManagers },
    (_, index) => portraits[index % portraits.length],
  );
}

function pickLeastUsedPortrait<Portrait extends PortraitName>(
  pool: readonly Portrait[],
  people: { portrait: PortraitName | null }[],
  preferredPortraits: readonly Portrait[] = [],
): Portrait {
  function countUses(portrait: Portrait): number {
    return people.filter((person) => person.portrait === portrait).length;
  }

  const fewestUses = Math.min(...pool.map(countUses));
  const leastUsedPortraits = pool.filter((portrait) => countUses(portrait) === fewestUses);
  const preferredLeastUsed = leastUsedPortraits.filter((portrait) =>
    preferredPortraits.includes(portrait),
  );
  return pickOne(preferredLeastUsed) ?? pickOne(leastUsedPortraits) ?? pool[0];
}

function listProfessionals({ professionals, jobSeekers, managers }: GameState): Professional[] {
  return [
    ...professionals,
    ...jobSeekers.filter((jobSeeker) => jobSeeker.kind === "professional"),
    ...managers.flatMap(({ employees }) => employees),
  ];
}
