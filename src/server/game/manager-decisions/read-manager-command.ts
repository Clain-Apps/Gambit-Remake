import { abilityNames } from "@/shared-game-rules/ability-definitions";
import { betSizes } from "@/shared-game-rules/betting-rules";
import type { ManagerCommand, ManagerDecision } from "@/shared-types/game/manager-command";
import type { OrderDraft } from "@/shared-types/game/order";

const idMaximumLength = 64;
const maximumEvidencePerOrder = 100;

// A browser can send anything. This returns a command of the right shape, or undefined. Whether the
// command is allowed is decided later. Who sent it is never read from the command.
export function readManagerCommand(value: unknown): ManagerCommand | undefined {
  if (!isRecord(value)) return undefined;
  const { requestId, weekNumber } = value;
  const decision = readDecision(value.decision);
  if (!isId(requestId) || typeof weekNumber !== "number" || decision === undefined) {
    return undefined;
  }
  return { requestId, weekNumber, decision };
}

function readDecision(value: unknown): ManagerDecision | undefined {
  if (!isRecord(value)) return undefined;
  switch (value.kind) {
    case "place-bet": {
      const size = betSizes.find((betSize) => betSize === value.size);
      if (!isId(value.fighterId) || size === undefined) return undefined;
      return { kind: "place-bet", fighterId: value.fighterId, size };
    }
    case "remove-bet":
      return { kind: "remove-bet" };
    case "read-message":
      if (typeof value.messageId !== "number") return undefined;
      return { kind: "read-message", messageId: value.messageId };
    case "borrow-money":
    case "repay-loan":
      if (typeof value.amount !== "number") return undefined;
      return { kind: value.kind, amount: value.amount };
    case "give-order": {
      const order = readOrder(value.order);
      return order && { kind: "give-order", order };
    }
    case "accept-personal-offer":
      if (!isId(value.professionalId)) return undefined;
      return { kind: value.kind, professionalId: value.professionalId };
    case "add-evidence": {
      const evidenceIds = readEvidenceIds(value.evidenceIds);
      if (!isId(value.lawsuitId) || evidenceIds === undefined) return undefined;
      return { kind: "add-evidence", lawsuitId: value.lawsuitId, evidenceIds };
    }
    default:
      return undefined;
  }
}

function readOrder(value: unknown): OrderDraft | undefined {
  if (!isRecord(value)) return undefined;
  const { performerId, targetId, weeklyPay } = value;
  const evidenceIds = readEvidenceIds(value.evidenceIds);
  const abilityName = abilityNames.find((name) => name === value.abilityName);
  if (abilityName === undefined || !isId(performerId)) return undefined;
  if (targetId !== null && !isId(targetId)) return undefined;
  if (weeklyPay !== null && typeof weeklyPay !== "number") return undefined;
  if (evidenceIds === undefined) return undefined;
  return { abilityName, performerId, targetId, weeklyPay, evidenceIds };
}

function readEvidenceIds(value: unknown): string[] | undefined {
  if (!Array.isArray(value) || value.length > maximumEvidencePerOrder) return undefined;
  return value.every(isId) ? value : undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isId(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && value.length <= idMaximumLength;
}
