import type { JobSeeker, Profession } from "@/shared-types/game/employee";

export type JobSeekerRole = Profession | "Fighter";

export function readJobSeekerRole(jobSeeker: JobSeeker): JobSeekerRole {
  return jobSeeker.kind === "fighter" ? "Fighter" : jobSeeker.profession;
}

// Short enough for a small ad.
export function shortenRoleName(role: JobSeekerRole): string {
  if (role === "Drug Dealer") return "Dealer";
  if (role === "Talent Scout") return "Scout";
  if (role === "Private Agent") return "Agent";
  if (role === "Promoter") return "Promo";
  return role;
}
