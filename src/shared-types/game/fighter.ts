import type { Contract, RequestedContract } from "./contract";
import type { PortraitName } from "./portrait";

// What everybody can see of a fighter's strength and fitness. Both are steps from 0 to 4.
export type Physique = {
  // From skinny to huge.
  size: number;
  // From soft to all muscle.
  tone: number;
};

// The part of a fighter that is public.
export type FighterIdentity = {
  id: string;
  name: string;
  // Who they look like, which is the same for every player. A fighter painted with only one body gets
  // another portrait when training or an injury for good changes them. The others keep their head.
  portrait: PortraitName | null;
  physique: Physique;
};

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
  numberOfFights: number;
  numberOfWins: number;
  publicity: number;
  // Null when the fighter was found to have no manager.
  managerName: string | null;
};

export type FighterFactName = keyof FighterFactValues;

// A missing fact is unknown.
export type FighterFacts = {
  [FactName in FighterFactName]?: KnownFact<FighterFactValues[FactName]>;
};

// What one manager knows about one fighter.
export type FighterRecord = FighterIdentity & {
  isYours: boolean;
  isDead: boolean;
  facts: FighterFacts;
  // Only ever filled in for your own fighters.
  contract: Contract | null;
  // Filled in while the fighter is looking for a contract.
  requestedContract: RequestedContract | null;
};
