import { registerImage } from "@/client/asset-preloading/game-image";
import alley from "./alley.webp";
import bouncer from "./bouncer.webp";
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
