import { weeksUntilTrial } from "@/shared-game-rules/ability-outcomes";
import type { GameState, ManagerOrder } from "../game-state";
import { publishManagerNews } from "../publish-news";
import { recordActivity, referToManager } from "../record-activity";
import { findOrderingManager, findTargetManager } from "./order-participants";

// Files the lawsuit, which everybody hears about. The trial is some weeks later: see hold-trials.ts.
export function prosecuteManager(gameState: GameState, order: ManagerOrder): void {
  const prosecutor = findOrderingManager(gameState, order);
  const accused = findTargetManager(gameState, order);
  const trialWeek = gameState.weekNumber + weeksUntilTrial;
  const isAlreadyInCourt = gameState.lawsuits.some((lawsuit) =>
    [lawsuit.prosecutorId, lawsuit.accusedId].includes(prosecutor.id),
  );
  if (isAlreadyInCourt) {
    recordActivity(gameState, prosecutor, {
      kind: "result",
      topic: "prosecute-manager",
      subject: "Lawsuit not filed",
      message: `Your lawyers are tied up in a court case, so nothing was filed against ${accused.name}. You keep the evidence.`,
      people: [referToManager(accused)],
    });
    return;
  }
  gameState.lawsuits.push({
    id: order.id,
    prosecutorId: prosecutor.id,
    accusedId: accused.id,
    trialWeek,
    evidence: prosecutor.evidence.filter(({ id }) => order.evidenceIds.includes(id)),
  });
  prosecutor.evidence = prosecutor.evidence.filter(({ id }) => !order.evidenceIds.includes(id));

  recordActivity(gameState, prosecutor, {
    kind: "result",
    topic: "prosecute-manager",
    subject: `Lawsuit: ${accused.name}`,
    message: `Your lawsuit against ${accused.name} goes to trial at the end of week ${trialWeek}. Until then you can add more evidence to it in your evidence file.`,
    people: [referToManager(accused)],
  });
  recordActivity(gameState, accused, {
    kind: "warning",
    topic: "prosecute-manager",
    subject: `Sued by ${prosecutor.name}`,
    alert: "lawsuit",
    message: `${prosecutor.name} has filed a lawsuit against you. The trial is at the end of week ${trialWeek}, and they can add evidence until then. The lawyers you employ that week defend you.`,
    people: [referToManager(prosecutor)],
  });
  publishManagerNews(
    gameState,
    "manager-prosecuted",
    `${accused.name} taken to court`,
    `${prosecutor.name} has filed a lawsuit against ${accused.name}. The trial is in week ${trialWeek}.`,
  );
}
