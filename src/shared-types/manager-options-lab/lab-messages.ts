import type { Profession } from "../game/employee";
import type { CommandAnswer, ManagerCommand } from "../game/manager-command";
import type { Crime } from "../game/manager-office";
import type { PlayerGameView, WeekStage } from "../game/player-game-view";

// The least and the most that each number in the lab can be set to.
export const labLimits = {
  opponentCount: [1, 3],
  weekNumber: [1, 999],
  money: [0, 1_000_000],
  actionPoints: [0, 9],
  weeksInJail: [0, 20],
  loanDebt: [0, 100_000],
  loanWeeksOverdue: [0, 2],
  strength: [1, 10],
  fitness: [1, 10],
  intelligence: [1, 10],
  aggression: [1, 5],
  skill: [1, 15],
  publicity: [0, 1000],
  exhaustion: [0, 100],
  weeksInjured: [0, 20],
  contractWeeks: [0, 20],
  weeklyPay: [0, 10_000],
  employeeSkill: [1, 3],
  weeksUntilTrial: [0, 10],
} as const satisfies Record<string, readonly [number, number]>;

export type LabManagerNumber =
  "money" | "actionPoints" | "weeksInJail" | "loanDebt" | "loanWeeksOverdue";

export type LabFighterNumber =
  | "strength"
  | "fitness"
  | "intelligence"
  | "aggression"
  | "skill"
  | "publicity"
  | "exhaustion"
  | "weeksInjured"
  | "contractWeeks";

export type LabEmployeeNumber = "skill" | "contractWeeks" | "weeklyPay";

// One change to the lab's game.
export type LabEdit =
  | { kind: "set-week"; weekNumber: number }
  | { kind: "set-manager"; managerId: string; field: LabManagerNumber; value: number }
  | { kind: "set-given-up"; managerId: string; hasGivenUp: boolean }
  | { kind: "set-fighter"; fighterId: string; field: LabFighterNumber; value: number }
  | { kind: "set-fighter-dead"; fighterId: string; isDead: boolean }
  // Null sets them free.
  | { kind: "set-fighter-manager"; fighterId: string; managerId: string | null }
  | { kind: "set-fighting"; fighterId: string; isFighting: boolean }
  | { kind: "add-employee"; managerId: string; profession: Profession; skill: number }
  | { kind: "remove-employee"; managerId: string; employeeId: string }
  | {
      kind: "set-employee";
      managerId: string;
      employeeId: string;
      field: LabEmployeeNumber;
      value: number;
    }
  | { kind: "add-job-seeker"; profession: Profession | "Fighter"; skill: number }
  | { kind: "remove-job-seeker"; jobSeekerId: string }
  | { kind: "add-lawsuit"; prosecutorId: string; accusedId: string; weeksUntilTrial: number }
  | { kind: "remove-lawsuit"; lawsuitId: string }
  | { kind: "add-evidence"; holderId: string; accusedId: string; crime: Crime }
  // The controlled manager learns everything about every rival and fighter.
  | { kind: "learn-everything" };

export type LabManager = {
  id: string;
  name: string;
  // The one whose screen is shown. The others are opponents.
  isControlled: boolean;
  money: number;
  actionPoints: number;
  weeksInJail: number;
  loanDebt: number;
  loanWeeksOverdue: number;
  hasGivenUp: boolean;
  evidenceCount: number;
  employees: {
    id: string;
    name: string;
    profession: Profession;
    skill: number;
    contractWeeks: number;
    weeklyPay: number;
  }[];
};

export type LabFighter = Record<LabFighterNumber, number> & {
  id: string;
  name: string;
  managerId: string | null;
  isDead: boolean;
  isFighting: boolean;
};

// Everything the control panel shows.
export type LabState = {
  isInstant: boolean;
  weekNumber: number;
  weekStage: WeekStage;
  // Null before the first fight.
  lastFight: string | null;
  managers: LabManager[];
  fighters: LabFighter[];
  jobSeekers: { id: string; name: string; description: string }[];
  lawsuits: { id: string; description: string }[];
};

export type MessagesToLab = {
  restartLab: (opponentCount: number) => void;
  setLabInstant: (isInstant: boolean) => void;
  editLabGame: (edit: LabEdit) => void;
  setReady: (isReady: boolean, weekNumber: number) => void;
  sendManagerCommand: (command: ManagerCommand, onAnswer: (answer: CommandAnswer) => void) => void;
};

export type MessagesFromLab = {
  labUpdated: (gameView: PlayerGameView, labState: LabState) => void;
};
