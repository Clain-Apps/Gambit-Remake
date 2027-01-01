import type { Professional, Profession } from "@/shared-types/game/employee";
import {
  blenderFighters,
  fighterFaces,
  fighterGenerations,
  hairstyles,
  handWraps,
  shortsStyles,
  type FighterBody,
  type FighterLook,
  type FighterModelChoice,
} from "@/shared-types/game/fighter-look";
import {
  managerPortraits,
  professionalPortraits,
  type ManagerPortrait,
  type PortraitName,
  type ProfessionalPortrait,
} from "@/shared-types/game/portrait";
import type { Player } from "@/shared-types/player";
import { pickOne } from "./chance";
import { womensNames } from "./game-setup/names";
import type { GameState } from "./game-state";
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

const portraitsOfWomen: readonly ProfessionalPortrait[] = [
  "lawyer",
  "medic",
  "promoter",
  "trainer",
];

// Professionals get a face the first time anyone sees them, and keep it for the whole game. Dealing
// only to those who are seen means no face appears twice until its pool has run out. Nobody has seen their
// name before then either, so it can change to suit the face.
export function dealProfessionalPortrait(gameState: GameState, professional: Professional): void {
  if (professional.portrait !== null) return;
  const portrait = pickLeastUsedPortrait(
    professionalPortraits,
    listProfessionals(gameState),
    suitablePortraits[professional.profession],
  );
  professional.portrait = portrait;
  if (!portraitsOfWomen.includes(portrait)) return;
  const usedNames = new Set(
    [...listProfessionals(gameState), ...gameState.managers].map(({ name }) => name),
  );
  professional.name =
    pickOne(womensNames.filter((name) => !usedNames.has(name))) ?? professional.name;
}

// A fighter keeps everything but their body for the whole game.
export function dealFighterLook(body: FighterBody): FighterLook {
  return {
    generation: "layered",
    body,
    face: pickOne(fighterFaces) ?? fighterFaces[0],
    hair: pickOne(hairstyles) ?? hairstyles[0],
    shorts: pickOne(shortsStyles) ?? shortsStyles[0],
    wraps: pickOne(handWraps) ?? handWraps[0],
    character: pickOne(blenderFighters) ?? blenderFighters[0],
  };
}

// Gives everybody the latest generation of fighter art, or for a legacy game shares all of them as
// evenly as the numbers allow. The Blender fighters are shared out as evenly, so that few look alike.
export function dealFighterGenerations(
  fighters: { portrait: FighterLook }[],
  fighterModels: FighterModelChoice,
): void {
  const generations = shuffle(
    fighterModels === "latest" ? fighterGenerations.slice(-1) : fighterGenerations,
  );
  const characters = shuffle(blenderFighters);
  shuffle(fighters).forEach((fighter, index) => {
    fighter.portrait = {
      ...fighter.portrait,
      generation: generations[index % generations.length],
      character: characters[index % characters.length],
    };
  });
}

// Everybody gets the manager they chose, and the rest are dealt from those that nobody did.
export function dealManagerPortraits(players: Player[]): ManagerPortrait[] {
  const chosenManagers = players.map(({ chosenManager }) => chosenManager);
  const unchosenManagers = shuffle(managerPortraits).filter(
    (portrait) => !chosenManagers.includes(portrait),
  );
  const spareManagers = shuffle(managerPortraits);
  return chosenManagers.map(
    (chosenManager, index) =>
      chosenManager ??
      unchosenManagers.pop() ??
      // More players than there are managers.
      spareManagers[index % spareManagers.length],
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
