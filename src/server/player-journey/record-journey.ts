import type { ClientSocket } from "@/server/client-communications/client-socket";
import { readText } from "@/server/client-communications/read-text";
import { hookNames } from "@/shared-types/player-journey/hooks";
import {
  arrivals,
  reportedSteps,
  screenKinds,
  type JourneyStepName,
  type VisitDescription,
} from "@/shared-types/player-journey/journey-steps";
import type { JourneyRecords } from "./journey-records";

const visitIdMaximumLength = 64;
const detailMaximumLength = 40;
// Far more than anybody takes in one sitting, so that no browser can fill the database.
const mostStepsPerConnection = 2000;
const dayMilliseconds = 24 * 60 * 60 * 1000;
// Promised to players in "Our Promise to Players.md".
const daysKept = 180;

export type RecordStep = (step: JourneyStepName, detail?: string) => void;
export type StepRecorder = { recordStep: RecordStep; allowRecording(isAllowed: boolean): void };

// Notes the steps of one connection, in order. It does nothing for a player who has asked not to be
// recorded, or without a database.
export function createStepRecorder(
  journeyRecords: JourneyRecords | undefined,
  player: { playerId: string; isNewcomer: boolean },
  identity: Record<string, unknown>,
): StepRecorder {
  const visit = readVisit(identity.visit);
  let isAllowed = identity.allowsRecording === true;
  let numberOfSteps = 0;
  let writing: Promise<void> | undefined;

  function recordStep(step: JourneyStepName, detail?: string): void {
    if (journeyRecords === undefined || visit === undefined || !isAllowed) return;
    numberOfSteps += 1;
    if (numberOfSteps > mostStepsPerConnection) return;
    writing ??= journeyRecords.startVisit({ ...visit, ...player });
    writing = writing
      .then(() => journeyRecords.addStep(visit.id, step, detail ?? null))
      .catch(reportProblem);
  }

  return {
    recordStep,
    allowRecording: (isNowAllowed) => {
      isAllowed = isNowAllowed;
    },
  };
}

// Passes on what one browser reports.
export function handleJourneyMessages(
  socket: ClientSocket,
  { recordStep, allowRecording }: StepRecorder,
): void {
  socket.on("allowRecording", (isAllowed: unknown) => allowRecording(isAllowed === true));

  socket.on("recordStep", (value: unknown, detail: unknown) => {
    const step = reportedSteps.find((name) => name === value);
    if (step !== undefined) recordStep(step, readText(detail, detailMaximumLength));
  });
}

// Now, and every day after.
export function keepDeletingOldVisits(journeyRecords: JourneyRecords | undefined): void {
  if (journeyRecords === undefined) return;
  const records = journeyRecords;
  deleteOldVisits();
  setInterval(deleteOldVisits, dayMilliseconds).unref();

  function deleteOldVisits(): void {
    records
      .deleteVisitsBefore(new Date(Date.now() - daysKept * dayMilliseconds))
      .catch(reportProblem);
  }
}

function reportProblem(error: unknown): void {
  console.error("Could not record a step.", error);
}

// A browser can send anything.
function readVisit(value: unknown): VisitDescription | undefined {
  if (typeof value !== "object" || value === null) return undefined;
  const claims = value as Record<string, unknown>;
  const id = readText(claims.id, visitIdMaximumLength);
  const screen = screenKinds.find((name) => name === claims.screen);
  const arrival = arrivals.find((name) => name === claims.arrival);
  if (id === undefined || screen === undefined || arrival === undefined) return undefined;
  const hook = hookNames.find((name) => name === claims.hook) ?? null;
  return { id, screen, arrival, hook, isInstalledApp: claims.isInstalledApp === true };
}
