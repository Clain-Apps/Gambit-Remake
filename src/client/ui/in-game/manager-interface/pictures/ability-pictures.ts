import type { StaticImageData } from "next/image";
import { registerImage, type GameImage } from "@/client/asset-preloading/game-image";
import type { AbilityName } from "@/shared-types/game/order";
import assaultFighter from "./abilities/assault-fighter.webp";
import doSurveillance from "./abilities/do-surveillance.webp";
import dominationVictory from "./abilities/domination-victory.webp";
import dopeFighter from "./abilities/dope-fighter.webp";
import giveUp from "./abilities/give-up.webp";
import guardFighter from "./abilities/guard-fighter.webp";
import investigateManager from "./abilities/investigate-manager.webp";
import murderFighter from "./abilities/murder-fighter.webp";
import offerContract from "./abilities/offer-contract.webp";
import poisonFighter from "./abilities/poison-fighter.webp";
import promoteFighter from "./abilities/promote-fighter.webp";
import prosecuteManager from "./abilities/prosecute-manager.webp";
import researchFighter from "./abilities/research-fighter.webp";
import sellDrugs from "./abilities/sell-drugs.webp";
import sinisterVictory from "./abilities/sinister-victory.webp";
import takeADive from "./abilities/take-a-dive.webp";
import trainFighter from "./abilities/train-fighter.webp";
import wealthVictory from "./abilities/wealth-victory.webp";

function registerAbilityPicture(source: StaticImageData): GameImage {
  return registerImage({ source, neededFor: "in-game", width: 128 });
}

// The three victories also hang on the office wall, so they are needed from the start.
function registerEmblem(source: StaticImageData): GameImage {
  return registerImage({ source, neededFor: "game-start", width: 128 });
}

export const abilityPictures: Record<AbilityName, GameImage> = {
  "research-fighter": registerAbilityPicture(researchFighter),
  "train-fighter": registerAbilityPicture(trainFighter),
  "promote-fighter": registerAbilityPicture(promoteFighter),
  "guard-fighter": registerAbilityPicture(guardFighter),
  "dope-fighter": registerAbilityPicture(dopeFighter),
  "take-a-dive": registerAbilityPicture(takeADive),
  "assault-fighter": registerAbilityPicture(assaultFighter),
  "poison-fighter": registerAbilityPicture(poisonFighter),
  "murder-fighter": registerAbilityPicture(murderFighter),
  "do-surveillance": registerAbilityPicture(doSurveillance),
  "investigate-manager": registerAbilityPicture(investigateManager),
  "prosecute-manager": registerAbilityPicture(prosecuteManager),
  "sell-drugs": registerAbilityPicture(sellDrugs),
  "offer-contract": registerAbilityPicture(offerContract),
  "wealth-victory": registerEmblem(wealthVictory),
  "sinister-victory": registerEmblem(sinisterVictory),
  "domination-victory": registerEmblem(dominationVictory),
  "give-up": registerAbilityPicture(giveUp),
};
