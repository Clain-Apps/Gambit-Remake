import type { Contract, RequestedContract } from "./contract";
import type { FighterIdentity } from "./fighter";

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
  profession: Profession;
  // 1 to 3.
  skill: number;
};

export type Employee = Professional & {
  contract: Contract;
  actionPoints: number;
};

// Everyone can see who is looking for work, and what they ask for.
export type JobSeeker =
  | ({ kind: "professional"; requestedContract: RequestedContract } & Professional)
  | ({ kind: "fighter"; requestedContract: RequestedContract } & FighterIdentity);
