import type { StaticImageData } from "next/image";
import { registerImage, type GameImage } from "@/client/asset-preloading/game-image";
import boilerRoomFence from "./boiler-room-fence.webp";
import boilerRoom from "./boiler-room.webp";
import bookmakersVaultFence from "./bookmakers-vault-fence.webp";
import bookmakersVault from "./bookmakers-vault.webp";
import type { VenueName } from "./fight-venues";

// The room goes behind the fighters, and the near side of the fence in front of them.
export const venuePictures: Record<VenueName, { room: GameImage; nearFence: GameImage }> = {
  "boiler-room": {
    room: registerVenuePicture(boilerRoom),
    nearFence: registerVenuePicture(boilerRoomFence),
  },
  "bookmakers-vault": {
    room: registerVenuePicture(bookmakersVault),
    nearFence: registerVenuePicture(bookmakersVaultFence),
  },
};

function registerVenuePicture(source: StaticImageData): GameImage {
  // The camera comes so close that a phone needs every pixel there is.
  return registerImage({ source, neededFor: "in-game", isReadyMade: true });
}
