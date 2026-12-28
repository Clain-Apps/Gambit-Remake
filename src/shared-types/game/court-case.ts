import type { AnyPortrait } from "./portrait";
import type { Crime } from "./manager-office";
import type { ManagerIdentity } from "./win-conditions";

export type CourtLawyer = { id: string; name: string; portrait: AnyPortrait | null };

export type CourtSide = { manager: ManagerIdentity; lawyers: CourtLawyer[] };

// One lawsuit being tried. Everybody watches the same film, and each charge is decided by itself.
export type CourtCase = {
  id: string;
  prosecution: CourtSide;
  defence: CourtSide;
  charges: { crime: Crime; isProven: boolean }[];
};

export type CourtCasePlayback = CourtCase & {
  startedAtServerTime: number;
  millisecondsSinceStart: number;
  isPaused: boolean;
};
