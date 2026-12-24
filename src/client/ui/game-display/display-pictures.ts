import type { StaticImageData } from "next/image";
import { registerImage, type GameImage } from "@/client/asset-preloading/game-image";
import displayBackground from "./display-background.webp";
import readyOff from "./ready-off.svg";
import readyOn from "./ready-on.svg";

export const displayBackgroundPicture = registerDisplayPicture(displayBackground);

export const readyLampPictures = {
  on: registerDisplayPicture(readyOn),
  off: registerDisplayPicture(readyOff),
};

function registerDisplayPicture(source: StaticImageData): GameImage {
  return registerImage({ source, neededFor: "game-start", isReadyMade: true });
}
