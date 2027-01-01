import type { HookName } from "./hooks";

// What a browser reports of its own accord. The server takes nothing that is not on this list.
export const reportedSteps = [
  "introduction-started",
  "first-bet",
  "first-fight-watched",
  "lesson-answered",
  "researched",
  "second-bet",
  "second-fight-watched",
  "introduction-finished",
  "introduction-skipped",
  "practice-bet",
  "invite-opened",
  "invite-sent",
  "install-asked",
  "looked-away",
] as const;
export type ReportedStep = (typeof reportedSteps)[number];

// What the server sees for itself.
export type ObservedStep =
  | "arrived"
  | "named"
  | "invite-accepted"
  | "profile-saved"
  | "game-started"
  | "bet-placed"
  | "order-given"
  | "readied"
  | "game-finished";

export type JourneyStepName = ReportedStep | ObservedStep;

// The steps that lead from a link to knowing the game, in order, which the report counts.
export const stepsToKnowingTheGame: { step: JourneyStepName; label: string }[] = [
  { step: "arrived", label: "Opened Gambit" },
  { step: "introduction-started", label: "Started the introduction" },
  { step: "first-bet", label: "Bet blind" },
  { step: "first-fight-watched", label: "Watched the first fight" },
  { step: "researched", label: "Researched a fighter" },
  { step: "second-bet", label: "Made a judged bet" },
  { step: "introduction-finished", label: "Finished the introduction" },
  { step: "named", label: "Gave a name" },
  { step: "game-started", label: "Played a real game" },
  { step: "game-finished", label: "Finished a real game" },
];

export const screenKinds = ["phone", "computer"] as const;
export type ScreenKind = (typeof screenKinds)[number];
export const arrivals = ["invited", "by-themselves"] as const;
export type Arrival = (typeof arrivals)[number];

// One sitting in one tab, as the browser describes it when it connects.
export type VisitDescription = {
  id: string;
  screen: ScreenKind;
  arrival: Arrival;
  // Missing for whoever is not being drawn in, because they have played before.
  hook: HookName | null;
  isInstalledApp: boolean;
};

export type MessagesToJourney = {
  recordStep: (step: ReportedStep, detail: string | null) => void;
  // Holds from now on. The browser remembers it for the next time.
  allowRecording: (isAllowed: boolean) => void;
};
