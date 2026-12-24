import type { StaticImageData } from "next/image";
import { registerImage, type GameImage } from "@/client/asset-preloading/game-image";
import { fighterFaces } from "@/client/ui/in-game/fighter-art/fighter-pictures";
import {
  calmExpression,
  findHead,
} from "@/client/ui/in-game/fighter-art/jointed-fighter/jointed-fighter-pictures";
import type { PortraitName } from "@/shared-types/game/portrait";
import bodyguard from "./bodyguard.webp";
import coach from "./coach.webp";
import detective from "./detective.webp";
import enforcer from "./enforcer.webp";
import lawyer from "./lawyer.webp";
import manager01 from "./manager-01.webp";
import manager02 from "./manager-02.webp";
import manager03 from "./manager-03.webp";
import manager04 from "./manager-04.webp";
import manager05 from "./manager-05.webp";
import manager06 from "./manager-06.webp";
import manager07 from "./manager-07.webp";
import manager08 from "./manager-08.webp";
import medic from "./medic.webp";
import pharmacist from "./pharmacist.webp";
import promoter from "./promoter.webp";
import scout from "./scout.webp";
import trainer from "./trainer.webp";

function registerPortrait(source: StaticImageData): GameImage {
  return registerImage({ source, neededFor: "game-start", width: 192 });
}

export const portraitPictures: Record<PortraitName, GameImage> = {
  "fighter-teal": fighterFaces["fighter-teal"].neutral,
  "fighter-topknot": fighterFaces["fighter-topknot"].neutral,
  "fighter-curls": fighterFaces["fighter-curls"].neutral,
  "fighter-copper": fighterFaces["fighter-copper"].neutral,
  "fighter-violet": fighterFaces["fighter-violet"].neutral,
  "fighter-ash": fighterFaces["fighter-ash"].neutral,
  "fighter-rook": findHead("fighter-rook", calmExpression),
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
  "manager-05": registerPortrait(manager05),
  "manager-06": registerPortrait(manager06),
  "manager-07": registerPortrait(manager07),
  "manager-08": registerPortrait(manager08),
};
