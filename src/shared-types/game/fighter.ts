import type { Contract, RequestedContract } from "./contract";
import type { FighterLook } from "./fighter-look";

// The part of a fighter that is public.
export type FighterIdentity = {
  id: string;
  name: string;
  // The same for every player.
  portrait: FighterLook | null;
};

// Everybody knows how famous a fighter is.
export type RankedFighter = FighterIdentity & { publicity: number };

// Something a manager learned, and the week they learned it. It may have changed since.
export type KnownFact<Value> = {
  value: Value;
  observedInWeek: number;
};

export type FighterFactValues = {
  strength: number;
  fitness: number;
  intelligence: number;
  aggression: number;
  skill: number;
  numberOfFights: number;
  numberOfWins: number;
  // Null when the fighter was found to have no manager.
  managerName: string | null;
};

export type FighterFactName = keyof FighterFactValues;

// The numbers that make up a fighter's record. Everybody sees publicity, and the rest has to be found
// out.
export type LearnableStatName = Exclude<FighterFactName, "managerName"> | "publicity";

// A missing fact is unknown.
export type FighterFacts = {
  [FactName in FighterFactName]?: KnownFact<FighterFactValues[FactName]>;
};

// What training has done to a fighter for the coming weeks. See training-rules.ts.
export type FighterShape = {
  exhaustion: number;
  // Null when they have no injury from training.
  injuredUntilWeek: number | null;
};

// What one manager knows about one fighter.
export type FighterRecord = RankedFighter & {
  isYours: boolean;
  isDead: boolean;
  facts: FighterFacts;
  // Both are only ever filled in for your own fighters.
  contract: Contract | null;
  shape: FighterShape | null;
  // Filled in while the fighter is looking for a contract.
  requestedContract: RequestedContract | null;
};
