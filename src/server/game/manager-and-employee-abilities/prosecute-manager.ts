import type { Crime, Evidence } from "@/shared-types/game/manager-office";
import type { Profession } from "@/shared-types/game/employee";
import { abilityDefinitions } from "@/shared-game-rules/ability-definitions";
import { happensWithPercentage } from "../chance";
import { calculateTotalSkill } from "../find-in-game";
import type { GameState, Manager, ManagerOrder } from "../game-state";
import { publishNews } from "../publish-news";
import { recordActivity, referToManager } from "../record-activity";
import { findOrderingManager, findTargetManager } from "./order-participants";

const crimeSeverity: Record<Crime, number> = {
  "dope-fighter": 0.8,
  "assault-fighter": 1,
  "sell-drugs": 1,
  "poison-fighter": 1.2,
  "murder-fighter": 1.5,
};
const baseFineShare = 0.15;
const baseWeeksInJail = 0.4;
const baseChanceOfGuilt = 50;
const chanceOfGuiltPerLawyerSkill = 30;
const professionsLostToJail: Profession[] = ["Drug Dealer", "Hitman", "Thug"];

// The lawsuit is public as soon as the week's news is out. The trial is at the end of the week.
export function fileLawsuit(gameState: GameState, order: ManagerOrder): void {
  const accused = findTargetManager(gameState, order);
  publishNews(
    gameState,
    "Lawsuit filed",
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

// Each piece of evidence is tried separately, and each guilty verdict after the first counts for less.
function holdTrial(prosecutor: Manager, accused: Manager, evidence: Evidence[]) {
  const chanceOfGuilt =
    baseChanceOfGuilt +
    chanceOfGuiltPerLawyerSkill *
      (calculateTotalSkill(prosecutor.employees, "Lawyer") -
        calculateTotalSkill(accused.employees, "Lawyer"));
  const provenCrimes: Crime[] = [];
  let fineShare = 0;
  let sentence = 0;

  for (const { crime } of evidence) {
    if (!happensWithPercentage(chanceOfGuilt)) continue;
    const earlierVerdicts = provenCrimes.length;
    fineShare += (baseFineShare * crimeSeverity[crime]) / (1 + earlierVerdicts);
    sentence += (baseWeeksInJail * crimeSeverity[crime]) / (1 + earlierVerdicts / 2);
    provenCrimes.push(crime);
  }
  return { provenCrimes, fineShare, weeksInJail: Math.round(sentence) };
}

// The sentence starts next week. Returns the employees who left.
function sendToJail(gameState: GameState, accused: Manager, weeksInJail: number): string[] {
  accused.furtherWeeksInJail = Math.max(accused.furtherWeeksInJail, weeksInJail);
  const lostEmployees = accused.employees.filter(({ profession }) =>
    professionsLostToJail.includes(profession),
  );
  accused.employees = accused.employees.filter((employee) => !lostEmployees.includes(employee));
  gameState.professionals.push(
    ...lostEmployees.map(({ id, name, portrait, profession, skill }) => ({
      id,
      name,
      portrait,
      profession,
      skill,
    })),
  );
  return lostEmployees.map(({ name, profession }) => `${name} (${profession})`);
}

function describeWeeks(numberOfWeeks: number): string {
  return numberOfWeeks === 1 ? "1 week" : `${numberOfWeeks} weeks`;
}
