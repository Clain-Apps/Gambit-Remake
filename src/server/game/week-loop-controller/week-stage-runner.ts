import type { GameState } from "@/shared-types/game/game-state";

export type StageTools = {
  wait(seconds: number): Promise<void>;
  announceGameState(): void;
};

// A stage changes the game state directly, and announces it when players should see the change.
export type WeekStageRunner = (
  gameState: GameState,
  stageTools: StageTools,
) => void | Promise<void>;
