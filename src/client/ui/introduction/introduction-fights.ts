import type { FightEntrant, FighterStats } from "@/fight-simulation/fight-state";
import { simulateFight } from "@/fight-simulation/simulate-fight";
import { findFighterLook } from "@/client/ui/in-game/fighter-art/find-fighter-look";
import { chooseBodyForStats } from "@/shared-game-rules/fighter-physique";
import type { FightRecording } from "@/shared-types/game/fight-recording";
import {
  blenderFighters,
  type BlenderFighter,
  type FighterLook,
} from "@/shared-types/game/fighter-look";

// The fights a newcomer learns on. They are the game's own simulation, and nothing in them is staged
// except which set-up is used: see createOpeningFight.

export type FactName = keyof FighterStats | "numberOfFights" | "numberOfWins";
export const factNames: FactName[] = [
  "strength",
  "fitness",
  "intelligence",
  "aggression",
  "skill",
  "numberOfFights",
  "numberOfWins",
];

export type LearnersFighter = {
  id: string;
  name: string;
  portrait: FighterLook;
  facts: Record<FactName, number>;
};
export type FightPair = [LearnersFighter, LearnersFighter];

// Nobody should wait long for their first answer.
const longestMilliseconds = 25_000;
const mostTries = 60;
const maximumSeconds = 60;

const sameBuild = { strength: 3, fitness: 3 };

// Two fighters of the same build, so there is nothing to see that would help.
export function createOpeningPair(): FightPair {
  const facts = {
    ...sameBuild,
    intelligence: 5,
    aggression: 5,
    skill: 3,
    numberOfFights: 9,
    numberOfWins: 4,
  };
  return [createFighter("moth", facts), createFighter("brawler", facts)];
}

// Whoever the player bets on turns out to be the slow-witted, hesitant one, and loses. The lesson is
// that a guess is worth nothing, and the screen afterwards says what they could have found out.
export function createOpeningFight(
  pair: FightPair,
  pickedId: string,
): { pair: FightPair; recording: FightRecording } {
  const [first, second] = pair.map((fighter) => ({
    ...fighter,
    facts:
      fighter.id === pickedId
        ? {
            ...sameBuild,
            intelligence: 2,
            aggression: 2,
            skill: 1,
            numberOfFights: 9,
            numberOfWins: 1,
          }
        : {
            ...sameBuild,
            intelligence: 8,
            aggression: 7,
            skill: 5,
            numberOfFights: 9,
            numberOfWins: 8,
          },
  }));
  const settledPair: FightPair = [first, second];
  return {
    pair: settledPair,
    recording: findFight(
      settledPair,
      ({ winnerId }) => winnerId !== null && winnerId !== pickedId,
      1,
    ),
  };
}

// One is better at everything, so research pays.
export function createResearchPair(): FightPair {
  return [
    createFighter("andre", {
      strength: 2,
      fitness: 2,
      intelligence: 4,
      aggression: 3,
      skill: 2,
      numberOfFights: 10,
      numberOfWins: 3,
    }),
    createFighter("bruce", {
      strength: 4,
      fitness: 4,
      intelligence: 7,
      aggression: 6,
      skill: 4,
      numberOfFights: 10,
      numberOfWins: 8,
    }),
  ];
}

// Any two fighters of the kind a real game starts with. They can be close, and then it is a gamble.
export function createPracticePair(readChance: () => number = Math.random): FightPair {
  function pickWholeNumber(lowest: number, highest: number): number {
    return lowest + Math.floor(readChance() * (highest - lowest + 1));
  }

  function createAnybody(character: BlenderFighter): LearnersFighter {
    const stats = {
      strength: pickWholeNumber(1, 4),
      fitness: pickWholeNumber(1, 4),
      intelligence: pickWholeNumber(1, 10),
      aggression: pickWholeNumber(2, 10),
      skill: pickWholeNumber(1, 5),
    };
    // From 0 for the worst to 1 for the best.
    const quality = (rateFighter(stats) - 4.5) / 21;
    const numberOfFights = pickWholeNumber(4, 12);
    const numberOfWins = Array.from({ length: numberOfFights }, readChance).filter(
      (chance) => chance < quality,
    ).length;
    return createFighter(character, { ...stats, numberOfFights, numberOfWins });
  }

  const first = pickWholeNumber(0, blenderFighters.length - 1);
  const second = (first + pickWholeNumber(1, blenderFighters.length - 1)) % blenderFighters.length;
  return [createAnybody(blenderFighters[first]), createAnybody(blenderFighters[second])];
}

// Weighed as a real game weighs them for their past fights.
export function rateFighter(stats: FighterStats): number {
  const { strength, fitness, aggression, intelligence, skill } = stats;
  return strength + fitness + aggression / 2 + intelligence + skill / 2;
}

// Chosen only for being short, never for who wins it.
export function createFairFight(
  pair: FightPair,
  firstSeed = Math.ceil(Math.random() * 1_000_000),
): FightRecording {
  return findFight(pair, () => true, firstSeed);
}

// The first fight that will do. When none is short enough, the shortest of those that are wanted.
function findFight(
  pair: FightPair,
  isWanted: (recording: FightRecording) => boolean,
  firstSeed: number,
): FightRecording {
  let shortest: FightRecording | undefined;
  let last: FightRecording | undefined;
  for (let seed = firstSeed; seed < firstSeed + mostTries; seed += 1) {
    const { recording } = simulateFight({
      seed,
      maximumSeconds,
      entrants: pair.map(createEntrant),
    });
    last = recording;
    if (!isWanted(recording)) continue;
    if (recording.durationMilliseconds <= longestMilliseconds) return recording;
    if (shortest === undefined || recording.durationMilliseconds < shortest.durationMilliseconds) {
      shortest = recording;
    }
  }
  return shortest ?? last!;
}

function createEntrant({ id, name, facts }: LearnersFighter): FightEntrant {
  const { strength, fitness, intelligence, aggression, skill } = facts;
  return {
    id,
    name,
    stats: { strength, fitness, intelligence, aggression, skill },
    exhaustion: 0,
    condition: {
      isInjured: false,
      wasAssaulted: false,
      isDoped: false,
      isSick: false,
      isHallucinating: false,
      isTakingADive: false,
    },
  };
}

function createFighter(
  character: BlenderFighter,
  facts: Record<FactName, number>,
): LearnersFighter {
  return {
    id: character,
    name: character[0].toUpperCase() + character.slice(1),
    portrait: {
      ...findFighterLook(character, null),
      generation: "blender-model",
      character,
      body: chooseBodyForStats(facts),
    },
    facts,
  };
}
