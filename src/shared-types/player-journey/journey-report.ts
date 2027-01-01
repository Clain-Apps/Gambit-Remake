import type { JourneyStepName } from "./journey-steps";

// How far one group of newcomers got. Everything here is counts and averages: no report names anybody.
export type GroupProgress = {
  label: string;
  visits: number;
  steps: {
    step: JourneyStepName;
    label: string;
    // How many of the group took it.
    visits: number;
    // From opening Gambit, for those who took it. Null when nobody did.
    medianSeconds: number | null;
  }[];
};

export type Tally = { label: string; count: number }[];

export type JourneyReport = {
  days: number;
  everybody: GroupProgress;
  byHook: GroupProgress[];
  byArrival: GroupProgress[];
  byScreen: GroupProgress[];
  // People, rather than visits.
  kindsOfPlayers: Tally;
  // What newcomers said would have helped them.
  lessonAnswers: Tally;
  // What is done in real games, most often first.
  orders: Tally;
  betSizes: Tally;
  medianSecondsAway: number | null;
};
