import { registerImage } from "@/client/asset-preloading/game-image";
import landscapeBoard from "./tournament-board-landscape.webp";
import portraitBoard from "./tournament-board-portrait.webp";

// The painted boards fill the screen: phones use the tall one, the game display the wide one.
export const tournamentBoardPortraitPicture = registerImage({
  source: portraitBoard,
  neededFor: "in-game",
  sizes: "100vw",
});

export const tournamentBoardLandscapePicture = registerImage({
  source: landscapeBoard,
  neededFor: "in-game",
  sizes: "100vw",
});
