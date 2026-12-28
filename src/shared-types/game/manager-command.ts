import type { OrderDraft } from "./order";

export type BetSize = "small" | "medium" | "large";

export type Bet = {
  fighterId: string;
  size: BetSize;
};

export type ManagerDecision =
  | ({ kind: "place-bet" } & Bet)
  | { kind: "remove-bet" }
  // Opening a message on the phone.
  | { kind: "read-message"; messageId: number }
  | { kind: "give-order"; order: OrderDraft }
  // More evidence for a lawsuit that is waiting for its trial.
  | { kind: "add-evidence"; lawsuitId: string; evidenceIds: string[] }
  | { kind: "accept-personal-offer"; professionalId: string }
  | { kind: "borrow-money"; amount: number }
  | { kind: "repay-loan"; amount: number };

export type ManagerCommand = {
  // Repeated when the same decision is sent again, so that it is only carried out once.
  requestId: string;
  // The week the manager was looking at, so a late command is never applied to a new week.
  weekNumber: number;
  decision: ManagerDecision;
};

export type CommandAnswer = { isAccepted: true } | { isAccepted: false; reason: string };
