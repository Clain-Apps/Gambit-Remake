import type { JobSeeker, Profession } from "@/shared-types/game/employee";

export type JobSeekerRole = Profession | "Fighter";

export function readJobSeekerRole(jobSeeker: JobSeeker): JobSeekerRole {
  return jobSeeker.kind === "fighter" ? "Fighter" : jobSeeker.profession;
}
