import { registerImage } from "@/client/asset-preloading/game-image";
import alley from "./alley.webp";
import bouncer from "./bouncer.webp";
import createGameSign from "./create-game-sign.webp";
import gambitLogo from "./gambit-logo.webp";

export const alleyPicture = registerImage({
  source: alley,
  neededFor: "entrance",
  // The alley is about half as wide as it is tall, and always covers a portrait screen.
  sizes: "max(100vw, 52vh)",
});

export const bouncerPicture = registerImage({
  source: bouncer,
  neededFor: "entrance",
  width: 128,
});

export const gambitLogoPicture = registerImage({
  source: gambitLogo,
  neededFor: "entrance",
  width: 256,
});

// Larger than it is on most screens, so its lettering stays crisp on the sharpest phones.
export const createGameSignPicture = registerImage({
  source: createGameSign,
  neededFor: "entrance",
  width: 384,
});
