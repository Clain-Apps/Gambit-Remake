import { registerImage } from "@/client/asset-preloading/game-image";
import steelDoor from "./steel-door.webp";

export const steelDoorPicture = registerImage({
  source: steelDoor,
  neededFor: "entrance",
  sizes: "(max-width: 760px) 100vw, 60vw",
});
