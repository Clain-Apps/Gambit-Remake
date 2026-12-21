import type { PortraitName } from "./portrait";

// Someone an activity entry mentions, so the interface can open their record.
export type PersonReference = {
  kind: "fighter" | "manager" | "professional";
  id: string;
  name: string;
  portrait: PortraitName | null;
};

export type ActivityKind = "order" | "result" | "money" | "news" | "warning";

// One line in a manager's private record of the game.
export type ActivityEntry = {
  // Counts up from 1 for each manager, so it gives both identity and order.
  id: number;
  weekNumber: number;
  kind: ActivityKind;
  message: string;
  people: PersonReference[];
};
