import type { AnyPortrait } from "./portrait";

// Someone an activity entry mentions, so the interface can open their record.
export type PersonReference = {
  kind: "fighter" | "manager" | "professional";
  id: string;
  name: string;
  portrait: AnyPortrait | null;
};

export type ActivityKind = "order" | "result" | "money" | "news" | "warning";

// Something that needs attention until it is dealt with or over.
export type ActivityAlert =
  | "contract-ending"
  | "personal-offer"
  | "lender-threat"
  | "lawsuit"
  | "being-followed"
  | "victory-attempt";

// One line in a manager's private record of the game.
export type ActivityEntry = {
  // Counts up from 1 for each manager, so it gives both identity and order.
  id: number;
  weekNumber: number;
  kind: ActivityKind;
  // A few words, short enough for a line on the phone.
  subject: string;
  // What it did to the manager's cash, when it did anything.
  moneyChange?: number;
  alert?: ActivityAlert;
  message: string;
  people: PersonReference[];
};
