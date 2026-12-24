import type { StaticImageData } from "next/image";
import { registerImage, type GameImage } from "@/client/asset-preloading/game-image";
import bookiesCellarFence from "./bookies-cellar-fence.webp";
import bookiesCellar from "./bookies-cellar.webp";
import baldSpectator0 from "./crowd/bald-spectator-0.webp";
import baldSpectator1 from "./crowd/bald-spectator-1.webp";
import baldSpectator2 from "./crowd/bald-spectator-2.webp";
import baldSpectator3 from "./crowd/bald-spectator-3.webp";
import cappedSpectator0 from "./crowd/capped-spectator-0.webp";
import cappedSpectator1 from "./crowd/capped-spectator-1.webp";
import cappedSpectator2 from "./crowd/capped-spectator-2.webp";
import cappedSpectator3 from "./crowd/capped-spectator-3.webp";
import ponytailSpectator0 from "./crowd/ponytail-spectator-0.webp";
import ponytailSpectator1 from "./crowd/ponytail-spectator-1.webp";
import ponytailSpectator2 from "./crowd/ponytail-spectator-2.webp";
import ponytailSpectator3 from "./crowd/ponytail-spectator-3.webp";
import type { SpectatorName } from "./crowd/choose-crowd-poses";
import type { VenueName } from "./fight-venues";
import underTheAlleyFence from "./under-the-alley-fence.webp";
import underTheAlley from "./under-the-alley.webp";

// The room goes behind the fighters, and the near side of the fence in front of them.
export const venuePictures: Record<VenueName, { room: GameImage; nearFence: GameImage }> = {
  "bookies-cellar": {
    room: registerVenuePicture(bookiesCellar),
    nearFence: registerVenuePicture(bookiesCellarFence),
  },
  "under-the-alley": {
    room: registerVenuePicture(underTheAlley),
    nearFence: registerVenuePicture(underTheAlleyFence),
  },
};

// Every pose of the three spectators who watch from in front of the fence. The first is sitting still.
export const spectatorPictures: Record<SpectatorName, GameImage[]> = {
  capped: [cappedSpectator0, cappedSpectator1, cappedSpectator2, cappedSpectator3].map(
    registerVenuePicture,
  ),
  bald: [baldSpectator0, baldSpectator1, baldSpectator2, baldSpectator3].map(registerVenuePicture),
  ponytail: [ponytailSpectator0, ponytailSpectator1, ponytailSpectator2, ponytailSpectator3].map(
    registerVenuePicture,
  ),
};

function registerVenuePicture(source: StaticImageData): GameImage {
  // The camera comes so close that a phone needs every pixel there is.
  return registerImage({ source, neededFor: "in-game", isReadyMade: true });
}
