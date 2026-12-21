import { registerImage } from "@/client/asset-preloading/game-image";
import alleyEntrance from "./alley-entrance.webp";
import bouncerAtTheDoor from "./bouncer-at-the-door.webp";
import neonFist from "./neon-fist.webp";

// Wide screens see the whole alley, with the club entrance on the right. Phones see the bouncer up
// close, with the lobby below his face.
export const phoneScreen = "(max-width: 760px)";

export const phoneScenePicture = registerImage({
  source: bouncerAtTheDoor,
  neededFor: "entrance",
  sizes: "100vw",
  onlyWhen: phoneScreen,
});

export const wideScenePicture = registerImage({
  source: alleyEntrance,
  neededFor: "entrance",
  sizes: "100vw",
  onlyWhen: `not all and ${phoneScreen}`,
});

export const neonFistPicture = registerImage({
  source: neonFist,
  neededFor: "entrance",
  width: 54,
});
