import type { GameState } from "@/shared-types/game/game-state";
import { gameSettings } from "../../game-settings/game-settings";
import type { StageTools } from "../week-stage-runner";

export async function runFightDayStage(
  gameState: GameState,
  { wait, announceGameState }: StageTools,
): Promise<void> {
  const { weekNumber, weekFighters } = gameState;
  // Placeholder: a coin toss stands in for the fight simulation.
  const [firstFighter, secondFighter] = weekFighters;
  const winner = Math.random() < 0.5 ? firstFighter : secondFighter;

  gameState.pastFights.push({ weekNumber, fighters: weekFighters, winner });
  gameState.weekStage = "fight-day";
  announceGameState();
  await wait(gameSettings.fightDaySeconds);
}
