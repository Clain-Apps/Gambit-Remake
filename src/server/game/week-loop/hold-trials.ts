import { abilityDefinitions } from "@/shared-game-rules/ability-definitions";
import {
  calculateChanceOfGuilt,
  calculateSentence,
  professionsLostToJail,
} from "@/shared-game-rules/ability-outcomes";
import { calculateTotalSkill } from "@/shared-game-rules/find-people";
import type { CourtCase, CourtSide } from "@/shared-types/game/court-case";
import type { Crime } from "@/shared-types/game/manager-office";
import { happensWithPercentage } from "../chance";
import { findManager } from "../find-in-game";
import type { GameState, Lawsuit, Manager } from "../game-state";
import { identifyManager } from "../identify-manager";
import { identifyProfessional } from "../identify-people";
import { recordActivity, referToManager } from "../record-activity";

// The trials that are due at the end of this week, in the order the lawsuits were filed. Each is decided
// here, and takes effect only when everybody has watched it: see run-court-cases-stage.ts.
export function listDueLawsuits({ lawsuits, weekNumber }: GameState): Lawsuit[] {
  return lawsuits.filter(({ trialWeek }) => trialWeek <= weekNumber);
}

export type Trial = { courtCase: CourtCase; deliverVerdict(): void };

// Each piece of evidence is tried separately. Null when one of the two has left the game.
export function decideTrial(gameState: GameState, lawsuit: Lawsuit): Trial | null {
  const prosecutor = findManager(gameState, lawsuit.prosecutorId);
  const accused = findManager(gameState, lawsuit.accusedId);
  if (prosecutor === undefined || accused === undefined) return null;

  const chanceOfGuilt = calculateChanceOfGuilt(
    calculateTotalSkill(prosecutor.employees, "Lawyer"),
    calculateTotalSkill(accused.employees, "Lawyer"),
  );
  const charges = lawsuit.evidence.map(({ crime }) => ({
    crime,
    isProven: happensWithPercentage(chanceOfGuilt),
  }));
  const courtCase: CourtCase = {
    id: lawsuit.id,
    prosecution: describeSide(prosecutor),
    defence: describeSide(accused),
    charges,
  };

  return {
    courtCase,
    deliverVerdict() {
      gameState.lawsuits = gameState.lawsuits.filter((waiting) => waiting !== lawsuit);
      const provenCrimes = charges.filter(({ isProven }) => isProven).map(({ crime }) => crime);
      deliverVerdict(gameState, prosecutor, accused, provenCrimes);
    },
  };
}

function describeSide(manager: Manager): CourtSide {
  return {
    manager: identifyManager(manager),
    lawyers: manager.employees
      .filter(({ profession }) => profession === "Lawyer")
      .map(({ id, name, portrait }) => ({ id, name, portrait })),
  };
}

function deliverVerdict(
  gameState: GameState,
  prosecutor: Manager,
  accused: Manager,
  provenCrimes: Crime[],
): void {
  const { fineShare, weeksInJail } = calculateSentence(provenCrimes);
  const isGuilty = provenCrimes.length > 0;
  (isGuilty ? prosecutor : accused).record.casesWon += 1;
  (isGuilty ? accused : prosecutor).record.casesLost += 1;
  if (!isGuilty) {
    recordActivity(gameState, prosecutor, {
      kind: "result",
      topic: "court",
      subject: "Case lost",
      message: `The case against ${accused.name} failed. The evidence has been used up.`,
      people: [referToManager(accused)],
    });
    recordActivity(gameState, accused, {
      kind: "result",
      topic: "court",
      subject: "Cleared in court",
      message: `${prosecutor.name} took you to court and lost.`,
      people: [referToManager(prosecutor)],
    });
    return;
  }

  // Somebody with no money has nothing to pay the fine with.
  const fine = Math.max(0, Math.round(accused.money * fineShare));
  accused.money -= fine;
  prosecutor.money += fine;
  const lostStaff = weeksInJail > 0 ? sendToJail(gameState, accused, weeksInJail) : [];

  const crimeList = provenCrimes.map((crime) => abilityDefinitions[crime].label).join(", ");
  const sentence = weeksInJail > 0 ? ` and ${describeWeeks(weeksInJail)} in jail` : "";
  recordActivity(gameState, prosecutor, {
    kind: "money",
    topic: "court",
    subject: `${accused.name} guilty`,
    moneyChange: fine,
    message: `${accused.name} was found guilty (${crimeList}). You were awarded their fine of $${fine}. The evidence has been used up.`,
    people: [referToManager(accused)],
  });
  recordActivity(gameState, accused, {
    kind: "warning",
    topic: "court",
    subject: "Found guilty",
    moneyChange: -fine,
    message: `${prosecutor.name} took you to court and you were found guilty (${crimeList}). You were sentenced to a fine of $${fine}${sentence}.${lostStaff.length > 0 ? ` These employees left you: ${lostStaff.join(", ")}.` : ""}`,
    people: [referToManager(prosecutor)],
  });
}

// The sentence starts next week. Returns the employees who left.
function sendToJail(gameState: GameState, accused: Manager, weeksInJail: number): string[] {
  accused.furtherWeeksInJail = Math.max(accused.furtherWeeksInJail, weeksInJail);
  const lostEmployees = accused.employees.filter(({ profession }) =>
    professionsLostToJail.includes(profession),
  );
  accused.employees = accused.employees.filter((employee) => !lostEmployees.includes(employee));
  gameState.professionals.push(...lostEmployees.map(identifyProfessional));
  return lostEmployees.map(({ name, profession }) => `${name} (${profession})`);
}

function describeWeeks(numberOfWeeks: number): string {
  return numberOfWeeks === 1 ? "1 week" : `${numberOfWeeks} weeks`;
}
