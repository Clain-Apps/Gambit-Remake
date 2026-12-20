import { pickOne } from "../chance";
import { identifyFighter } from "../create-player-game-view";
import { gameSettings } from "../game-settings";
import type { GameState } from "../game-state";
import { settleBets } from "./settle-bets";
import type { StageTools } from "./week-stage-runner";

export async function runFightDayStage(
  gameState: GameState,
  { wait, announceGameState }: StageTools,
): Promise<void> {
  const { weekNumber, weekFighters } = gameState;
  const livingFighters = weekFighters.filter(({ isDead }) => !isDead);
  // Placeholder: an equal chance for each living fighter stands in for the fight simulation, so stats
  // and conditions change nothing. With nobody left alive, the fight is a draw.
  const winner = pickOne(livingFighters) ?? null;

  for (const fighter of livingFighters) fighter.numberOfFights += 1;
  if (winner !== null) winner.numberOfWins += 1;
  gameState.pastFights.push({
    weekNumber,
    fighters: weekFighters.map(identifyFighter),
    winner: winner && identifyFighter(winner),
  });
  settleBets(gameState, winner);

  gameState.weekStage = "fight-day";
  announceGameState();
  await wait(gameSettings.fightDaySeconds);
}
