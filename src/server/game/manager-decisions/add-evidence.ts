import { explainAddedEvidenceBlock } from "@/shared-game-rules/explain-order-block";
import type { ManagerDecision } from "@/shared-types/game/manager-command";
import { createPlayerGameView } from "../create-player-game-view";
import { findManager } from "../find-in-game";
import type { GameState, Manager } from "../game-state";
import { recordActivity, referToManager } from "../record-activity";

// Moves evidence from the manager's own file into a lawsuit that is waiting for its trial.
export function addEvidence(
  gameState: GameState,
  manager: Manager,
  decision: Extract<ManagerDecision, { kind: "add-evidence" }>,
): string | null {
  const block = explainAddedEvidenceBlock(createPlayerGameView(gameState, manager.id), decision);
  if (block !== null) return block.reason;

  const lawsuit = gameState.lawsuits.find(({ id }) => id === decision.lawsuitId);
  const accused = findManager(gameState, lawsuit?.accusedId ?? null);
  if (lawsuit === undefined || accused === undefined) return "That lawsuit is over.";

  const added = manager.evidence.filter(({ id }) => decision.evidenceIds.includes(id));
  manager.evidence = manager.evidence.filter((item) => !added.includes(item));
  lawsuit.evidence.push(...added);
  recordActivity(gameState, manager, {
    kind: "result",
    topic: "prosecute-manager",
    subject: `Evidence added: ${accused.name}`,
    message: `Your lawsuit against ${accused.name} now has ${lawsuit.evidence.length} pieces of evidence. The trial is at the end of week ${lawsuit.trialWeek}.`,
    people: [referToManager(accused)],
  });
  return null;
}
