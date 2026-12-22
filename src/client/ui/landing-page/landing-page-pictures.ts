import { registerImage } from "@/client/asset-preloading/game-image";
import passageOff from "./passage-off.webp";
import passageOn from "./passage-on.webp";

// Follows --art-width in passage-scene.module.scss.
const passageSizes = "(min-aspect-ratio: 5 / 8) and (min-width: 500px) min(100vw, 82vh), 100vw";

// The way in to the club, with its lamp lit.
export const passagePicture = registerImage({
  source: passageOn,
  neededFor: "entrance",
  sizes: passageSizes,
});

// The very same view with the lamp out. The pink light inside stays on.
export const passageLampOffPicture = registerImage({
  source: passageOff,
  neededFor: "entrance",
  sizes: passageSizes,
});
