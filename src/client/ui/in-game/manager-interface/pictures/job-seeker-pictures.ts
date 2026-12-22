import type { StaticImageData } from "next/image";
import { registerImage, type GameImage } from "@/client/asset-preloading/game-image";
import type { JobSeekerRole } from "../job-seeker-role";
import drugDealer from "./job-seekers/drug-dealer.webp";
import fighter from "./job-seekers/fighter.webp";
import hitman from "./job-seekers/hitman.webp";
import lawyer from "./job-seekers/lawyer.webp";
import privateAgent from "./job-seekers/private-agent.webp";
import promoter from "./job-seekers/promoter.webp";
import talentScout from "./job-seekers/talent-scout.webp";
import thug from "./job-seekers/thug.webp";
import trainer from "./job-seekers/trainer.webp";

function registerJobSeeker(source: StaticImageData) {
  return registerImage({ source, neededFor: "game-start", width: 48 });
}

// The Herald's drawings, in ink on nothing, so that the paper shows through.
export const jobSeekerPictures: Record<JobSeekerRole, GameImage> = {
  Fighter: registerJobSeeker(fighter),
  Lawyer: registerJobSeeker(lawyer),
  Thug: registerJobSeeker(thug),
  "Drug Dealer": registerJobSeeker(drugDealer),
  "Talent Scout": registerJobSeeker(talentScout),
  "Private Agent": registerJobSeeker(privateAgent),
  Hitman: registerJobSeeker(hitman),
  Promoter: registerJobSeeker(promoter),
  Trainer: registerJobSeeker(trainer),
};
