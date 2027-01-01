import { isProfessionInMode } from "@/shared-game-rules/game-modes";
import type { RequestedContract } from "@/shared-types/game/contract";
import type { JobSeeker, Profession, Professional } from "@/shared-types/game/employee";
import { pickWholeNumber } from "../chance";
import { dealProfessionalPortrait } from "../deal-portraits";
import { gameSettings } from "../game-settings";
import type { Fighter, GameState } from "../game-state";
import { identifyFighter, identifyProfessional } from "../identify-people";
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
  // Drawn from everybody and then thinned, so that somebody who is in a simpler game turns up as often
  // as in the full one.
  const professionals = pickProfessionals(
    gameState,
    gameSettings.professionalJobSeekersPerWeek + furtherPlayers,
  ).filter(({ profession }) => isProfessionInMode(gameState.gameMode, profession));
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

  gameState.jobSeekers = [
    ...professionals.map((professional): JobSeeker => ({
      kind: "professional",
      ...professional,
      requestedContract: decideProfessionalTerms(professional),
    })),
    ...fighters.map((fighter): JobSeeker => ({
      kind: "fighter",
      ...identifyFighter(fighter),
      requestedContract: decideFighterTerms(fighter),
    })),
  ];
}

// Chosen by chance, except that a lawsuit or an attempt to win always brings out somebody who can do
// something about it.
function pickProfessionals(gameState: GameState, numberOfPeople: number): Professional[] {
  const candidates = shuffle(gameState.professionals);
  const neededPeople = listNeededProfessions(gameState).flatMap(
    (professions) => candidates.find(({ profession }) => professions.includes(profession)) ?? [],
  );
  const others = candidates.filter((candidate) => !neededPeople.includes(candidate));
  return shuffle([...neededPeople, ...others].slice(0, numberOfPeople));
}

function listNeededProfessions({ lawsuits, announcedVictoryAttempts }: GameState): Profession[][] {
  const kinds = announcedVictoryAttempts.map(({ kind }) => kind);
  const needed: Profession[][] = [];
  if (lawsuits.length > 0 || kinds.includes("wealth")) needed.push(["Lawyer"]);
  if (kinds.includes("sinister")) needed.push(["Thug", "Hitman"]);
  return needed;
}

export function decideProfessionalTerms({ profession, skill }: Professional): RequestedContract {
  const { baseWeeks, maximumExtraWeeks, readWeeklyPay } = professionTerms[profession];
  return {
    weeklyPay: readWeeklyPay(skill),
    numberOfWeeks: baseWeeks + pickWholeNumber(1, maximumExtraWeeks),
  };
}

function returnUnhiredProfessionals(gameState: GameState): void {
  for (const jobSeeker of gameState.jobSeekers) {
    if (jobSeeker.kind === "fighter") continue;
    gameState.professionals.push(identifyProfessional(jobSeeker));
  }
}

export function decideFighterTerms(fighter: Fighter): RequestedContract {
  const { strength, fitness, intelligence, aggression, skill } = fighter;
  const halfOfStats = Math.round((strength + fitness + intelligence + aggression + skill) / 2);
  return {
    weeklyPay: halfOfStats + pickWholeNumber(0, halfOfStats),
    numberOfWeeks: pickWholeNumber(7, 8),
  };
}
