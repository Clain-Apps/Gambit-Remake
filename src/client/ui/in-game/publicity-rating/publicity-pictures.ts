import { registerImage } from "@/client/asset-preloading/game-image";
import publicityMegaphone from "./publicity-megaphone.webp";

export const publicityMegaphonePicture = registerImage({
  source: publicityMegaphone,
  neededFor: "game-start",
  width: 96,
});
