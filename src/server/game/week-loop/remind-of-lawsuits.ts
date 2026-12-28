import { abilityDefinitions } from "@/shared-game-rules/ability-definitions";
import { findManager } from "../find-in-game";
import type { GameState, Lawsuit, Manager } from "../game-state";
import { publishManagerNews } from "../publish-news";
import { recordActivity, referToManager } from "../record-activity";

// At the start of each week a lawsuit is waiting: both sides hear how long is left, and in the week of
// the trial everybody reads about it.
export function remindOfLawsuits(gameState: GameState): void {
  for (const lawsuit of gameState.lawsuits) {
    const prosecutor = findManager(gameState, lawsuit.prosecutorId);
    const accused = findManager(gameState, lawsuit.accusedId);
    if (prosecutor === undefined || accused === undefined) continue;
    remindBothSides(gameState, lawsuit, prosecutor, accused);
    if (lawsuit.trialWeek === gameState.weekNumber) {
      publishManagerNews(
        gameState,
        "court-case-due",
        `${accused.name} in court this week`,
        `${prosecutor.name}'s lawsuit against ${accused.name} is heard when this week's fight is over.`,
      );
    }
  }
}

function remindBothSides(
  gameState: GameState,
  { trialWeek, evidence }: Lawsuit,
  prosecutor: Manager,
  accused: Manager,
): void {
  const weeksLeft = trialWeek - gameState.weekNumber;
  const when =
    weeksLeft === 0 ? "this week" : weeksLeft === 1 ? "in 1 week" : `in ${weeksLeft} weeks`;
  const charges = evidence.map(({ crime }) => abilityDefinitions[crime].label).join(", ");

  recordActivity(gameState, accused, {
    kind: "warning",
    topic: "court",
    subject: `Court ${when}`,
    alert: "lawsuit",
    message: `${prosecutor.name}'s lawsuit against you is heard ${when}, after the fight. The charges: ${charges}. ${describeLawyers(accused)}`,
    people: [referToManager(prosecutor)],
  });
  recordActivity(gameState, prosecutor, {
    kind: "result",
    topic: "court",
    subject: `Case: court ${when}`,
    message: `Your case against ${accused.name} is heard ${when}, after the fight. The charges: ${charges}. ${describeLawyers(prosecutor)}`,
    people: [referToManager(accused)],
  });
}

function describeLawyers({ employees }: Manager): string {
  const names = employees
    .filter(({ profession }) => profession === "Lawyer")
    .map(({ name }) => name);
  return names.length === 0
    ? "You have no lawyer on it."
    : `Your lawyers on it: ${names.join(", ")}.`;
}
