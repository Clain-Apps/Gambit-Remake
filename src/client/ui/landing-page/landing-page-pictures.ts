import { registerImage } from "@/client/asset-preloading/game-image";
import enterSign from "./enter-sign.webp";
import installSign from "./install-sign.webp";
import steelDoor from "./steel-door.webp";

export const steelDoorPicture = registerImage({
  source: steelDoor,
  neededFor: "entrance",
  sizes: "max(130vw, 75vh)",
});

export const enterSignPicture = registerImage({
  source: enterSign,
  neededFor: "entrance",
  width: 384,
});

export const installSignPicture = registerImage({
  source: installSign,
  neededFor: "entrance",
  width: 384,
});
