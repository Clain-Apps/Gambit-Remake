import type { Profession } from "./employee";
import type { FighterIdentity } from "./fighter";
import type { GameMode } from "./game-mode";
import type { AbilityName } from "./order";
import type { ManagerIdentity } from "./win-conditions";

// Where one manager stood at the end of a week.
export type WeekSnapshot = {
  weekNumber: number;
  money: number;
  debt: number;
  fighters: number;
  staff: number;
};

// What one manager has been through, added up as the game goes. Secret until it ends.
export type ManagerRecord = {
  // The oldest week first. Week 0 is how they started.
  history: WeekSnapshot[];
  // By fighters of theirs.
  fightsWon: number;
  // What those wins earned them, with their cut of other people's bets.
  prizeMoney: number;
  betsPlaced: number;
  betsWon: number;
  amountStaked: number;
  // Everything bets paid back, less everything staked.
  bettingProfit: number;
  wagesPaid: number;
  orderCounts: Partial<Record<AbilityName, number>>;
  casesWon: number;
  casesLost: number;
  weeksInJail: number;
  // Each injury to a fighter of theirs.
  injuries: number;
  fightersLost: number;
};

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
  staff: { id: string; name: string; profession: Profession; skill: number }[];
  record: ManagerRecord;
};

export type FighterResult = FighterIdentity & {
  // Null when nobody had them under contract.
  managerId: string | null;
  strength: number;
  fitness: number;
  intelligence: number;
  aggression: number;
  skill: number;
  publicity: number;
  numberOfFights: number;
  numberOfWins: number;
  isDead: boolean;
};

// Everything that was hidden during the game. Only sent once it is over, and the same for everybody.
export type GameResults = {
  gameMode: GameMode;
  // From the winner down.
  managers: ManagerResult[];
  // In the order of their managers, and then the fighters nobody had.
  fighters: FighterResult[];
};
