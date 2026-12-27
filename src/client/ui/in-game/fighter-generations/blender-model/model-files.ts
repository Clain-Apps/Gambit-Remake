import { gambitAssets } from "@/client/asset-preloading/gambit-assets";

// The model and its extra textures are in public/fighter-model, made by scripts/blender-fighter.
export const modelFiles = {
  model: "/fighter-model/fighter.glb",
  softNormal: "/fighter-model/skin-normal-soft.webp",
  bruises: "/fighter-model/skin-bruises.webp",
  assault: "/fighter-model/skin-assault.webp",
  sweat: "/fighter-model/skin-sweat.webp",
} as const;

for (const address of Object.values(modelFiles)) {
  gambitAssets.register({
    key: address,
    neededFor: "in-game",
    // Leaves it in the browser's cache.
    async download() {
      const response = await fetch(address);
      if (!response.ok) throw new Error(`Missing: ${address}`);
      await response.blob();
    },
  });
}
