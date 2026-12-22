import { registerImage } from "@/client/asset-preloading/game-image";
import alley from "./alley.webp";
import alleyLampOff from "./alley-lamp-off.webp";
import bouncerPoses from "./bouncer-poses.webp";
import bouncer from "./bouncer.webp";
import createGameSign from "./create-game-sign.webp";

// The alley is about half as wide as it is tall, and always covers a portrait screen.
const alleySizes = "max(100vw, 52vh)";

export const alleyPicture = registerImage({
  source: alley,
  neededFor: "entrance",
  sizes: alleySizes,
});

// Only the part that the teal lamp lights. The rest is clear.
export const alleyLampOffPicture = registerImage({
  source: alleyLampOff,
  neededFor: "entrance",
  sizes: alleySizes,
});

export const bouncerPicture = registerImage({
  source: bouncer,
  neededFor: "entrance",
  width: 128,
});

// Five poses side by side. Always the full size, because shrinking would blend each into the next.
export const bouncerPosesPicture = registerImage({
  source: bouncerPoses,
  neededFor: "entrance",
  width: 960,
});

// Larger than it is on most screens, so its lettering stays crisp on the sharpest phones.
export const createGameSignPicture = registerImage({
  source: createGameSign,
  neededFor: "entrance",
  width: 384,
});
