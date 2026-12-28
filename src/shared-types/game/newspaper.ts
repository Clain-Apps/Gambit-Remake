import type { FighterIdentity } from "./fighter";

// What can happen to a fighter before the fight. The most important comes first, because it makes the
// headline when several things happened to the same fighter.
export const fighterNewsEvents = [
  "fighter-murdered",
  "fighter-died-from-poison",
  "fighter-died-of-overdose",
  "fighter-assaulted",
  "fighter-hurt-in-training",
  "fighter-hallucinating",
  "fighter-sick",
  "guarded-from-murder",
  "guarded-from-poison",
  "guarded-from-assault",
  "fighter-doped",
  "fighter-trained",
] as const;

export type FighterNewsEvent = (typeof fighterNewsEvents)[number];

export type ManagerNewsEvent =
  | "manager-prosecuted"
  | "court-case-due"
  | "manager-retired"
  | "victory-attempt-announced"
  | "victory-attempt-failed"
  | "tournament-called-off";

export type FightNewsEvent = "battle-royale-announced" | "fight-promoted";

export type NewsEvent = FighterNewsEvent | ManagerNewsEvent | FightNewsEvent;

export type NewsReport = {
  event: NewsEvent;
  message: string;
};

// One newspaper, about one fighter, or one piece of news about a manager or a coming fight.
export type Newspaper = {
  id: string;
  headline: string;
  // Null when it is not about a fighter.
  fighter: FighterIdentity | null;
  reports: NewsReport[];
};
