import { gambitAssets } from "./gambit-assets";

// Every sound is made here, which is what puts it on the preloader's list. Returns its address.
export function registerSound(address: string): string {
  gambitAssets.register({
    key: address,
    neededFor: "in-game",
    async download() {
      // Leaves it in the browser's cache.
      await downloadSound(address);
    },
  });
  return address;
}

export async function downloadSound(address: string): Promise<ArrayBuffer> {
  const response = await fetch(address);
  if (!response.ok) throw new Error(`Missing: ${address}`);
  // Reads it to the end, so that all of it is there.
  return response.arrayBuffer();
}
