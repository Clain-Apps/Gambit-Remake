import type { Contract, RequestedContract } from "./contract";
import type { FighterIdentity } from "./fighter";
import type { Order } from "./order";
import type { PortraitName } from "./portrait";

export type Profession =
  | "Lawyer"
  | "Thug"
  | "Drug Dealer"
  | "Talent Scout"
  | "Private Agent"
  | "Hitman"
  | "Promoter"
  | "Trainer";

export type Professional = {
  id: string;
  name: string;
  // The same for every player, all game. Null until they first look for work.
  portrait: PortraitName | null;
  profession: Profession;
  // 1 to 3.
  skill: number;
};

// Work that keeps an employee busy for more than one week.
export type LongJob = {
  order: Order;
  // Their last week on it, at most.
  lastWeek: number;
  // How much an agent has collected on it so far.
  evidenceFound: number;
};

export type Employee = Professional & {
  contract: Contract;
  actionPoints: number;
  job: LongJob | null;
};

// Made in private to a manager they know: one they work for, or used to work for.
export type PersonalOffer = Professional & {
  requestedContract: RequestedContract;
  // They still work for this manager, and this is their final week.
  isStaying: boolean;
};

// Everyone can see who is looking for work, and what they ask for.
export type JobSeeker =
  | ({ kind: "professional"; requestedContract: RequestedContract } & Professional)
  | ({ kind: "fighter"; requestedContract: RequestedContract } & FighterIdentity);
