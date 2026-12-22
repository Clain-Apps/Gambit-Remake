import { registerImage } from "@/client/asset-preloading/game-image";
import type { RainDepth } from "./falling-drops";
import rainFar from "./rain-far.webp";
import rainMid from "./rain-mid.webp";
import rainNear from "./rain-near.webp";

export const rainPictures = {
  far: registerImage({ source: rainFar, neededFor: "entrance", width: 32 }),
  mid: registerImage({ source: rainMid, neededFor: "entrance", width: 32 }),
  near: registerImage({ source: rainNear, neededFor: "entrance", width: 32 }),
} satisfies Record<RainDepth, unknown>;
