import type { StaticImageData } from "next/image";
import { registerImage, type GameImage } from "@/client/asset-preloading/game-image";
import type { PortraitName } from "@/shared-types/game/portrait";
import bodyguard from "./bodyguard.webp";
import coach from "./coach.webp";
import detective from "./detective.webp";
import enforcer from "./enforcer.webp";
import fighter01 from "./fighter-01.webp";
import fighter02 from "./fighter-02.webp";
import fighter03 from "./fighter-03.webp";
import fighter04 from "./fighter-04.webp";
import fighter05 from "./fighter-05.webp";
import fighter06 from "./fighter-06.webp";
import fighter07 from "./fighter-07.webp";
import fighter08 from "./fighter-08.webp";
import fighter09 from "./fighter-09.webp";
import fighter10 from "./fighter-10.webp";
import fighter11 from "./fighter-11.webp";
import fighter12 from "./fighter-12.webp";
import fighter13 from "./fighter-13.webp";
import fighter14 from "./fighter-14.webp";
import fighter15 from "./fighter-15.webp";
import fighter16 from "./fighter-16.webp";
import lawyer from "./lawyer.webp";
import loanShark from "./loan-shark.webp";
import manager01 from "./manager-01.webp";
import manager02 from "./manager-02.webp";
import manager03 from "./manager-03.webp";
import manager04 from "./manager-04.webp";
import medic from "./medic.webp";
import pharmacist from "./pharmacist.webp";
import promoter from "./promoter.webp";
import scout from "./scout.webp";
import trainer from "./trainer.webp";

function registerPortrait(source: StaticImageData): GameImage {
  return registerImage({ source, neededFor: "game-start", width: 192 });
}

export const portraitPictures: Record<PortraitName, GameImage> = {
  "fighter-01": registerPortrait(fighter01),
  "fighter-02": registerPortrait(fighter02),
  "fighter-03": registerPortrait(fighter03),
  "fighter-04": registerPortrait(fighter04),
  "fighter-05": registerPortrait(fighter05),
  "fighter-06": registerPortrait(fighter06),
  "fighter-07": registerPortrait(fighter07),
  "fighter-08": registerPortrait(fighter08),
  "fighter-09": registerPortrait(fighter09),
  "fighter-10": registerPortrait(fighter10),
  "fighter-11": registerPortrait(fighter11),
  "fighter-12": registerPortrait(fighter12),
  "fighter-13": registerPortrait(fighter13),
  "fighter-14": registerPortrait(fighter14),
  "fighter-15": registerPortrait(fighter15),
  "fighter-16": registerPortrait(fighter16),
  bodyguard: registerPortrait(bodyguard),
  coach: registerPortrait(coach),
  detective: registerPortrait(detective),
  enforcer: registerPortrait(enforcer),
  lawyer: registerPortrait(lawyer),
  medic: registerPortrait(medic),
  pharmacist: registerPortrait(pharmacist),
  promoter: registerPortrait(promoter),
  scout: registerPortrait(scout),
  trainer: registerPortrait(trainer),
  "manager-01": registerPortrait(manager01),
  "manager-02": registerPortrait(manager02),
  "manager-03": registerPortrait(manager03),
  "manager-04": registerPortrait(manager04),
};

// Everybody owes the same man.
export const loanSharkPortrait = registerPortrait(loanShark);
