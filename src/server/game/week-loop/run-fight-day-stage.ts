import type { FightSetup } from "@/fight-simulation/fight-state";
import { simulateFight } from "@/fight-simulation/simulate-fight";
import { identifyFighter } from "../create-player-game-view";
import { gameSettings } from "../game-settings";
import type { Fighter, GameState } from "../game-state";
import { settleBets } from "./settle-bets";
import type { StageTools } from "./week-stage-runner";

const highestSeed = 2 ** 32;

// The whole fight is decided first, and then shown. The result only reaches the records and the bets
// once everybody has watched it.
export async function runFightDayStage(
  gameState: GameState,
  { wait, announceGameState }: StageTools,
): Promise<void> {
  const { fightCountdownSeconds, fightResultSeconds } = gameSettings;
  const livingFighters = gameState.weekFighters.filter(({ isDead }) => !isDead);
  const { recording, winnerId } = simulateFight(setUpFight(livingFighters));

  gameState.fight = { recording, startsAt: Date.now() + fightCountdownSeconds * 1000 };
  gameState.weekStage = "fight-day";
  announceGameState();
  await wait(fightCountdownSeconds + recording.durationMilliseconds / 1000);

  recordResult(gameState, livingFighters, winnerId);
  announceGameState();
  await wait(fightResultSeconds);
  gameState.fight = null;
}

// Copies the fighters, so that nothing in the fight can change them. The same set-up always gives the
// same fight, so a strange one can be looked into later.
function setUpFight(fighters: Fighter[]): FightSetup {
  return {
    seed: Math.floor(Math.random() * highestSeed),
    maximumSeconds: gameSettings.maximumFightSeconds,
    entrants: fighters.map(
      ({ id, name, strength, fitness, intelligence, aggression, condition }) => ({
        id,
        name,
        stats: { strength, fitness, intelligence, aggression },
        condition: {
          isInjured: condition.isInjured,
          isDoped: condition.isDoped,
          isSick: condition.isSick,
          isHallucinating: condition.isHallucinating,
          isTakingADive: condition.isTakingADive,
        },
      }),
    ),
  };
}

// With nobody left alive to fight, it is a draw.
function recordResult(
  gameState: GameState,
  livingFighters: Fighter[],
  winnerId: string | null,
): void {
  const winner = livingFighters.find(({ id }) => id === winnerId) ?? null;
  for (const fighter of livingFighters) fighter.numberOfFights += 1;
  if (winner !== null) winner.numberOfWins += 1;
  gameState.pastFights.push({
    weekNumber: gameState.weekNumber,
    fighters: gameState.weekFighters.map(identifyFighter),
    winner: winner && identifyFighter(winner),
  });
  settleBets(gameState, winner);
}
