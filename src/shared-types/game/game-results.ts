import type { FighterIdentity } from "./fighter";
import type { ManagerIdentity } from "./win-conditions";

// How one manager was really doing when the game ended.
export type ManagerResult = ManagerIdentity & {
  hasGivenUp: boolean;
  money: number;
  debt: number;
  // What a Wealth Victory is decided by, besides money.
  lawyerSkill: number;
  // What a Sinister Victory is decided by.
  strength: number;
  numberOfFighters: number;
};

export type FighterResult = FighterIdentity & {
  // Null when nobody had them under contract.
  managerId: string | null;
  strength: number;
  fitness: number;
  intelligence: number;
  aggression: number;
  publicity: number;
  numberOfFights: number;
  numberOfWins: number;
  isDead: boolean;
};

// Everything that was hidden during the game. Only sent once it is over, and the same for everybody.
export type GameResults = {
  // From the winner down.
  managers: ManagerResult[];
  // In the order of their managers, and then the fighters nobody had.
  fighters: FighterResult[];
};
