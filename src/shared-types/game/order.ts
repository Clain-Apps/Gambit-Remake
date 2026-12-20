export type AbilityName =
  | "research-fighter"
  | "train-fighter"
  | "promote-fighter"
  | "guard-fighter"
  | "dope-fighter"
  | "take-a-dive"
  | "assault-fighter"
  | "poison-fighter"
  | "murder-fighter"
  | "do-surveillance"
  | "investigate-manager"
  | "prosecute-manager"
  | "sell-drugs"
  | "offer-contract"
  | "wealth-victory"
  | "sinister-victory"
  | "domination-victory"
  | "give-up";

// What a manager fills in before giving an order.
export type OrderDraft = {
  abilityName: AbilityName;
  // The manager's own id, or one of their employees.
  performerId: string;
  targetId: string | null;
  // Only for a contract offer.
  weeklyPay: number | null;
  // Only for a prosecution.
  evidenceIds: string[];
};

// An order the server accepted this week.
export type Order = OrderDraft & {
  id: string;
  performerName: string;
  targetName: string | null;
  isResolved: boolean;
};
