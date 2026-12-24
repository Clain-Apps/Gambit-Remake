import type { ActivityEntry } from "./activity";
import type { Employee, JobSeeker, Professional } from "./employee";
import type { FightMoney } from "./fight-money";
import type { FighterIdentity, FighterRecord, KnownFact } from "./fighter";
import type { Bet } from "./manager-command";
import type { Order } from "./order";
import type { PortraitName } from "./portrait";

export type RivalFactValues = {
  money: number;
  debt: number;
  employees: Professional[];
  fighters: FighterIdentity[];
  evidence: string[];
  recentActivity: string[];
};

export type RivalFactName = keyof RivalFactValues;

// A missing fact is unknown.
export type RivalFacts = {
  [FactName in RivalFactName]?: KnownFact<RivalFactValues[FactName]>;
};

export type RivalRecord = {
  id: string;
  name: string;
  portrait: PortraitName | null;
  hasGivenUp: boolean;
  facts: RivalFacts;
};

export type Crime =
  "assault-fighter" | "dope-fighter" | "poison-fighter" | "murder-fighter" | "sell-drugs";

// Proof of a rival's crime, good enough for court.
export type Evidence = {
  id: string;
  accusedId: string;
  accusedName: string;
  crime: Crime;
  weekNumber: number;
  description: string;
};

export type Loan = {
  debt: number;
  paidBackThisWeek: number;
  // A loan taken this week is excused from this week's minimum payment.
  isNew: boolean;
  weeksOverdue: number;
};

// One manager's private operation. Only ever sent to that manager.
export type ManagerOffice = {
  money: number;
  personalTime: { remaining: number; capacity: number };
  isInJail: boolean;
  // Weeks in jail after the current one.
  furtherWeeksInJail: number;
  hasGivenUp: boolean;
  bet: Bet | null;
  // Null until this week's fight is over.
  fightMoney: FightMoney | null;
  // Every fighter this manager has heard of, including their own.
  fighters: FighterRecord[];
  employees: Employee[];
  jobSeekers: JobSeeker[];
  rivals: RivalRecord[];
  evidence: Evidence[];
  loan: Loan | null;
  orders: Order[];
  activity: ActivityEntry[];
  hasEnoughFightersForTournament: boolean;
};
