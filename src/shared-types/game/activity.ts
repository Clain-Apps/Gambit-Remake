import type { AbilityName } from "./order";
import type { AnyPortrait } from "./portrait";

// Someone an activity entry mentions, so the interface can open their record.
export type PersonReference = {
  kind: "fighter" | "manager" | "professional";
  id: string;
  name: string;
  portrait: AnyPortrait | null;
};

export type ActivityKind = "order" | "result" | "money" | "news" | "warning";

// What a message is about, which its icon shows.
export type ActivityTopic =
  | AbilityName
  | "bet"
  | "court"
  | "fight"
  | "injury"
  | "jail"
  | "loan"
  | "news"
  | "victory"
  | "wages";

// Something that needs attention. phone-subjects.ts says how badly.
export type ActivityAlert =
  | "contract-ending"
  | "staff-contract-ending"
  | "personal-offer"
  | "lender-threat"
  | "lender-violence"
  | "lawsuit"
  | "being-followed"
  | "victory-attempt";

// One line in a manager's private record of the game.
export type ActivityEntry = {
  // Counts up from 1 for each manager, so it gives both identity and order.
  id: number;
  weekNumber: number;
  kind: ActivityKind;
  topic: ActivityTopic;
  // The manager has opened it on their phone.
  isRead: boolean;
  // A few words, short enough for a line on the phone.
  subject: string;
  // What it did to the manager's cash, when it did anything.
  moneyChange?: number;
  alert?: ActivityAlert;
  message: string;
  people: PersonReference[];
};
