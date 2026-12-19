import type { GameState } from "@/shared-types/game/game-state";
import { gameSettings } from "../../game-settings/game-settings";

// Everything that lasts a single week is reset here.
export function cleanUpEndOfWeek(gameState: GameState): void {
  for (const player of gameState.players) player.isReady = false;
  gameState.managerOptionsSecondsRemaining = gameSettings.managerOptionsSeconds;
}
