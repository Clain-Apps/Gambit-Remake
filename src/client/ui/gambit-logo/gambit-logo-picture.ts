import { registerImage } from "@/client/asset-preloading/game-image";
import neonFist from "./neon-fist.webp";

export const neonFistPicture = registerImage({
  source: neonFist,
  neededFor: "entrance",
  width: 96,
});
