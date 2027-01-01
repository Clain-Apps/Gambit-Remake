import type {
  JourneyStepName,
  VisitDescription,
} from "@/shared-types/player-journey/journey-steps";

export type Visit = VisitDescription & { playerId: string; isNewcomer: boolean };

export type RecordedVisit = Omit<VisitDescription, "id"> & {
  playerId: string;
  isNewcomer: boolean;
  // The earliest first.
  steps: { step: JourneyStepName; detail: string | null; takenAt: Date }[];
};

// What is recorded of how people get on, to find out what works.
export type JourneyRecords = {
  // Again with the same id when the connection comes back, or when it turns out who they are.
  startVisit(visit: Visit): Promise<void>;
  addStep(visitId: string, step: JourneyStepName, detail: string | null): Promise<void>;
  listVisitsSince(earliest: Date): Promise<RecordedVisit[]>;
  deleteVisitsBefore(latest: Date): Promise<void>;
};
