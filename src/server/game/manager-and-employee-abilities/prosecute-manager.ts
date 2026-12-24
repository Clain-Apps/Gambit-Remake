import type { Crime, Evidence } from "@/shared-types/game/manager-office";
import { abilityDefinitions } from "@/shared-game-rules/ability-definitions";
import {
  calculateChanceOfGuilt,
  calculateSentence,
  professionsLostToJail,
} from "@/shared-game-rules/ability-outcomes";
import { calculateTotalSkill } from "@/shared-game-rules/find-people";
import { happensWithPercentage } from "../chance";
import type { GameState, Manager, ManagerOrder } from "../game-state";
import { identifyProfessional } from "../identify-people";
import { publishManagerNews } from "../publish-news";
import { recordActivity, referToManager } from "../record-activity";
import { findOrderingManager, findTargetManager } from "./order-participants";

// The lawsuit is public as soon as the week's news is out. The trial is at the end of the week.
export function fileLawsuit(gameState: GameState, order: ManagerOrder): void {
  const accused = findTargetManager(gameState, order);
  publishManagerNews(
    gameState,
    "manager-prosecuted",
    `${accused.name} taken to court`,
    `${findOrderingManager(gameState, order).name} has filed a lawsuit against ${accused.name}.`,
  );
}

export function prosecuteManager(gameState: GameState, order: ManagerOrder): void {
  const prosecutor = findOrderingManager(gameState, order);
  const accused = findTargetManager(gameState, order);
  const evidence = prosecutor.evidence.filter(({ id }) => order.evidenceIds.includes(id));
  prosecutor.evidence = prosecutor.evidence.filter((item) => !evidence.includes(item));

  const { provenCrimes, fineShare, weeksInJail } = holdTrial(prosecutor, accused, evidence);
  if (provenCrimes.length === 0) {
    recordActivity(gameState, prosecutor, {
      kind: "result",
      subject: "Case lost",
      message: `The case against ${accused.name} failed. The evidence has been used up.`,
      people: [referToManager(accused)],
    });
    recordActivity(gameState, accused, {
      kind: "result",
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
    subject: `${accused.name} guilty`,
    moneyChange: fine,
    message: `${accused.name} was found guilty (${crimeList}). You were awarded their fine of $${fine}. The evidence has been used up.`,
    people: [referToManager(accused)],
  });
  recordActivity(gameState, accused, {
    kind: "warning",
    subject: "Found guilty",
    moneyChange: -fine,
    message: `${prosecutor.name} took you to court and you were found guilty (${crimeList}). You were sentenced to a fine of $${fine}${sentence}.${lostStaff.length > 0 ? ` These employees left you: ${lostStaff.join(", ")}.` : ""}`,
    people: [referToManager(prosecutor)],
  });
}

// Each piece of evidence is tried separately.
function holdTrial(prosecutor: Manager, accused: Manager, evidence: Evidence[]) {
  const chanceOfGuilt = calculateChanceOfGuilt(
    calculateTotalSkill(prosecutor.employees, "Lawyer"),
    calculateTotalSkill(accused.employees, "Lawyer"),
  );
  const provenCrimes = evidence
    .map(({ crime }): Crime => crime)
    .filter(() => happensWithPercentage(chanceOfGuilt));
  return { provenCrimes, ...calculateSentence(provenCrimes) };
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
