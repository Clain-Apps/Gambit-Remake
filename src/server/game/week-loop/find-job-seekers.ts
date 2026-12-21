import type { RequestedContract } from "@/shared-types/game/contract";
import type { JobSeeker, Profession } from "@/shared-types/game/employee";
import { pickWholeNumber } from "../chance";
import { dealFighterPortrait, dealProfessionalPortrait } from "../deal-portraits";
import { gameSettings } from "../game-settings";
import type { Fighter, GameState } from "../game-state";
import { shuffle } from "../shuffle";

type ContractTerms = {
  baseWeeks: number;
  maximumExtraWeeks: number;
  readWeeklyPay(skill: number): number;
};

// What each profession asks for in the original game.
const professionTerms: Record<Profession, ContractTerms> = {
  "Drug Dealer": { baseWeeks: 2, maximumExtraWeeks: 4, readWeeklyPay: (skill) => 20 * skill },
  Hitman: { baseWeeks: 1, maximumExtraWeeks: 2, readWeeklyPay: (skill) => 30 * skill },
  "Private Agent": { baseWeeks: 2, maximumExtraWeeks: 3, readWeeklyPay: (skill) => 20 * skill },
  Lawyer: { baseWeeks: 1, maximumExtraWeeks: 2, readWeeklyPay: (skill) => 20 * skill },
  Promoter: { baseWeeks: 2, maximumExtraWeeks: 4, readWeeklyPay: (skill) => 10 * skill },
  "Talent Scout": { baseWeeks: 1, maximumExtraWeeks: 6, readWeeklyPay: (skill) => 5 * skill },
  Thug: { baseWeeks: 5, maximumExtraWeeks: 4, readWeeklyPay: () => 10 },
  Trainer: { baseWeeks: 6, maximumExtraWeeks: 5, readWeeklyPay: (skill) => 5 * skill },
};

// Last week's professionals who were not hired go back with the others before new ones are picked.
export function findJobSeekers(gameState: GameState): void {
  returnUnhiredProfessionals(gameState);

  const furtherPlayers = gameState.managers.length - 2;
  const professionals = shuffle(gameState.professionals).slice(
    0,
    gameSettings.professionalJobSeekersPerWeek + furtherPlayers,
  );
  for (const professional of professionals) dealProfessionalPortrait(gameState, professional);
  gameState.professionals = gameState.professionals.filter(
    (professional) => !professionals.includes(professional),
  );

  const freeFighters = gameState.fighters.filter(
    ({ isDead, contract }) => !isDead && contract === null,
  );
  const fighters = shuffle(freeFighters).slice(
    0,
    gameSettings.fighterJobSeekersPerWeek + furtherPlayers,
  );
  for (const fighter of fighters) dealFighterPortrait(gameState, fighter);

  gameState.jobSeekers = [
    ...professionals.map((professional): JobSeeker => {
      const terms = professionTerms[professional.profession];
      return {
        kind: "professional",
        ...professional,
        requestedContract: {
          weeklyPay: terms.readWeeklyPay(professional.skill),
          numberOfWeeks: terms.baseWeeks + pickWholeNumber(1, terms.maximumExtraWeeks),
        },
      };
    }),
    ...fighters.map((fighter): JobSeeker => ({
      kind: "fighter",
      id: fighter.id,
      name: fighter.name,
      portrait: fighter.portrait,
      requestedContract: decideFighterTerms(fighter),
    })),
  ];
}

function returnUnhiredProfessionals(gameState: GameState): void {
  for (const jobSeeker of gameState.jobSeekers) {
    if (jobSeeker.kind === "fighter") continue;
    const { id, name, portrait, profession, skill } = jobSeeker;
    gameState.professionals.push({ id, name, portrait, profession, skill });
  }
}

export function decideFighterTerms(fighter: Fighter): RequestedContract {
  const { strength, fitness, intelligence, aggression } = fighter;
  const halfOfStats = Math.round((strength + fitness + intelligence + aggression) / 2);
  return {
    weeklyPay: halfOfStats + pickWholeNumber(0, halfOfStats),
    numberOfWeeks: pickWholeNumber(7, 8),
  };
}
