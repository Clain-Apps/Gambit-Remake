import type { StaticImageData } from "next/image";
import { registerImage, type GameImage } from "@/client/asset-preloading/game-image";
import type { BlenderFighter } from "@/shared-types/game/fighter-look";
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
import fighterAndre from "./fighters/andre.webp";
import fighterBlaze from "./fighters/blaze.webp";
import fighterBrawler from "./fighters/brawler.webp";
import fighterBruce from "./fighters/bruce.webp";
import fighterCentipede from "./fighters/centipede.webp";
import fighterFeng from "./fighters/feng.webp";
import fighterFeral from "./fighters/feral.webp";
import fighterHwey from "./fighters/hwey.webp";
import fighterHyena from "./fighters/hyena.webp";
import fighterJace from "./fighters/jace.webp";
import fighterJayshon from "./fighters/jayshon.webp";
import fighterJessy from "./fighters/jessy.webp";
import fighterMoth from "./fighters/moth.webp";
import fighterScum from "./fighters/scum.webp";
import fighterSteve from "./fighters/steve.webp";
import fighterSunny from "./fighters/sunny.webp";

function registerPortrait(source: StaticImageData): GameImage {
  return registerImage({ source, neededFor: "game-start", width: 192 });
}

export const portraitPictures: Record<PortraitName, GameImage> = {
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

// The saved Blender fighters in a fighting pose, drawn by scripts/blender-fighter/render_portraits.py.
// They show larger than a face, on a fighter's card.
function registerFighter(source: StaticImageData): GameImage {
  return registerImage({ source, neededFor: "in-game", width: 384 });
}

export const fighterPortraitPictures: Record<BlenderFighter, GameImage> = {
  jessy: registerFighter(fighterJessy),
  bruce: registerFighter(fighterBruce),
  sunny: registerFighter(fighterSunny),
  hyena: registerFighter(fighterHyena),
  moth: registerFighter(fighterMoth),
  scum: registerFighter(fighterScum),
  brawler: registerFighter(fighterBrawler),
  feral: registerFighter(fighterFeral),
  jayshon: registerFighter(fighterJayshon),
  feng: registerFighter(fighterFeng),
  hwey: registerFighter(fighterHwey),
  steve: registerFighter(fighterSteve),
  centipede: registerFighter(fighterCentipede),
  jace: registerFighter(fighterJace),
  andre: registerFighter(fighterAndre),
  blaze: registerFighter(fighterBlaze),
};
