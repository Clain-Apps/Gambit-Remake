import { simulateFight } from "@/fight-simulation/simulate-fight";
import { skillGainChances } from "@/shared-game-rules/skill-rules";
import type { FightRecording } from "@/shared-types/game/fight-recording";
import { happensWithPercentage } from "../chance";
import { findManager } from "../find-in-game";
import { readGameTime } from "../game-clock";
import { gameSettings } from "../game-settings";
import type { Fighter, GameState } from "../game-state";
import { identifyFighter } from "../identify-people";
import { injureFighter } from "../injure-fighter";
import { recordActivity, referToFighter } from "../record-activity";
import { settleBets } from "./settle-bets";
import { setUpFight } from "./set-up-fight";
import { updatePublicityAfterFight } from "./update-publicity";
import type { StageTools } from "./week-stage-runner";

// The whole fight is decided first, and then shown. The result only reaches the records and the bets
// once everybody has watched it.
export async function runFightDayStage(
  gameState: GameState,
  { wait, announceGameState }: StageTools,
): Promise<void> {
  const { fightCountdownSeconds, fightResultSeconds } = gameSettings;
  const livingFighters = gameState.weekFighters.filter(({ isDead }) => !isDead);
  const { recording } = simulateFight(setUpFight(livingFighters));

  gameState.fight = { recording, startsAt: readGameTime(gameState) + fightCountdownSeconds * 1000 };
  gameState.weekStage = "fight-day";
  announceGameState();
  await wait(fightCountdownSeconds + recording.durationMilliseconds / 1000);

  recordResult(gameState, livingFighters, recording);
  announceGameState();
  await wait(fightResultSeconds);
  gameState.fight = null;
}

// With nobody left alive to fight, it is a draw.
function recordResult(
  gameState: GameState,
  livingFighters: Fighter[],
  recording: FightRecording,
): void {
  const { winnerId } = recording;
  const winner = livingFighters.find(({ id }) => id === winnerId) ?? null;
  for (const fighter of livingFighters) fighter.numberOfFights += 1;
  if (winner !== null) winner.numberOfWins += 1;
  gameState.pastFights.push({
    weekNumber: gameState.weekNumber,
    fighters: gameState.weekFighters.map(identifyFighter),
    winner: winner && identifyFighter(winner),
  });
  settleBets(gameState, winner);
  updatePublicityAfterFight(gameState, livingFighters, winner);
  for (const fighter of livingFighters) {
    keepInjury(gameState, fighter, recording);
    learnFromFight(gameState, fighter);
  }
}

// Win or lose, a fight can teach them something for good.
function learnFromFight(gameState: GameState, fighter: Fighter): void {
  if (!happensWithPercentage(skillGainChances.fight)) return;
  fighter.skill += 1;
  const manager = findManager(gameState, fighter.managerId);
  if (manager === undefined) return;
  recordActivity(gameState, manager, {
    kind: "result",
    topic: "fight",
    subject: `${fighter.name} more skilled`,
    message: `${fighter.name} learned something in the fight. Their skill went up by 1 for good, to ${fighter.skill}.`,
    people: [referToFighter(fighter)],
  });
}

// An injury picked up in the fight stays with them once it is over.
function keepInjury(gameState: GameState, fighter: Fighter, { events }: FightRecording): void {
  const isHurtInFight = events.some(
    ({ kind, fighterId }) => kind === "injured" && fighterId === fighter.id,
  );
  if (!isHurtInFight) return;
  const { isInjured } = fighter.condition;
  injureFighter(gameState, fighter);
  const manager = gameState.managers.find(({ id }) => id === fighter.managerId);
  if (manager === undefined) return;
  recordActivity(gameState, manager, {
    kind: "warning",
    topic: "injury",
    subject: `${fighter.name} ${isInjured ? "hurt again" : "injured"}`,
    message: `${fighter.name} was ${isInjured ? "hurt again" : "injured"} in the fight, and is injured until the end of week ${fighter.injuredUntilWeek}.`,
    people: [referToFighter(fighter)],
  });
}
