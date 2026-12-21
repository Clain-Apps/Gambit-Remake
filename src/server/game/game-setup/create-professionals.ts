import type { Profession, Professional } from "@/shared-types/game/employee";
import { pickByWeight, pickWholeNumber } from "../chance";

// The original game's mix: at least this many of each, then the rest picked by weight.
const professionMix: Record<Profession, { minimum: number; weight: number }> = {
  Lawyer: { minimum: 2, weight: 1 },
  Thug: { minimum: 5, weight: 4 },
  "Drug Dealer": { minimum: 4, weight: 2 },
  "Talent Scout": { minimum: 6, weight: 5 },
  "Private Agent": { minimum: 2, weight: 2 },
  Hitman: { minimum: 2, weight: 1 },
  Promoter: { minimum: 3, weight: 3 },
  Trainer: { minimum: 4, weight: 4 },
};

const professions = Object.keys(professionMix) as Profession[];

export function createProfessionals(names: string[]): Professional[] {
  const guaranteedProfessions = professions.flatMap((profession) =>
    Array.from({ length: professionMix[profession].minimum }, () => profession),
  );
  return names.map((name, index) => ({
    id: crypto.randomUUID(),
    name,
    portrait: null,
    profession: guaranteedProfessions[index] ?? pickProfession(),
    skill: pickWholeNumber(1, 3),
  }));
}

function pickProfession(): Profession {
  return pickByWeight(professions, (profession) => professionMix[profession].weight);
}
