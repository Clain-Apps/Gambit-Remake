import { hookNames, hooks } from "@/shared-types/player-journey/hooks";
import type {
  GroupProgress,
  JourneyReport,
  Tally,
} from "@/shared-types/player-journey/journey-report";
import {
  arrivals,
  screenKinds,
  stepsToKnowingTheGame,
  type JourneyStepName,
} from "@/shared-types/player-journey/journey-steps";
import type { RecordedVisit } from "./journey-records";

// This many finished games make somebody a regular.
const gamesOfRegular = 3;

// Adds up what was recorded into what can be acted on: where newcomers stop, which hook and way in do
// better, and what kinds of players there are.
export function buildJourneyReport(visits: RecordedVisit[], days: number): JourneyReport {
  const newcomers = visits.filter(({ isNewcomer }) => isNewcomer);
  return {
    days,
    everybody: measureProgress("Everybody new", newcomers),
    byHook: hookNames.map((name) =>
      measureProgress(
        hooks[name].headline,
        newcomers.filter(({ hook }) => hook === name),
      ),
    ),
    byArrival: arrivals.map((name) =>
      measureProgress(
        name === "invited" ? "Invited by a friend" : "By themselves",
        newcomers.filter(({ arrival }) => arrival === name),
      ),
    ),
    byScreen: screenKinds.map((name) =>
      measureProgress(
        name === "phone" ? "On a phone" : "On a computer",
        newcomers.filter(({ screen }) => screen === name),
      ),
    ),
    kindsOfPlayers: countKindsOfPlayers(visits),
    lessonAnswers: tallyDetails(visits, "lesson-answered"),
    orders: tallyDetails(visits, "order-given"),
    betSizes: tallyDetails(visits, "bet-placed"),
    medianSecondsAway: readMedian(
      readDetails(visits, "looked-away").map((detail) => Number.parseInt(detail, 10)),
    ),
  };
}

function measureProgress(label: string, visits: RecordedVisit[]): GroupProgress {
  return {
    label,
    visits: visits.length,
    steps: stepsToKnowingTheGame.map(({ step, label: stepLabel }) => {
      const secondsTaken = visits.flatMap(({ steps }) => {
        const taken = steps.find((other) => other.step === step);
        return taken === undefined
          ? []
          : [(taken.takenAt.getTime() - steps[0].takenAt.getTime()) / 1000];
      });
      return {
        step,
        label: stepLabel,
        visits: secondsTaken.length,
        medianSeconds: readMedian(secondsTaken),
      };
    }),
  };
}

function countKindsOfPlayers(visits: RecordedVisit[]): Tally {
  const stepsByPlayer = new Map<string, JourneyStepName[]>();
  for (const { playerId, steps } of visits) {
    const earlier = stepsByPlayer.get(playerId) ?? [];
    stepsByPlayer.set(playerId, [...earlier, ...steps.map(({ step }) => step)]);
  }
  const counts = { regular: 0, finished: 0, tried: 0, looked: 0 };
  for (const steps of stepsByPlayer.values()) {
    const gamesFinished = steps.filter((step) => step === "game-finished").length;
    if (gamesFinished >= gamesOfRegular) counts.regular += 1;
    else if (gamesFinished > 0) counts.finished += 1;
    else if (steps.some((step) => step === "first-bet" || step === "practice-bet")) {
      counts.tried += 1;
    } else counts.looked += 1;
  }
  return [
    { label: `Regulars, with ${gamesOfRegular} games or more`, count: counts.regular },
    { label: "Finished a game", count: counts.finished },
    { label: "Only bet on practice fights", count: counts.tried },
    { label: "Only looked", count: counts.looked },
  ];
}

function readDetails(visits: RecordedVisit[], wantedStep: JourneyStepName): string[] {
  return visits.flatMap(({ steps }) =>
    steps.flatMap(({ step, detail }) => (step === wantedStep && detail !== null ? [detail] : [])),
  );
}

function tallyDetails(visits: RecordedVisit[], step: JourneyStepName): Tally {
  const counts = new Map<string, number>();
  for (const detail of readDetails(visits, step)) counts.set(detail, (counts.get(detail) ?? 0) + 1);
  return [...counts]
    .map(([label, count]) => ({ label, count }))
    .toSorted((first, second) => second.count - first.count);
}

function readMedian(numbers: number[]): number | null {
  if (numbers.length === 0) return null;
  const sorted = numbers.toSorted((first, second) => first - second);
  return Math.round(sorted[Math.floor((sorted.length - 1) / 2)]);
}
