import type { StaticImageData } from "next/image";
import { registerImage, type GameImage } from "@/client/asset-preloading/game-image";
import assaulted from "./backgrounds/assaulted.webp";
import boxingRing from "./backgrounds/boxing-ring.webp";
import doped from "./backgrounds/doped.webp";
import hallucinating from "./backgrounds/hallucinating.webp";
import murder from "./backgrounds/murder.webp";
import overdose from "./backgrounds/overdose.webp";
import poisonDeath from "./backgrounds/poison-death.webp";
import prosecuted from "./backgrounds/prosecuted.webp";
import retired from "./backgrounds/retired.webp";
import sick from "./backgrounds/sick.webp";
import training from "./backgrounds/training.webp";
import fightNewsPaper from "./fight-news-paper.webp";
import guardStopsAssault from "./guards/guard-stops-assault.webp";
import guardStopsMurder from "./guards/guard-stops-murder.webp";
import guardStopsPoison from "./guards/guard-stops-poison.webp";

function registerNewsPicture(source: StaticImageData): GameImage {
  return registerImage({ source, neededFor: "in-game", isReadyMade: true });
}

export const newspaperPicture = registerNewsPicture(fightNewsPaper);

export const newsBackgrounds = {
  assaulted: registerNewsPicture(assaulted),
  boxingRing: registerNewsPicture(boxingRing),
  doped: registerNewsPicture(doped),
  hallucinating: registerNewsPicture(hallucinating),
  murder: registerNewsPicture(murder),
  overdose: registerNewsPicture(overdose),
  poisonDeath: registerNewsPicture(poisonDeath),
  prosecuted: registerNewsPicture(prosecuted),
  retired: registerNewsPicture(retired),
  sick: registerNewsPicture(sick),
  training: registerNewsPicture(training),
};

// See-through, to go in front of the fighter being protected.
export const guardPictures = {
  assault: registerNewsPicture(guardStopsAssault),
  murder: registerNewsPicture(guardStopsMurder),
  poison: registerNewsPicture(guardStopsPoison),
};
