import { readText } from "@/server/client-communications/read-text";
import type { Profession } from "@/shared-types/game/employee";
import type { Crime } from "@/shared-types/game/manager-office";
import {
  labLimits,
  type LabEdit,
  type LabEmployeeNumber,
  type LabFighterNumber,
  type LabManagerNumber,
} from "@/shared-types/manager-options-lab/lab-messages";

const idMaximumLength = 64;

const managerNumbers: LabManagerNumber[] = [
  "money",
  "actionPoints",
  "weeksInJail",
  "loanDebt",
  "loanWeeksOverdue",
];
const fighterNumbers: LabFighterNumber[] = [
  "strength",
  "fitness",
  "intelligence",
  "aggression",
  "skill",
  "publicity",
  "exhaustion",
  "weeksInjured",
  "contractWeeks",
];
const employeeNumbers: LabEmployeeNumber[] = ["skill", "contractWeeks", "weeklyPay"];
const professions: Profession[] = [
  "Lawyer",
  "Thug",
  "Drug Dealer",
  "Talent Scout",
  "Private Agent",
  "Hitman",
  "Promoter",
  "Trainer",
];
const crimes: Crime[] = [
  "assault-fighter",
  "dope-fighter",
  "poison-fighter",
  "murder-fighter",
  "sell-drugs",
];

// What a browser sent, or undefined unless all of it makes sense.
export function readLabEdit(value: unknown): LabEdit | undefined {
  if (typeof value !== "object" || value === null) return undefined;
  const sent: Partial<Record<string, unknown>> = value;

  function readId(name: string): string | undefined {
    return readText(sent[name], idMaximumLength);
  }

  function readNumber(name: string, limit: keyof typeof labLimits): number | undefined {
    const number = sent[name];
    const [least, most] = labLimits[limit];
    if (typeof number !== "number" || !Number.isInteger(number)) return undefined;
    return number >= least && number <= most ? number : undefined;
  }

  function readChoice<Choice extends string>(
    name: string,
    choices: readonly Choice[],
  ): Choice | undefined {
    return choices.find((choice) => choice === sent[name]);
  }

  switch (sent.kind) {
    case "set-week": {
      const weekNumber = readNumber("weekNumber", "weekNumber");
      return weekNumber === undefined ? undefined : { kind: sent.kind, weekNumber };
    }
    case "set-manager": {
      const managerId = readId("managerId");
      const field = readChoice("field", managerNumbers);
      if (managerId === undefined || field === undefined) return undefined;
      const number = readNumber("value", field);
      return number === undefined
        ? undefined
        : { kind: sent.kind, managerId, field, value: number };
    }
    case "set-given-up": {
      const managerId = readId("managerId");
      const { hasGivenUp } = sent;
      if (managerId === undefined || typeof hasGivenUp !== "boolean") return undefined;
      return { kind: sent.kind, managerId, hasGivenUp };
    }
    case "set-fighter": {
      const fighterId = readId("fighterId");
      const field = readChoice("field", fighterNumbers);
      if (fighterId === undefined || field === undefined) return undefined;
      const number = readNumber("value", field);
      return number === undefined
        ? undefined
        : { kind: sent.kind, fighterId, field, value: number };
    }
    case "set-fighter-dead": {
      const fighterId = readId("fighterId");
      const { isDead } = sent;
      if (fighterId === undefined || typeof isDead !== "boolean") return undefined;
      return { kind: sent.kind, fighterId, isDead };
    }
    case "set-fighter-manager": {
      const fighterId = readId("fighterId");
      const managerId = sent.managerId === null ? null : readId("managerId");
      if (fighterId === undefined || managerId === undefined) return undefined;
      return { kind: sent.kind, fighterId, managerId };
    }
    case "set-fighting": {
      const fighterId = readId("fighterId");
      const { isFighting } = sent;
      if (fighterId === undefined || typeof isFighting !== "boolean") return undefined;
      return { kind: sent.kind, fighterId, isFighting };
    }
    case "add-employee": {
      const managerId = readId("managerId");
      const profession = readChoice("profession", professions);
      const skill = readNumber("skill", "employeeSkill");
      if (managerId === undefined || profession === undefined || skill === undefined) {
        return undefined;
      }
      return { kind: sent.kind, managerId, profession, skill };
    }
    case "remove-employee": {
      const managerId = readId("managerId");
      const employeeId = readId("employeeId");
      if (managerId === undefined || employeeId === undefined) return undefined;
      return { kind: sent.kind, managerId, employeeId };
    }
    case "set-employee": {
      const managerId = readId("managerId");
      const employeeId = readId("employeeId");
      const field = readChoice("field", employeeNumbers);
      if (managerId === undefined || employeeId === undefined || field === undefined) {
        return undefined;
      }
      const number = readNumber("value", field === "skill" ? "employeeSkill" : field);
      return number === undefined
        ? undefined
        : { kind: sent.kind, managerId, employeeId, field, value: number };
    }
    case "add-job-seeker": {
      const profession = readChoice("profession", [...professions, "Fighter" as const]);
      const skill = readNumber("skill", "employeeSkill");
      if (profession === undefined || skill === undefined) return undefined;
      return { kind: sent.kind, profession, skill };
    }
    case "remove-job-seeker": {
      const jobSeekerId = readId("jobSeekerId");
      return jobSeekerId === undefined ? undefined : { kind: sent.kind, jobSeekerId };
    }
    case "add-lawsuit": {
      const prosecutorId = readId("prosecutorId");
      const accusedId = readId("accusedId");
      const weeksUntilTrial = readNumber("weeksUntilTrial", "weeksUntilTrial");
      if (prosecutorId === undefined || accusedId === undefined || weeksUntilTrial === undefined) {
        return undefined;
      }
      return { kind: sent.kind, prosecutorId, accusedId, weeksUntilTrial };
    }
    case "remove-lawsuit": {
      const lawsuitId = readId("lawsuitId");
      return lawsuitId === undefined ? undefined : { kind: sent.kind, lawsuitId };
    }
    case "add-evidence": {
      const holderId = readId("holderId");
      const accusedId = readId("accusedId");
      const crime = readChoice("crime", crimes);
      if (holderId === undefined || accusedId === undefined || crime === undefined) {
        return undefined;
      }
      return { kind: sent.kind, holderId, accusedId, crime };
    }
    case "learn-everything":
      return { kind: sent.kind };
    default:
      return undefined;
  }
}
